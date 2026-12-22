"""Prepara la voz grabada por Diego para un reel: limpieza, silencios, Whisper y tiempos por escena.

Uso:
  voz_propia.py <grabacion> <guion-voz.json> <carpeta_salida> [--modelo small]

guion-voz.json = {"bloques": [{"clave": "gancho", "texto": "..."}, ... 5 en el orden del reel]}
Salida en <carpeta_salida>:
  voz.wav   48 kHz estéreo, limpia, silencios largos acortados, -14 LUFS
  voz.json  {"archivo": "voz.wav", "duracion", "escenas": [s x5], "inicios": [s x5], "palabras": [{w,t0,t1}], "cobertura"}
Python: %USERPROFILE%\\.claude\\video-env\\Scripts\\python.exe
"""
import argparse, difflib, json, re, subprocess, sys, tempfile, unicodedata
from pathlib import Path

PAUSA_MAX = 0.6   # s: un silencio más largo entre palabras se recorta...
PAUSA_DEJA = 0.3  # ...a esto
MARGEN = 0.12     # s antes de la primera palabra de cada escena
COLA = 0.9        # s de cierre tras la última palabra (deja leer el CTA)


def ff(*args):
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args], check=True)


def lufs(archivo):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(archivo), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9ñ]", "", w)


def transcribir(wav, modelo):
    import whisper
    m = whisper.load_model(modelo)
    r = m.transcribe(str(wav), language="es", word_timestamps=True, fp16=False, condition_on_previous_text=False)
    return [{"w": x["word"].strip(), "t0": float(x["start"]), "t1": float(x["end"])} for s in r["segments"] for x in s.get("words", []) if x["word"].strip()]


def silencios(wav, d=PAUSA_MAX):
    """Silencios reales medidos por nivel (no por Whisper: si se salta una palabra, no se corta voz)."""
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", f"silencedetect=n=-38dB:d={d}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    ini = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    fin = [float(x) for x in re.findall(r"silence_end: (-?[\d.]+)", err)]
    return list(zip(ini, fin))


def tramos_a_conservar(pal, dur, sil):
    """Intervalos de audio que se quedan: de la primera a la última palabra, con los silencios largos recortados a PAUSA_DEJA."""
    ini, fin = max(0.0, pal[0]["t0"] - 0.15), min(dur, pal[-1]["t1"] + 0.25)
    tramos, a = [], ini
    for s0, s1 in sil:
        s0, s1 = max(s0, ini), min(s1, fin)
        if s1 - s0 > PAUSA_MAX and s0 >= a:
            tramos.append((a, s0 + PAUSA_DEJA / 2))
            a = s1 - PAUSA_DEJA / 2
    tramos.append((a, fin))
    return tramos


def desmapear(t, tramos):
    """Inverso de remapear: segundo del audio recortado -> segundo de la grabación limpia."""
    acc = 0.0
    for a, b in tramos:
        if t <= acc + (b - a):
            return a + (t - acc)
        acc += b - a
    return tramos[-1][1]


def restar(tramos, x, y):
    res = []
    for a, b in tramos:
        if b <= x or a >= y:
            res.append((a, b))
        else:
            if a < x: res.append((a, x))
            if b > y: res.append((y, b))
    return res


def remapear(t, tramos):
    acc = 0.0
    for a, b in tramos:
        if t <= b:
            return acc + max(0.0, t - a)
        acc += b - a
    return acc


