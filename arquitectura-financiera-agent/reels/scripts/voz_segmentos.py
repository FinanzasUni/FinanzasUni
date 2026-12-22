"""Reparte la voz de Diego (salida de voz_propia.py) en una frase por escena para el reel semanal.

Uso:
  voz_segmentos.py <carpeta_voz> <guion-voz.json> <manifest.json>

<carpeta_voz> = la que deja voz_propia.py (voz.wav + voz.json, con un bloque por escena).
guion-voz.json = {"bloques": [{"clave": "gancho"|"n1"|...|"cierre", "texto": "..."}]}, en el orden del reel.
manifest.json = [{clave, idx, texto, dur, archivo, palabras:[{w,t0,t1}]}], el formato de voz_semanal.py,
  para `npm run semanal -- <ep.json> <salida.mp4> --manifest=<manifest.json>`.
Los subtítulos usan las palabras del GUION (texto verificado) con los tiempos de Whisper; las que Whisper
no reconoce se interpolan entre las vecinas.
"""
import difflib, json, re, subprocess, sys
from pathlib import Path
from voz_propia import norm

FIN_EXTRA = 0.18  # s tras la última palabra de cada frase


def main():
    carpeta, guion, salida = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    voz = json.loads((carpeta / "voz.json").read_text(encoding="utf-8"))
    bloques = json.loads(guion.read_text(encoding="utf-8"))["bloques"]
    pal, ini = voz["palabras"], voz["inicios"]
    if len(ini) != len(bloques):
        sys.exit(f"voz.json tiene {len(ini)} bloques y el guion {len(bloques)}")
    total = pal[-1]["t1"] + 0.25
    # Cortes en el punto más silencioso cerca del cambio de frase: los tiempos de Whisper fallan unas décimas
    # y cortar en ellos se come el principio o el final de las palabras.
    import wave
    import numpy as np
    w = wave.open(str(carpeta / "voz.wav")); sr = w.getframerate(); ch = w.getnchannels()
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, ch)[:, 0].astype(float)
    def energia(t, v=0.03):
        a = max(0, int((t - v / 2) * sr)); seg = x[a:a + int(v * sr)]
        return float((seg ** 2).mean()) if len(seg) else 0.0
    cortes = [0.0]
    for t in ini[1:]:
        t0 = t + 0.12  # inicio de la primera palabra según Whisper (voz_propia resta MARGEN=0.12)
        candidatos = np.arange(t0 - 0.7, t0 + 0.25, 0.01)
        mejor = min(candidatos, key=lambda c: energia(c))
        # Centro de la pausa: se amplía a ambos lados mientras siga 10 dB por debajo del habla (o 10x la energía mínima).
        umbral = max(energia(mejor) * 10, 1e-3 * (x ** 2).mean())
        a = b = mejor
        while a - 0.01 > t0 - 1.2 and energia(a - 0.01) < umbral: a -= 0.01
        while b + 0.01 < t0 + 0.4 and energia(b + 0.01) < umbral: b += 0.01
        cortes.append(float(max(cortes[-1] + 0.5, (a + b) / 2)))
    limites = cortes[1:] + [total]
    seg_dir = carpeta / "frases"; seg_dir.mkdir(exist_ok=True)
    manifest = []
    for i, b in enumerate(bloques):
        s, sig = cortes[i], limites[i]
        ws = [w for w in pal if s <= (w["t0"] + w["t1"]) / 2 < sig]
        e = sig
        # La plantilla ya pone su pausa entre escenas: se deja como mucho 0,12 s de silencio delante y 0,15 s detrás.
        umbral_voz = 1e-2 * (x ** 2).mean()
        t = s
        while t < e - 0.3 and energia(t, 0.02) < umbral_voz: t += 0.01
        s = max(s, t - 0.12)
        t = e
        while t > s + 0.3 and energia(t, 0.02) < umbral_voz: t -= 0.01
        e = min(e, t + 0.15)
        archivo = seg_dir / f"{i:02d}-{b['clave']}.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(carpeta / "voz.wav"), "-ss", f"{s:.3f}", "-to", f"{e:.3f}",
                        "-af", "afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse", str(archivo)], check=True)
        # Palabras del guion con los tiempos de Whisper (relativos al inicio de la frase).
        g = re.findall(r"\S+", b["texto"])
        gn, tn = [norm(w) for w in g], [norm(w["w"]) for w in ws]
        tiempos = [None] * len(g)
        for blk in difflib.SequenceMatcher(None, gn, tn, autojunk=False).get_matching_blocks():
            for k in range(blk.size):
                w = ws[blk.b + k]
                tiempos[blk.a + k] = (max(0.0, w["t0"] - s), max(0.0, w["t1"] - s))
        # Interpolación de las no reconocidas entre la vecina anterior y la siguiente.
        dur = e - s
        k = 0
        while k < len(g):
            if tiempos[k] is not None:
                k += 1; continue
            j = k
            while j < len(g) and tiempos[j] is None:
                j += 1
            a = tiempos[k - 1][1] if k > 0 else min(0.12, dur)
            z = tiempos[j][0] if j < len(g) else max(a, dur - FIN_EXTRA)
            paso = (z - a) / (j - k) if j > k else 0
            for n in range(k, j):
                tiempos[n] = (a + paso * (n - k), a + paso * (n - k + 1))
            k = j
        palabras = [{"w": w, "t0": round(t0, 3), "t1": round(max(t1, t0 + 0.05), 3)} for w, (t0, t1) in zip(g, tiempos)]
        manifest.append({"clave": b["clave"], "idx": 0, "texto": b["texto"], "dur": round(dur, 3), "archivo": str(archivo.resolve()),
                         "palabras": palabras})
    salida.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps([{"clave": m["clave"], "dur": m["dur"]} for m in manifest], ensure_ascii=False))


if __name__ == "__main__":
    main()
