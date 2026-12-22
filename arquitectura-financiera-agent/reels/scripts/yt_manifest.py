"""Manifiesto de voz para el vídeo de YouTube «Tu primera nómina» (ejemplos/yt-nomina-frases.json).

  --guia  <carpeta con <id>.wav y <id>.json de voz_local.py>   -> manifest.json en esa carpeta (voz IA provisional)
  --diego <voz-diego.wav|.m4a ...> --salida <carpeta>        -> graba de corrido (uno o varios archivos, en orden): Whisper small (es) con
        tiempos por palabra, alinea con el texto de cada frase, corta un WAV por frase y escribe manifest.json con el MISMO formato.
Formato: {id: {dur, wav, palabras:[{w,t0,t1}]}} (tiempos relativos al WAV de la frase). Python: video-env.
"""
import argparse, json, re, subprocess, sys, tempfile, wave
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from voz_local import alinear, whisper_palabras  # solo stdlib en la importación; torch se carga dentro de Motor

import os, unicodedata
def whisper_words(wav, modelo="medium"):
    with tempfile.TemporaryDirectory() as td:
        subprocess.run([str(Path(os.environ.get("USERPROFILE", "")) / ".claude" / "video-env" / "Scripts" / "whisper.exe"), str(wav), "--model", modelo, "--language", "es", "--word_timestamps", "True",
                        "--output_format", "json", "--output_dir", td, "--verbose", "False", "--fp16", "False"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env={**os.environ, "PYTHONUTF8": "1"})
        d = json.loads((Path(td) / (Path(wav).stem + ".json")).read_text(encoding="utf-8"))
    return [{"word": w["word"], "start": w["start"], "end": w["end"]} for sg in d["segments"] for w in sg["words"]]

def _n(w):
    w = unicodedata.normalize("NFD", w.lower()); return re.sub(r"[^a-z0-9]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))

def corregir(tokens):
    """Solo errores evidentes de reconocimiento: handle, cifras partidas, 50-30-20 y %."""
    out = []
    for t in tokens:
        w = t["w"].strip()
        if not w: continue
        if re.fullmatch(r"-\d+[.,]?", w) and out and out[-1]["w"][-1:].isdigit():  # «50» «-30» «-20.» -> «50/30/20.»
            out[-1]["w"] += "/" + w[1:]; out[-1]["t1"] = t["t1"]; continue
        if w.startswith(".") and out and out[-1]["w"][-1:].isdigit():  # «1» «.200» -> «1.200»
            out[-1]["w"] += w; out[-1]["t1"] = t["t1"]; continue
        if re.fullmatch(r"\d+-\d+-\d+[.,]?", w): w = w.replace("-", "/")
        w = re.sub(r"^(\d+)%", r"\1 %", w)
        n = _n(w)
        if n in ("live", "lif", "laif", "lifo", "life"): w = re.sub(r"[^\W\d_]+", "life", w, count=1)
        if n in ("arrobo", "arobar", "arrobar"): w = "arroba"
        if n == "veria": w = re.sub(r"[^\W\d_]+", "avería", w, count=1)
        if n == "tenerse": w = re.sub(r"[^\W\d_]+", "tener ese", w, count=1)  # «tener ese primer mes» (small lo oye así; medium lo funde)
        if n == "porcentajas": w = re.sub(r"[^\W\d_]+", "porcentaje", w, count=1)
        out.append({**t, "w": w})
    for k in range(1, len(out) - 1):  # «te dan 1.600» -> «te quedan 1.600»
        if _n(out[k]["w"]) == "dan" and _n(out[k - 1]["w"]) == "te" and out[k + 1]["w"][:1].isdigit(): out[k]["w"] = re.sub(r"[^\W\d_]+", "quedan", out[k]["w"], count=1)
    # «financiera a life» -> «financiera life»
    res = []
    for t in out:
        if _n(t["w"]) == "life" and res and _n(res[-1]["w"]) == "a" and len(res) > 1 and _n(res[-2]["w"]) == "financiera": res.pop()
        res.append(t)
    return res

REUSAR = "--reusar-whisper" in sys.argv
FRASES = Path(__file__).parent.parent / "ejemplos" / (sys.argv[sys.argv.index("--frases") + 1] if "--frases" in sys.argv else "yt-nomina-frases.json")

def dur(w):
    with wave.open(str(w)) as f: return f.getnframes() / f.getframerate()

def guia(carpeta, tempo=1.0):
    c = Path(carpeta); man = {}
    for i, t in json.loads(FRASES.read_text(encoding="utf-8")):
        w = c / f"{i}.wav"; pal = json.loads((c / f"{i}.json").read_text(encoding="utf-8"))
        if tempo != 1.0:  # voz guia mas pausada (ffmpeg atempo conserva el tono); tiempos escalados
            lento = c / "lento"; lento.mkdir(exist_ok=True); w2 = lento / f"{i}.wav"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(w), "-af", f"atempo={tempo}", str(w2)], check=True)
            w = w2; pal = [{"w": p["w"], "t0": p["t0"] / tempo, "t1": p["t1"] / tempo} for p in pal]
        man[i] = {"dur": dur(w), "wav": str(w), "palabras": pal}
    (c / "manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"manifest guia: {len(man)} frases, {sum(m['dur'] for m in man.values()):.1f} s")

NUM = [("dos mil ochocientos ochenta", "2880"), ("mil doscientos", "1200"), ("trescientos sesenta", "360"), ("doscientos cuarenta", "240"), ("seiscientos", "600")]

def a_digitos(t):
    """Texto de alineacion para una locucion humana: Whisper escribe las cifras con digitos."""
    for k, v in NUM: t = t.replace(k, v)
    return t

def diego(archivos, salida, cortes=(), whisper_json=None, modelo="medium"):
    """Voz real: [cortes] (ini:fin en s del original) se eliminan; HPF 80 Hz + reduccion de ruido suave + limitador; Whisper; corte por frases."""
    out = Path(salida); out.mkdir(parents=True, exist_ok=True)
    frases = json.loads(FRASES.read_text(encoding="utf-8"))
    with tempfile.TemporaryDirectory() as td:
        lista = Path(td) / "l.txt"
        lista.write_text("".join(f"file '{Path(a).resolve().as_posix()}'\n" for a in archivos), encoding="utf-8")
        crudo = Path(td) / "crudo.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lista), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(crudo)], check=True)
        filtro_cortes = sorted(cortes)
        cadena = []
        if filtro_cortes:
            ex = "+".join(f"between(t,{a},{b})" for a, b in filtro_cortes)
            cadena.append(f"aselect='not({ex})',asetpts=N/SR/TB")
        cadena += ["highpass=f=80", "afftdn=nr=8:nf=-40", "alimiter=limit=0.89:level=disabled"]
        total = out / "voz-diego-completa.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(crudo), "-af", ",".join(cadena), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(total)], check=True)
    d = dur(total)
    cache = out / "whisper-limpio.json"
    ws = json.loads(cache.read_text(encoding="utf-8")) if REUSAR and cache.exists() else whisper_words(total, modelo)  # Whisper (medium) sobre el audio ya cortado y limpio: tiempos y texto reales
    (out / "whisper-limpio.json").write_text(json.dumps(ws, ensure_ascii=False), encoding="utf-8")
    textos = [(i, a_digitos(t)) for i, t in frases if i != "z1"]
    pal = alinear(" ".join(t for _, t in textos), ws, d)
    # limites de cada frase = primera/ultima palabra; margen ajustado a los huecos vecinos
    tramos, k = [], 0
    for i, t in textos:
        n = len(re.findall(r"\S+", t)); ps = pal[k:k + n]; k += n; tramos.append((i, ps))
    # silencios reales (-40 dB, >=0,12 s): los cortes se ajustan a ellos para no comerse el final de una palabra
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(total), "-af", "silencedetect=noise=-40dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True)
    ini = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]; fin_ = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    sil = list(zip(ini, fin_))
    def snap_fin(b):
        c = [(abs(s0 - b), s0, s1) for s0, s1 in sil if abs(s0 - b) <= 0.45]
        if not c: return b
        _, s0, s1 = min(c); return s0 + min(0.2, (s1 - s0) / 2)
    def snap_ini(a):
        c = [(abs(s1 - a), s0, s1) for s0, s1 in sil if abs(s1 - a) <= 0.45]
        if not c: return a
        _, s0, s1 = min(c); return s1 - min(0.12, (s1 - s0) / 2)
    man = {}; prev_b = 0.0
    for j, (i, ps) in enumerate(tramos):
        ant = tramos[j - 1][1][-1]["t1"] if j else 0.0; sig = tramos[j + 1][1][0]["t0"] if j + 1 < len(tramos) else d
        a = max(0.0, ps[0]["t0"] - min(0.12, max(0.0, (ps[0]["t0"] - ant) / 2)))
        b = min(d, ps[-1]["t1"] + min(0.2, max(0.0, (sig - ps[-1]["t1"]) / 2)))
        a, b = snap_ini(a), snap_fin(b)
        a = max(a, prev_b); b = max(b, a + 0.2); prev_b = b  # sin solapes: cada palabra suena (y se subtitula) en una sola frase
        wav = out / f"{i}.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", str(total), "-af", "afade=t=in:d=0.01,afade=t=out:st=%.3f:d=0.02" % max(0, b - a - 0.02), "-c:a", "pcm_s16le", str(wav)], check=True)
        dichas = [{"w": w["word"], "t0": max(0.0, w["start"] - a), "t1": min(b, w["end"]) - a} for w in ws if a <= (w["start"] + w["end"]) / 2 < b]
        man[i] = {"dur": b - a, "wav": str(wav), "palabras": corregir(dichas) or [{"w": p["w"], "t0": p["t0"] - a, "t1": p["t1"] - a} for p in ps]}
    man["z1"] = {"dur": 2.0, "wav": None, "palabras": []}  # aviso final: solo texto en pantalla (no se graba)
    (out / "manifest.json").write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"manifest diego: {len(man)} frases, {sum(m['dur'] for m in man.values()):.1f} s de voz sobre {d:.1f} s limpios")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--guia"); ap.add_argument("--diego", nargs="+"); ap.add_argument("--salida"); ap.add_argument("--tempo", type=float, default=1.0); ap.add_argument("--cortar", action="append", default=[], help="ini:fin en s del original (repetible)"); ap.add_argument("--whisper-json"); ap.add_argument("--modelo", default="medium"); ap.add_argument("--reusar-whisper", action="store_true"); ap.add_argument("--frases")
    a = ap.parse_args()
    if a.guia: guia(a.guia, a.tempo)
    else: diego(a.diego, a.salida, [tuple(map(float, c.split(":"))) for c in a.cortar], a.whisper_json, a.modelo)
