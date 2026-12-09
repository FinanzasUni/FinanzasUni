// Reels hechos por Claude: guion → voz (edge-tts) → escenas animadas (Playwright, frame a frame) → FFmpeg (H.264 + AAC).
// La voz es sintética y genérica (nunca un clon de la de Diego) y se etiqueta en pantalla y en el caption.
import { chromium } from "playwright-core";
import { execFile } from "child_process";
import { promisify } from "util";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync, existsSync, readdirSync } from "fs";
import { join, sep, basename } from "path";
import { tmpdir } from "os";
import { MUSICA_DIR, PYTHON_VOZ, VOZ } from "./config.js";
import { tema } from "./tema.js";
import { htmlEscena, htmlPortadaReel, cuesDe } from "./plantillas-reel.js";
import { lanzarNavegador } from "./render.js";

const run = promisify(execFile);
const PAUSA = 0.45; // silencio al final de cada escena
const nombreVoz = () => VOZ || tema.reel.voz;

async function duracionDe(archivo) {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", archivo]);
  return Number(stdout.trim());
}

async function sintetizar(texto, salida, simulado) {
  try {
    await run(PYTHON_VOZ, ["-m", "edge_tts", "--voice", nombreVoz(), "--text", texto, "--write-media", salida], { timeout: 60000 });
    return "edge-tts";
  } catch (e) {
    if (!simulado) throw new Error(`No se pudo generar la voz con edge-tts (¿internet? ¿está instalado en ${PYTHON_VOZ}?): ${e.message.split("\n")[0]}`);
    // Solo en pruebas simuladas: audio en silencio con la duración estimada (~2,6 palabras/s).
    const seg = Math.max(2, texto.split(/\s+/).length / 2.6);
    await run("ffmpeg", ["-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", String(seg), "-q:a", "9", salida]);
    return "silencio (edge-tts no disponible)";
  }
}

function elegirMusica() {
  if (!existsSync(MUSICA_DIR)) return null;
  const pistas = readdirSync(MUSICA_DIR).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f));
  return pistas.length ? join(MUSICA_DIR, pistas[Math.floor(Math.random() * pistas.length)]) : null;
}

export async function renderizarReel(dir, pieza, { simulado = false } = {}) {
  const R = tema.reel;
  const tmp = mkdtempSync(join(tmpdir(), "af-reel-"));
  try {
    // 1. Voz por escena y duración de cada una.
    const escenas = pieza.escenas;
    const info = [];
    let motor = "";
    for (let i = 0; i < escenas.length; i++) {
      const mp3 = join(tmp, `voz-${i}.mp3`);
      motor = await sintetizar(escenas[i].locucion, mp3, simulado);
      const audio = await duracionDe(mp3);
      const wav = join(tmp, `voz-${i}.wav`);
      await run("ffmpeg", ["-y", "-i", mp3, "-af", `apad=pad_dur=${PAUSA}`, "-ar", "44100", "-ac", "1", wav]);
      info.push({ audio, dur: audio + PAUSA, wav });
    }
    const total = info.reduce((a, x) => a + x.dur, 0);
    writeFileSync(join(tmp, "lista.txt"), info.map((x) => `file '${x.wav.split(sep).join("/")}'`).join("\n"));
    const voz = join(tmp, "voz.wav");
    await run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", join(tmp, "lista.txt"), "-c", "copy", voz]);

    // 2. Frames: se hace captura solo cuando algo cambia (animación o subtítulo); el resto se copia.
    const framesDir = join(tmp, "frames");
    mkdirSync(framesDir);
    const nav = await lanzarNavegador();
    let n = 0;
    let offset = 0;
    try {
      const ctx = await nav.newContext({ viewport: { width: R.ancho, height: R.alto }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      for (let i = 0; i < escenas.length; i++) {
        const cues = cuesDe(escenas[i].locucion, info[i].audio);
        await page.setContent(htmlEscena(escenas[i], pieza, { duracion: info[i].dur, offset, total, cues }), { waitUntil: "load" });
        await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 6000))]));
        const frames = Math.ceil(info[i].dur * R.fps);
        let clave = null;
        let ultimo = null;
        for (let f = 0; f < frames; f++) {
          const k = await page.evaluate((t) => window.setT(t), f / R.fps);
          const archivo = join(framesDir, `${String(n++).padStart(5, "0")}.jpg`);
          if (k !== clave) {
            await page.screenshot({ path: archivo, type: "jpeg", quality: 92 });
            clave = k;
            ultimo = archivo;
          } else {
            copyFileSync(ultimo, archivo);
          }
        }
        offset += info[i].dur;
      }
      // Portada (también sirve de cover_url).
      await page.setContent(htmlPortadaReel(pieza), { waitUntil: "load" });
      await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 6000))]));
      await page.screenshot({ path: join(dir, "portada.png") });
    } finally {
      await nav.close();
    }

    // 3. Codificación: H.264 + AAC, yuv420p, faststart (válido para Reels). Música solo si Diego ha dejado pistas en musica/.
    const musica = elegirMusica();
    const salida = join(dir, "video.mp4");
    const args = ["-y", "-framerate", String(R.fps), "-i", join(framesDir, "%05d.jpg"), "-i", voz];
    if (musica) {
      args.push("-stream_loop", "-1", "-i", musica, "-filter_complex", "[2:a]volume=0.10[m];[1:a][m]amix=inputs=2:duration=first:dropout_transition=0[a]", "-map", "0:v", "-map", "[a]");
    } else {
      args.push("-map", "0:v", "-map", "1:a");
    }
    args.push("-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-profile:v", "high", "-crf", "20", "-r", String(R.fps), "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-shortest", "-movflags", "+faststart", salida);
    await run("ffmpeg", args, { maxBuffer: 1 << 26 });
    return { duracion: Number(total.toFixed(1)), motor_voz: motor, voz: nombreVoz(), musica: musica ? basename(musica) : null, frames: n };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
