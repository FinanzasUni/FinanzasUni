"""Voz IA local (GPU, gratis, sin claves): texto o frases -> WAV + marcas de tiempo por palabra.

Entorno propio (NO video-env):  %USERPROFILE%\\.venvs\\tts-local\\Scripts\\python.exe
Motores (licencia comercial OK): chatterbox (Resemble AI, MIT; multilingüe) y kokoro (Kokoro-82M, Apache 2.0).

Nombre de voz (--voz-nombre):
  chatterbox                      exaggeration 0.5, cfg_weight 0.5, voz por defecto del modelo
  chatterbox-expresivo            exaggeration 0.8, cfg_weight 0.3
  chatterbox:exag=0.7,cfg=0.4,temp=0.8,seed=7,ref=ruta.wav   ajuste libre (ref = audio de referencia SINTETICO; nunca voces de personas reales)
  kokoro:em_alex | kokoro:ef_dora | kokoro:em_santa          (opcional ,vel=1.1)

Modo lote (lo usa voz_semanal.py --proveedor=local):
  voz_local.py --segmentos seg.json --salida carpeta --voz-nombre kokoro:em_alex
  seg.json = [{clave, idx, texto, base?}] -> <base>.wav + <base>.json ([{w,t0,t1}]) y manifest.json
Modo simple:
  voz_local.py --texto "Hola" --salida x.wav --voz-nombre chatterbox

Tiempos por palabra: los motores no los dan; se obtienen con Whisper (video-env, --word_timestamps) y se alinean
con las palabras del guion (difflib). Las cifras («2,9 %») se pronuncian mejor normalizadas: ver normalizar().
"""
import argparse, difflib, hashlib, json, os, re, subprocess, sys, tempfile, time, unicodedata
from pathlib import Path

HOME = Path(os.environ.get("USERPROFILE", str(Path.home())))
WHISPER = HOME / ".claude" / "video-env" / "Scripts" / "whisper.exe"
PRESETS = {"chatterbox": "exag=0.5,cfg=0.5", "chatterbox-expresivo": "exag=0.8,cfg=0.3"}
_UNI = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"]


def normalizar(texto):
    """Cifras a como se leen: '2,9 %' -> '2 coma 9 por ciento'; '4,25 %' -> '4 coma 25 por ciento'; '%' -> 'por ciento'."""
    t = re.sub(r"(\d+)[,.](\d+)\s*%", r"\1 coma \2 por ciento", texto)
    t = re.sub(r"(\d+)\s*%", r"\1 por ciento", t)
    t = re.sub(r"(\d+),(\d+)", r"\1 coma \2", t)
    return t.replace("€", " euros").replace("$", " dólares")


def _parse(nombre):
    motor, _, resto = nombre.partition(":")
    if motor in PRESETS and not resto:
        resto = PRESETS[motor]
    motor = "chatterbox" if motor.startswith("chatterbox") else motor
    kv, pos = {}, None
    for p in [x for x in resto.split(",") if x]:
        if "=" in p:
            k, v = p.split("=", 1); kv[k.strip()] = v.strip()
        else:
            pos = p.strip()
    return motor, pos, kv


class Motor:
    """Carga el modelo una sola vez y sintetiza frases sueltas -> (numpy float32 mono, sr)."""
    def __init__(self, nombre):
        import torch
        self.motor, self.pos, self.kv = _parse(nombre)
        self.dev = "cuda" if torch.cuda.is_available() else "cpu"
        if self.motor == "kokoro":
            from kokoro import KPipeline
            self.pipe = KPipeline(lang_code="e", repo_id="hexgrad/Kokoro-82M", device=self.dev)
            self.voz = self.pos or "em_alex"
            self.sr = 24000
        elif self.motor == "chatterbox":
            from chatterbox.mtl_tts import ChatterboxMultilingualTTS
            self.m = ChatterboxMultilingualTTS.from_pretrained(self.dev)
            self.sr = self.m.sr
        else:
            sys.exit(f"voz_local: motor desconocido '{self.motor}' (chatterbox | kokoro)")

    def sintetizar(self, texto):
        import numpy as np, torch
        if self.motor == "kokoro":
            vel = float(self.kv.get("vel", 1.0))
            partes = [a.detach().cpu().numpy() if hasattr(a, "detach") else np.asarray(a)
                      for _, _, a in self.pipe(texto, voice=self.voz, speed=vel, split_pattern=r"\n+") if a is not None]
            return np.concatenate(partes).astype("float32"), self.sr
        if "seed" in self.kv:
            torch.manual_seed(int(self.kv["seed"]))
        wav = self.m.generate(texto, language_id="es", audio_prompt_path=self.kv.get("ref"),
                              exaggeration=float(self.kv.get("exag", 0.5)), cfg_weight=float(self.kv.get("cfg", 0.5)),
                              temperature=float(self.kv.get("temp", 0.8)))
        return wav.squeeze().detach().cpu().numpy().astype("float32"), self.sr


