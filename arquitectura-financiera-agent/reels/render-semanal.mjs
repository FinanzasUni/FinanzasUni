// Uso: npm run semanal -- <semanal.json> [salida.mp4] [--voz=ia|sin] [--proveedor=edge|elevenlabs] [--voz-nombre=es-ES-AlvaroNeural]
//                         [--rate=+6%] [--pitch=+0Hz] [--still=<seg>[,<seg>...]] [--solo-validar]
// JSON -> validación -> voz IA (voz_semanal.py: un MP3 por frase + tiempos por palabra) -> Remotion (H.264 1080x1920 30 fps)
//      -> FFmpeg (mezcla de la voz en su sitio, loudnorm -14 LUFS, AAC, faststart).
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, renderStill } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from "fs";
import { resolve, dirname, basename, join } from "path";
import { fileURLToPath } from "url";
import { tmpdir } from "os";
import { validar, listarSegmentos, calcular, FPS, MAX_TOTAL } from "./src/semanal-lib.js";

const AQUI = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const pos = args.filter((a) => !a.startsWith("--"));
if (!pos[0]) { console.error("Uso: npm run semanal -- <semanal.json> [salida.mp4] [--voz=ia|sin] [--still=<seg,...>] [--solo-validar]"); process.exit(1); }

const t0 = Date.now();
const jsonPath = resolve(pos[0]);
const sem = JSON.parse(readFileSync(jsonPath, "utf8"));
const { err, aviso, palabras } = validar(sem);
if (err.length) { console.error("JSON no válido:\n - " + err.join("\n - ")); process.exit(1); }
aviso.forEach((a) => console.warn("AVISO:", a));
if (sem.ejemplo) console.warn("AVISO: marcado como EJEMPLO (lleva la marca en pantalla). No publicar.");
console.log(`JSON válido · episodio ${sem.episodio} · ${palabras} palabras de guion hablado`);
if (flags["solo-validar"]) process.exit(0);

// ---------- Voz ----------
const conVoz = (flags.voz ?? "ia") !== "sin";
const USER = process.env.USERPROFILE || "";
const PY = join(USER, ".claude", "video-env", "Scripts", "python.exe");
const slug = basename(jsonPath).replace(/\.json$/i, "");
const cache = join(tmpdir(), "af-semanal-voz", slug); // se reutiliza: el mismo texto y voz no se vuelve a generar
let manifest = null;
if (conVoz && flags.manifest) {
  // Voz grabada por Diego, ya repartida por frases (scripts/voz_segmentos.py): no se genera voz IA.
  manifest = JSON.parse(readFileSync(resolve(flags.manifest), "utf8"));
  console.log("Voz: grabación de Diego,", manifest.length, "frases");
} else if (conVoz) {
  mkdirSync(cache, { recursive: true });
  const segf = join(cache, "segmentos.json");
  writeFileSync(segf, JSON.stringify(listarSegmentos(sem), null, 1));
  const a = [join(AQUI, "scripts", "voz_semanal.py"), segf, cache, "--proveedor", flags.proveedor || "edge"];
  if (flags["voz-nombre"]) a.push("--voz", flags["voz-nombre"]);
  if (flags.rate) a.push("--rate", flags.rate);
  if (flags.pitch) a.push("--pitch", flags.pitch);
  execFileSync(PY, a, { stdio: "inherit" });
  manifest = JSON.parse(readFileSync(join(cache, "manifest.json"), "utf8"));
}

const tl = calcular(sem, manifest, { voz: conVoz });
console.log("Escenas:", tl.escenas.map((s) => `${s.clave} ${s.seg.toFixed(1)}s`).join(" · "), `| total ${tl.totalSeg.toFixed(1)} s`);
if (tl.totalSeg > MAX_TOTAL + 0.01) { console.error(`ERROR: ${tl.totalSeg.toFixed(1)} s > ${MAX_TOTAL} s. Acorta el guion hablado o sube --rate.`); process.exit(1); }

const salida = resolve(pos[1] || join(AQUI, "output", slug + ".mp4"));
mkdirSync(dirname(salida), { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "af-semanal-"));
const bruto = join(tmp, "video.mp4");

const serveUrl = await bundle({ entryPoint: join(AQUI, "src", "index.jsx"), publicDir: join(AQUI, "public") });
const inputProps = { semanal: sem, manifest, voz: conVoz };
const comp = await selectComposition({ serveUrl, id: "Semanal", inputProps });

if (flags.still) {
  for (const s of String(flags.still).split(",")) {
    const frame = Math.min(comp.durationInFrames - 1, Math.round(Number(s) * FPS));
    const png = salida.replace(/\.mp4$/i, `-s${s}.png`);
    await renderStill({ composition: comp, serveUrl, output: png, frame, inputProps, licenseKey: "free-license" });
    console.log("Still:", png);
  }
  process.exit(0);
}

let ultimo = -1;
await renderMedia({
  composition: comp, serveUrl, codec: "h264", outputLocation: bruto, inputProps,
  pixelFormat: "yuv420p", colorSpace: "bt709", crf: 18, x264Preset: "medium", licenseKey: "free-license",
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p > ultimo) { ultimo = p; process.stdout.write(` ${p * 10}%`); } },
});
console.log();
const tRender = (Date.now() - t0) / 1000;

// ---------- Audio: cada frase en su instante, normalizado a -14 LUFS ----------
const dur = tl.totalSeg.toFixed(3);
const ff = ["-y", "-v", "error", "-hwaccel", "auto", "-i", bruto];
const piezas = [];
if (conVoz) {
  for (const s of tl.escenas) for (const g of s.segs) piezas.push({ archivo: g.archivo, ms: Math.round(((s.desde + g.inicio) / FPS) * 1000) });
  piezas.forEach((p) => ff.push("-i", p.archivo));
  const partes = piezas.map((p, i) => `[${i + 1}:a]aresample=48000,aformat=channel_layouts=mono,adelay=${p.ms}|${p.ms}[a${i}]`);
  const ins = piezas.map((_, i) => `[a${i}]`).join("");
  partes.push(`${ins}amix=inputs=${piezas.length}:normalize=0:duration=longest,loudnorm=I=-13:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[a]`);
  ff.push("-filter_complex", partes.join(";"));
} else {
  ff.push("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-filter_complex", "[1:a]anull[a]");
}
ff.push("-map", "0:v:0", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-t", dur, "-movflags", "+faststart", salida);
execFileSync("ffmpeg", ff, { stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });
console.log(`Reel: ${salida}\nTiempo total (voz + render + mezcla): ${((Date.now() - t0) / 1000).toFixed(0)} s (hasta el fin del render: ${tRender.toFixed(0)} s)`);
