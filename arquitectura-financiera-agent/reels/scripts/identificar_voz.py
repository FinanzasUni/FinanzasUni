"""Transcribe el arranque de varios audios para saber a qué reel corresponde cada uno.

Uso: identificar_voz.py <audio1> [<audio2> ...]   -> imprime JSON [{"archivo", "texto"}]
Whisper small, español, primeros 12 s. Python: %USERPROFILE%\\.claude\\video-env\\Scripts\\python.exe
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import whisper

def main():
    archivos = sys.argv[1:]
    modelo = whisper.load_model("small")
    out = []
    with tempfile.TemporaryDirectory() as tmp:
        for i, a in enumerate(archivos):
            wav = Path(tmp) / f"a{i}.wav"
            r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-t", "12", "-i", a, "-ar", "16000", "-ac", "1", str(wav)])
            if r.returncode or not wav.exists():
                out.append({"archivo": a, "texto": "", "error": "no se pudo leer"})
                continue
            out.append({"archivo": a, "texto": modelo.transcribe(str(wav), language="es")["text"].strip()})
    print(json.dumps(out, ensure_ascii=False))

if __name__ == "__main__":
    main()
