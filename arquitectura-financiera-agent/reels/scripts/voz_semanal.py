"""Genera la voz del reel semanal: una frase = un MP3 + tiempos por palabra.

Uso (lo llama render-semanal.mjs; también se puede ejecutar a mano):
  voz_semanal.py <segmentos.json> <carpeta_salida> [--proveedor edge|elevenlabs|local] [--voz NOMBRE] [--rate +6%] [--pitch +0Hz]

segmentos.json = [{clave, idx, texto}, ...]  ->  <carpeta_salida>/manifest.json = [{clave, idx, texto, archivo, dur, palabras:[{w,t0,t1}]}]
Proveedores:
  edge        (por defecto, gratis) edge-tts, voces neurales es-ES. Sin clave.
  elevenlabs  (de pago, NO se usa hasta que Diego lo apruebe) necesita ELEVENLABS_API_KEY y ELEVENLABS_VOICE_ID en el entorno.
  local       (gratis, GPU, sin claves) voz_local.py en %USERPROFILE%\\.venvs\\tts-local: --voz kokoro:em_alex | chatterbox | chatterbox-expresivo | chatterbox:exag=0.5,cfg=0.5,ref=<wav sintetico>. WAV en vez de MP3.
Python: %USERPROFILE%\\.claude\\video-env\\Scripts\\python.exe
"""
import argparse, asyncio, base64, hashlib, json, os, re, subprocess, sys, urllib.request
from pathlib import Path


def duracion(archivo):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(archivo)], text=True)
    return float(out.strip())


def repartir(texto, dur):
    """Plan B: tiempos por palabra proporcionales a los caracteres."""
    ws = re.findall(r"\S+", texto)
    tot = sum(len(w) + 1 for w in ws) or 1
    t, res = 0.0, []
    for w in ws:
        d = dur * (len(w) + 1) / tot
        res.append({"w": w, "t0": t, "t1": t + d})
        t += d
    return res


async def edge(texto, archivo, voz, rate, pitch):
    import edge_tts
    com = edge_tts.Communicate(texto, voz, rate=rate, pitch=pitch, boundary="WordBoundary")
    palabras = []
    with open(archivo, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                t0 = ch["offset"] / 1e7
                palabras.append({"w": ch["text"], "t0": t0, "t1": t0 + ch["duration"] / 1e7})
    return palabras


def elevenlabs(texto, archivo, voz, rate, pitch):
    """Camino de pago ya preparado (no se ejecuta en la plantilla gratuita). API con marcas de tiempo por carácter."""
    clave, voice_id = os.environ.get("ELEVENLABS_API_KEY"), voz or os.environ.get("ELEVENLABS_VOICE_ID")
    if not clave or not voice_id:
        sys.exit("elevenlabs: faltan ELEVENLABS_API_KEY y/o ELEVENLABS_VOICE_ID en el entorno")
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps({"text": texto, "model_id": os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2"), "language_code": "es"}).encode(),
        headers={"xi-api-key": clave, "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        d = json.load(r)
    Path(archivo).write_bytes(base64.b64decode(d["audio_base64"]))
    al = d["alignment"]
    palabras, cur, ini = [], "", None
    for c, a, b in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
        if c.isspace():
            if cur:
                palabras.append({"w": cur, "t0": ini, "t1": fin}); cur, ini = "", None
        else:
            ini = a if ini is None else ini
            cur, fin = cur + c, b
    if cur:
        palabras.append({"w": cur, "t0": ini, "t1": fin})
    return palabras


def con_puntuacion(texto, palabras):
    """El TTS devuelve las palabras sin puntuación: se restituyen los tokens del guion (mismo orden) para los subtítulos."""
    toks = re.findall(r"\S+", texto)
    if len(toks) == len(palabras):
        return [{**p, "w": t} for p, t in zip(palabras, toks)]
    if not palabras:
        return palabras
    a, b = palabras[0]["t0"], palabras[-1]["t1"]
    return [{**w, "t0": a + w["t0"] * (b - a) / (repartir(texto, 1)[-1]["t1"] or 1), "t1": a + w["t1"] * (b - a)} for w in repartir(texto, 1.0)]


def local_lote(segs, out, voz, hashes):
    """Proveedor local: un solo proceso en el entorno tts-local (carga el modelo una vez) para las frases sin cachear."""
    py = Path(os.environ.get("USERPROFILE", str(Path.home()))) / ".venvs" / "tts-local" / "Scripts" / "python.exe"
    if not py.exists():
        sys.exit(f"local: falta el entorno {py} (ver reels/README.md, apartado Voz local)")
    pend = [{**s, "base": f"{s['clave']}-{s['idx']}-{h}"} for s, h in zip(segs, hashes) if not (out / f"{s['clave']}-{s['idx']}-{h}.json").exists()]
    if pend:
        sj = out / "segmentos-local.json"
        sj.write_text(json.dumps(pend, ensure_ascii=False), encoding="utf-8")
        subprocess.run([str(py), "-I", str(Path(__file__).with_name("voz_local.py")), "--segmentos", str(sj), "--salida", str(out), "--voz-nombre", voz],
                       check=True, env={**os.environ, "PYTHONUTF8": "1"})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("segmentos"); ap.add_argument("salida")
    ap.add_argument("--proveedor", default="edge", choices=["edge", "elevenlabs", "local"])
    ap.add_argument("--voz", default="es-ES-AlvaroNeural")
    ap.add_argument("--rate", default="+10%"); ap.add_argument("--pitch", default="+0Hz")
    a = ap.parse_args()
    out = Path(a.salida); out.mkdir(parents=True, exist_ok=True)
    if a.proveedor == "local" and a.voz == "es-ES-AlvaroNeural":
        a.voz = "kokoro:em_alex"  # voz por defecto del proveedor local (la de edge no aplica)
    segs = json.loads(Path(a.segmentos).read_text(encoding="utf-8"))
    manifest = []
    hs = [hashlib.sha1(f"{a.proveedor}|{a.voz}|{a.rate}|{a.pitch}|{s['texto']}".encode()).hexdigest()[:10] for s in segs]
    if a.proveedor == "local":
        local_lote(segs, out, a.voz, hs)
    for s, h in zip(segs, hs):
        mp3, meta = out / f"{s['clave']}-{s['idx']}-{h}.{'wav' if a.proveedor == 'local' else 'mp3'}", out / f"{s['clave']}-{s['idx']}-{h}.json"
        if mp3.exists() and meta.exists():
            palabras = json.loads(meta.read_text(encoding="utf-8"))
        else:
            if a.proveedor == "edge":
                palabras = asyncio.run(edge(s["texto"], mp3, a.voz, a.rate, a.pitch))
            else:
                palabras = elevenlabs(s["texto"], mp3, a.voz, a.rate, a.pitch)
            if not palabras:
                palabras = repartir(s["texto"], duracion(mp3))
            palabras = con_puntuacion(s["texto"], palabras)
            meta.write_text(json.dumps(palabras, ensure_ascii=False), encoding="utf-8")
        dur = min(duracion(mp3), palabras[-1]["t1"] + 0.18)  # recorta el silencio final que añade el TTS
        manifest.append({**s, "archivo": str(mp3), "dur": dur, "palabras": palabras})
    (out / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"voz: {len(manifest)} frases, {sum(m['dur'] for m in manifest):.1f} s de audio ({a.proveedor}, {a.voz}, rate {a.rate})")


if __name__ == "__main__":
    main()
