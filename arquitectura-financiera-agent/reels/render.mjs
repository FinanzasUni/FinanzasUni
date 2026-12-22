// Uso: npm run reel -- <reel.json> [salida.mp4] [--still=<seg>] [--sin-musica]
// JSON -> validación -> Remotion (H.264 1080x1920 30 fps) -> FFmpeg (AAC silencioso o música, faststart).
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, renderStill } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { readFileSync, mkdirSync, existsSync, readdirSync, rmSync, mkdtempSync } from "fs";
import { resolve, dirname, basename, join } from "path";
import { fileURLToPath } from "url";
import { tmpdir } from "os";
import { validar } from "./src/validar.js";
import { calcularTimeline, FPS } from "./src/timeline.js";

const AQUI = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith("--"));
const pos = args.filter((a) => !a.startsWith("--"));
if (!pos[0]) { console.error("Uso: npm run reel -- <reel.json> [salida.mp4] [--still=<seg>] [--sin-musica]"); process.exit(1); }

const jsonPath = resolve(pos[0]);
const reel = JSON.parse(readFileSync(jsonPath, "utf8"));
const errores = validar(reel);
if (errores.length) { console.error("JSON no válido:\n - " + errores.join("\n - ")); process.exit(1); }
const tl = calcularTimeline(reel);
if (tl.aviso) console.warn("AVISO:", tl.aviso);
if (reel.ejemplo) console.warn("AVISO: reel marcado como EJEMPLO (lleva la marca en pantalla). No publicar.");
console.log("Escenas:", tl.escenas.map((s) => `${s.clave} ${s.seg.toFixed(1)}s`).join(" · "), `| total ${tl.totalSeg.toFixed(1)} s`);

const salida = resolve(pos[1] || join(AQUI, "output", basename(jsonPath).replace(/\.json$/i, ".mp4")));
mkdirSync(dirname(salida), { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "af-reel-"));
const bruto = join(tmp, "video.mp4");

const serveUrl = await bundle({ entryPoint: join(AQUI, "src", "index.jsx"), publicDir: join(AQUI, "public") });
const inputProps = { reel };
const comp = await selectComposition({ serveUrl, id: "Reel", inputProps });

const still = flags.find((f) => f.startsWith("--still="));
if (still) {
  const frame = Math.round(Number(still.split("=")[1]) * FPS);
  const png = salida.replace(/\.mp4$/i, `-f${frame}.png`);
  await renderStill({ composition: comp, serveUrl, output: png, frame, inputProps, licenseKey: "free-license" });
  console.log("Still:", png); process.exit(0);
}

let ultimo = -1;
await renderMedia({
  composition: comp, serveUrl, codec: "h264", outputLocation: bruto, inputProps,
  pixelFormat: "yuv420p", colorSpace: "bt709", crf: 18, x264Preset: "medium", licenseKey: "free-license",
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p > ultimo) { ultimo = p; process.stdout.write(` ${p * 10}%`); } },
});
console.log();

// Audio: música libre de ../musica (si hay y no --sin-musica) al 10 %; si no, pista AAC silenciosa.
const musDir = join(AQUI, "..", "musica");
const pistas = existsSync(musDir) && !flags.includes("--sin-musica") ? readdirSync(musDir).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f)) : [];
const dur = tl.totalSeg.toFixed(3);
const ff = ["-y", "-v", "error", "-hwaccel", "auto", "-i", bruto];
// Voz grabada por Diego (scripts/voz_propia.py): pista principal; la música, si hay, por debajo al 6 %.
const vozArchivo = reel.voz?.archivo ? resolve(dirname(jsonPath), reel.voz.archivo) : null;
if (vozArchivo && !existsSync(vozArchivo)) { console.error("No encuentro la voz:", vozArchivo); process.exit(1); }
if (vozArchivo) {
  ff.push("-i", vozArchivo);
  if (pistas.length) {
    const pista = join(musDir, pistas[Math.floor(Math.random() * pistas.length)]);
    ff.push("-stream_loop", "-1", "-i", pista, "-filter_complex", `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad[v];[2:a]volume=0.06,afade=t=in:d=1,afade=t=out:st=${(tl.totalSeg - 1.5).toFixed(2)}:d=1.5,aformat=sample_rates=48000:channel_layouts=stereo[m];[v][m]amix=inputs=2:duration=first:normalize=0[a]`);
    console.log("Voz:", basename(vozArchivo), "+ música", basename(pista), "al 6 %");
  } else {
    ff.push("-filter_complex", "[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad[a]");
    console.log("Voz:", basename(vozArchivo));
  }
} else if (pistas.length) {
  const pista = join(musDir, pistas[Math.floor(Math.random() * pistas.length)]);
  ff.push("-stream_loop", "-1", "-i", pista, "-filter_complex", `[1:a]volume=0.10,afade=t=in:d=1,afade=t=out:st=${(tl.totalSeg - 1.5).toFixed(2)}:d=1.5,aformat=sample_rates=48000:channel_layouts=stereo[a]`);
  console.log("Música:", basename(pista), "al 10 %");
} else {
  ff.push("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-filter_complex", "[1:a]anull[a]");
}
ff.push("-map", "0:v:0", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", "-t", dur, "-movflags", "+faststart", salida);
execFileSync("ffmpeg", ff, { stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });
console.log("Reel:", salida);