def inicios_por_bloque(bloques, pal):
    """Alinea las palabras del guion con las transcritas y devuelve el índice de la primera palabra de cada bloque."""
    g, dueño = [], []
    for i, b in enumerate(bloques):
        for w in re.findall(r"\S+", b["texto"]):
            if norm(w):
                g.append(norm(w)); dueño.append(i)
    t = [norm(p["w"]) for p in pal]
    sm = difflib.SequenceMatcher(None, g, t, autojunk=False)
    mapa = {}
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            mapa[blk.a + k] = blk.b + k
    # Inicio de un bloque = palabra siguiente a la última reconocida del bloque anterior
    # (las cifras que Whisper escribe en número, "2,50", no casan con el guion en letra).
    # Si la primera palabra del bloque se reconoce, el bloque empieza ahí (lo más fiable).
    inicios, directos = [0], [True]
    for i in range(1, len(bloques)):
        primera = next((j for j in range(len(g)) if dueño[j] == i), None)
        prev = [mapa[j] for j in range(len(g)) if dueño[j] == i - 1 and j in mapa]
        if primera is not None and primera in mapa:
            inicios.append(mapa[primera]); directos.append(True)
            continue
        elif prev:
            inicios.append(max(prev) + 1)
        else:
            idx = [j for j in range(len(g)) if dueño[j] == i]
            inicios.append(next((mapa[j] for j in idx if j in mapa), None))
        directos.append(False)
    cobertura = len(mapa) / max(1, len(g))
    # Bloques sin coincidencia: se interpolan entre vecinos.
    for i, v in enumerate(inicios):
        if v is None:
            prev = next((inicios[k] for k in range(i - 1, -1, -1) if inicios[k] is not None), 0)
            nxt = next((inicios[k] for k in range(i + 1, len(inicios)) if inicios[k] is not None), len(pal) - 1)
            inicios[i] = (prev + nxt) // 2
    inicios[0] = 0
    for i in range(1, len(inicios)):  # siempre crecientes y dentro de la transcripción
        inicios[i] = min(max(inicios[i], inicios[i - 1] + 1), len(pal) - 1)
    return inicios, cobertura, directos


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("grabacion"); ap.add_argument("guion"); ap.add_argument("salida")
    ap.add_argument("--modelo", default="medium")
    ap.add_argument("--quitar", action="append", default=[], help="a-b en segundos del voz.wav anterior; se puede repetir")
    a = ap.parse_args()
    out = Path(a.salida); out.mkdir(parents=True, exist_ok=True)
    bloques = json.loads(Path(a.guion).read_text(encoding="utf-8"))["bloques"]
    if len(bloques) < 1:
        sys.exit("El guion no tiene bloques")

    with tempfile.TemporaryDirectory() as tmp:
        limpia = Path(tmp) / "limpia.wav"
        # Limpieza: graves de ruido fuera, reducción de ruido suave, 48 kHz mono.
        ff("-i", a.grabacion, "-af", "highpass=f=80,afftdn=nf=-25,lowpass=f=14000", "-ar", "48000", "-ac", "1", str(limpia))
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(limpia)], text=True))
        pal = transcribir(limpia, a.modelo)
        if not pal:
            sys.exit("Whisper no ha encontrado voz en la grabación")
        tramos = tramos_a_conservar(pal, dur, silencios(limpia))
        quitados = []
        for q in a.quitar:  # tramos a quitar a mano, en segundos del voz.wav sin --quitar (muletillas, palabras de más)
            x, y = (float(v) for v in q.split("-"))
            x, y = desmapear(x, tramos), desmapear(y, tramos)
            quitados.append((x, y))
            tramos = restar(tramos, x, y)
        pal = [p for p in pal if not any(x - 0.05 <= p["t0"] and p["t1"] <= y + 0.05 for x, y in quitados)]
        sel = "+".join(f"between(t,{x:.3f},{y:.3f})" for x, y in tramos)
        cortada = Path(tmp) / "cortada.wav"
        ff("-i", str(limpia), "-af", f"aselect='{sel}',asetpts=N/SR/TB", str(cortada))
        # Volumen para Instagram: -14 LUFS medido (ganancia + limitador a -1,5 dB; hasta 3 pasadas de ajuste) y estéreo.
        # Compresión suave de voz (menos diferencia entre picos y media) para que el limitador no se coma el volumen.
        actual = Path(tmp) / "comp.wav"
        ff("-i", str(cortada), "-af", "acompressor=threshold=0.05:ratio=3:attack=5:release=120:makeup=1", str(actual))
        for n in range(4):
            i_med = lufs(actual)
            if abs(i_med + 14.0) <= 0.5:
                break
            sig = Path(tmp) / f"vol{n}.wav"
            ff("-i", str(actual), "-af", f"volume={-14.0 - i_med:.2f}dB,alimiter=limit=0.84:level=false", str(sig))
            actual = sig
        ff("-i", str(actual), "-af", "aformat=sample_rates=48000:channel_layouts=stereo", str(out / "voz.wav"))

    pal2 = [{"w": p["w"], "t0": round(remapear(p["t0"], tramos), 3), "t1": round(remapear(p["t1"], tramos), 3)} for p in pal]
    idx, cobertura, directos = inicios_por_bloque(bloques, pal2)
    # Cortes deducidos (sin la primera palabra del bloque reconocida): se ajustan al final del silencio real
    # más cercano (±1,2 s) para no caer a mitad de frase. Los anclados a su primera palabra no se tocan.
    finales = [s1 for _, s1 in silencios(out / "voz.wav", d=0.2)]
    inicios = [0.0]
    for i, directo in zip(idx[1:], directos[1:]):
        t = pal2[i]["t0"]
        cerca = [e for e in finales if abs(e - t) <= 1.2 and e > inicios[-1] + 1]
        if cerca and not directo:
            t = min(cerca, key=lambda e: abs(e - t))
        inicios.append(max(0.0, t - MARGEN))
    fin = pal2[-1]["t1"] + COLA
    escenas = [round(b - a, 3) for a, b in zip(inicios, inicios[1:] + [fin])]
    res = {"archivo": "voz.wav", "duracion": round(fin, 3), "escenas": escenas, "inicios": [round(x, 3) for x in inicios],
           "cobertura": round(cobertura, 3), "palabras": pal2}
    (out / "voz.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({k: res[k] for k in ("duracion", "escenas", "inicios", "cobertura")}, ensure_ascii=False))
    if cobertura < 0.6:
        print(f"AVISO: solo coincide el {cobertura:.0%} del guion con lo grabado; revisa los cortes de escena.", file=sys.stderr)


if __name__ == "__main__":
    main()