def recortar(x, sr, umbral=0.012, margen=0.06):
    """Quita silencio inicial/final (deja 60 ms) y aplica fundidos de 15 ms."""
    import numpy as np
    idx = np.where(np.abs(x) > umbral)[0]
    if len(idx):
        x = x[max(0, idx[0] - int(margen * sr)): idx[-1] + int(margen * sr)]
    n = min(int(0.015 * sr), len(x) // 2)
    if n:
        r = np.linspace(0, 1, n, dtype="float32"); x = x.copy(); x[:n] *= r; x[-n:] *= r[::-1]
    return x


def _norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def alinear(texto, ws, dur):
    """Palabras del guion (con puntuación) + palabras de Whisper [{word,start,end}] -> [{w,t0,t1}]."""
    toks = re.findall(r"\S+", texto)
    if not ws:
        tot = sum(len(t) + 1 for t in toks); t, res = 0.0, []
        for k in toks:
            d = dur * (len(k) + 1) / tot; res.append({"w": k, "t0": t, "t1": t + d}); t += d
        return res
    a = [_norm(t) for t in toks]; b = [_norm(w["word"]) for w in ws]
    ven = [None] * len(toks)  # ventana (t0,t1) por token
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                ven[i1 + k] = (ws[j1 + k]["start"], ws[j1 + k]["end"])
        elif i2 > i1:
            lo = ws[j1]["start"] if j2 > j1 else (ws[j1 - 1]["end"] if j1 > 0 else 0.0)
            hi = ws[j2 - 1]["end"] if j2 > j1 else (ws[j1]["start"] if j1 < len(ws) else dur)
            grupo = toks[i1:i2]; tot = sum(len(g) + 1 for g in grupo); t = lo
            for k, g in enumerate(grupo):
                d = max(hi - lo, 0.0) * (len(g) + 1) / tot; ven[i1 + k] = (t, t + d); t += d
    res = [{"w": toks[i], "t0": float(ven[i][0]), "t1": float(max(ven[i][1], ven[i][0]))} for i in range(len(toks))]
    return res


def whisper_palabras(wavs):
    """Una sola llamada a whisper.exe (small, es) para varios WAV -> {ruta: [{word,start,end}]}."""
    with tempfile.TemporaryDirectory() as td:
        cmd = [str(WHISPER), *map(str, wavs), "--model", "small", "--language", "es", "--word_timestamps", "True",
               "--output_format", "json", "--output_dir", td, "--verbose", "False", "--fp16", "False"]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={**os.environ, "PYTHONUTF8": "1"})
        res = {}
        for w in wavs:
            d = json.loads((Path(td) / (Path(w).stem + ".json")).read_text(encoding="utf-8"))
            res[str(w)] = {"texto": d.get("text", "").strip(), "palabras": [p for s in d["segments"] for p in s["words"]]}
        return res


def generar(motor, items, normalizar_cifras=True, con_tiempos=True):
    """items = [{texto, wav, json?}] -> lista de dicts {wav, dur, gen_s, palabras, whisper}. Escribe WAV 24 kHz mono 16-bit."""
    import soundfile as sf
    out = []
    for it in items:
        t0 = time.time()
        x, sr = motor.sintetizar(normalizar(it["texto"]) if normalizar_cifras else it["texto"])
        x = recortar(x, sr)
        Path(it["wav"]).parent.mkdir(parents=True, exist_ok=True)
        sf.write(it["wav"], x, sr, subtype="PCM_16")
        out.append({"wav": str(it["wav"]), "dur": len(x) / sr, "gen_s": time.time() - t0, "texto": it["texto"]})
    if con_tiempos:
        w = whisper_palabras([o["wav"] for o in out])
        for o, it in zip(out, items):
            o["whisper"] = w[o["wav"]]["texto"]
            o["palabras"] = alinear(it["texto"], w[o["wav"]]["palabras"], o["dur"])
            if it.get("json"):
                Path(it["json"]).write_text(json.dumps(o["palabras"], ensure_ascii=False), encoding="utf-8")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--segmentos"); ap.add_argument("--texto"); ap.add_argument("--salida", required=True)
    ap.add_argument("--voz-nombre", default="chatterbox")
    ap.add_argument("--sin-normalizar", action="store_true", help="no convertir '2,9 %%' a palabras")
    a = ap.parse_args()
    motor = Motor(a.voz_nombre)
    if a.texto:
        r = generar(motor, [{"texto": a.texto, "wav": a.salida, "json": str(Path(a.salida).with_suffix(".json"))}], not a.sin_normalizar)[0]
        print(json.dumps({k: r[k] for k in ("wav", "dur", "gen_s", "whisper")}, ensure_ascii=False)); return
    out = Path(a.salida); out.mkdir(parents=True, exist_ok=True)
    segs = json.loads(Path(a.segmentos).read_text(encoding="utf-8"))
    items = []
    for s in segs:
        base = s.get("base") or f"{s['clave']}-{s['idx']}-{hashlib.sha1((a.voz_nombre + s['texto']).encode()).hexdigest()[:10]}"
        items.append({"texto": s["texto"], "wav": str(out / f"{base}.wav"), "json": str(out / f"{base}.json")})
    res = generar(motor, items, not a.sin_normalizar)
    (out / "local-manifest.json").write_text(json.dumps([{k: v for k, v in r.items()} for r in res], ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"voz_local: {len(res)} frases, {sum(r['dur'] for r in res):.1f} s de audio, {sum(r['gen_s'] for r in res):.1f} s de GPU ({a.voz_nombre})")


if __name__ == "__main__":
    main()
