// Uso: npm run semanal2 -- <episodio-v2.json> [salida.mp4] [--proveedor=local|edge|elevenlabs] [--voz-nombre=..] [--rate=+10%] [--pitch=+0Hz]
//        [--clips=pixabay|pexels|no] [--sin-musica] [--voz=sin] [--still=<seg>[,<seg>...]] [--solo-validar]
// JSON v2 -> validación -> clips (scripts/clips.mjs; sin clave = fondos generados) -> voz por plano (voz_semanal.py)
//   -> Remotion SemanalV2 (H.264 1080x1920 30 fps) -> sonidos FFmpeg + lecho -> mezcla (voz -14 LUFS, lecho ~-20 dB) -> AAC.
// Escribe junto al JSON: assets.json y creditos.txt.
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, renderStill } from "@remotion/renderer";
import { execFileSync } from "child_process";
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, copyFileSync, existsSync } from "fs";
import { resolve, dirname, basename, join } from "path";
import { fileURLToPath } from "url";
import { tmpdir } from "os";
import { validarV2, listarSegmentosV2, calcularV2, FPS, MAX_TOTAL } from "./src/v2-lib.js";
import { resolverClips, escribirAssets } from "./scripts/clips.mjs";
import { generarSonidos } from "./scripts/sonidos_v2.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
// Voz elegida por Diego (12/12/2026): Chatterbox local, expresividad media. Se cambia con --proveedor=edge (u otro) y --voz-nombre.
const VOZ_DEFECTO = { proveedor: "local", voz: "chatterbox:exag=0.5,cfg=0.5,seed=1,ref=C:/Users/Usuario/.venvs/tts-local/ref/kokoro-em_alex.wav" };
const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const pos = args.filter((a) => !a.startsWith("--"));
if (!pos[0]) { console.error("Uso: npm run semanal2 -- <episodio-v2.json> [salida.mp4] [--clips=pixabay|pexels|no] [--still=seg,...] [--solo-validar]"); process.exit(1); }

const t0 = Date.now();
const jsonPath = resolve(pos[0]);
const plan = JSON.parse(readFileSync(jsonPath, "utf8"));
const { err, aviso, verificar, palabras } = validarV2(plan);
if (err.length) { console.error("JSON no válido:\n - " + err.join("\n - ")); process.exit(1); }
aviso.forEach((a) => console.warn("AVISO:", a));
verificar.forEach((a) => console.warn("PENDIENTE VERIFICADOR:", a));
if (plan.ejemplo) console.warn("AVISO: marcado como EJEMPLO (marca en pantalla). No publicar.");
console.log(`JSON v2 válido · ${plan.formato === "reel" ? "reel «" + plan.serie + "»" : "episodio " + plan.episodio} · ${plan.planos.length} planos · ${palabras} palabras de guion hablado`);
if (flags["solo-validar"]) process.exit(0);

const slug = basename(jsonPath).replace(/\.json$/i, "");
const dirSalida = dirname(jsonPath);

// ---------- Clips ----------
const publicDir = join(AQUI, "public");
const prov = flags.clips === "no" ? null : (flags.clips && flags.clips !== true ? flags.clips : "pixabay");
const assets = prov ? await resolverClips(plan, { proveedor: prov }) : { proveedor: "ninguno", con_clave: false, planos: {} };
if (!prov) plan.planos.forEach((p, i) => { if (p.clip && !p.clip.igual) assets.planos[p.id] = { tipo: "generado", fondo: p.clip.fondo || ["gradiente", "particulas", "cuadricula", "velas"][i % 4], decorativo: true, motivo: "--clips=no" }; });
const infoA = escribirAssets(assets, join(dirSalida, "assets.json"));
console.log(`Clips: ${assets.con_clave ? infoA.clips + " de " + assets.proveedor : "fondos generados (sin clave o --clips=no)"}${infoA.revisar.length ? " · REVISAR A MANO: " + infoA.revisar.join(", ") : ""}`);
if (infoA.clips) {
  rmSync(join(publicDir, "clips-v2"), { recursive: true, force: true });
  mkdirSync(join(publicDir, "clips-v2"), { recursive: true });
  for (const a of Object.values(assets.planos)) if (a.tipo === "clip") { const n = `clips-v2/${a.id}.mp4`; copyFileSync(a.archivo, join(publicDir, n)); a.public = n; }
  const extra = ` · Vídeos: ${assets.proveedor}`;
  const c = plan.planos.find((p) => p.tipo === "cierre");
  if (c && !c.aviso.includes("Vídeos:")) c.aviso += extra;
}

// ---------- Voz ----------
const conVoz = flags.voz !== "sin";
const PY = join(process.env.USERPROFILE || "", ".claude", "video-env", "Scripts", "python.exe");
const cache = join(tmpdir(), "af-semanal-voz", slug);
let manifest = null;
if (conVoz && flags.manifest) {
  // Voz grabada por Diego (2026-12-20): manifiesto de voz_segmentos.py con clave = id de plano
  manifest = JSON.parse(readFileSync(resolve(flags.manifest), "utf8"));
  console.log(`Voz: manifiesto ${flags.manifest} (${manifest.length} tramos)`);
} else if (conVoz) {
  mkdirSync(cache, { recursive: true });
  const segf = join(cache, "segmentos.json");
  writeFileSync(segf, JSON.stringify(listarSegmentosV2(plan), null, 1));
  const proveedor = flags.proveedor || VOZ_DEFECTO.proveedor;
  const a = [join(AQUI, "scripts", "voz_semanal.py"), segf, cache, "--proveedor", proveedor];
  const vozNombre = flags["voz-nombre"] || (proveedor === VOZ_DEFECTO.proveedor ? VOZ_DEFECTO.voz : null);
  if (vozNombre) a.push("--voz", vozNombre);
  if (flags.rate) a.push("--rate", flags.rate);
  if (flags.pitch) a.push("--pitch", flags.pitch);
  execFileSync(PY, a, { stdio: "inherit" });
  manifest = JSON.parse(readFileSync(join(cache, "manifest.json"), "utf8"));
}

const tl = calcularV2(plan, manifest);
const medio = tl.totalSeg / tl.planos.length;
console.log(`Planos: ${tl.planos.length} · total ${tl.totalSeg.toFixed(1)} s · media ${medio.toFixed(2)} s/plano · mín ${Math.min(...tl.planos.map((p) => p.seg)).toFixed(1)} · máx ${Math.max(...tl.planos.map((p) => p.seg)).toFixed(1)}`);
if (tl.totalSeg > MAX_TOTAL + 0.01) { console.error(`ERROR: ${tl.totalSeg.toFixed(1)} s > ${MAX_TOTAL} s. Acorta el guion o sube --rate.`); process.exit(1); }

const salida = resolve(pos[1] || join(AQUI, "output", slug + ".mp4"));
mkdirSync(dirname(salida), { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "af-semanal2-"));
const bruto = join(tmp, "video.mp4");

const serveUrl = await bundle({ entryPoint: join(AQUI, "src", "index.jsx"), publicDir });
const inputProps = { plan, manifest, assets };
const comp = await selectComposition({ serveUrl, id: "SemanalV2", inputProps });

if (flags.still) {
  for (const s of String(flags.still).split(",")) {
    const frame = Math.min(comp.durationInFrames - 1, Math.round(Number(s) * FPS));
    const png = salida.replace(/\.mp4$/i, `-s${s}.png`);
    await renderStill({ composition: comp, serveUrl, output: png, frame, inputProps, licenseKey: "free-license" });
    console.log("Still:", png);
  }
  rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
}

let ultimo = -1;
await renderMedia({
  composition: comp, serveUrl, codec: "h264", outputLocation: bruto, inputProps, pixelFormat: "yuv420p", colorSpace: "bt709", crf: 18, x264Preset: "medium", licenseKey: "free-license",
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p > ultimo) { ultimo = p; process.stdout.write(` ${p * 10}%`); } },
});
console.log();
const tRender = (Date.now() - t0) / 1000;

// ---------- Audio ----------
const dirSon = join(tmpdir(), "af-semanal2-sonidos");
generarSonidos(dirSon, Math.ceil(tl.totalSeg) + 2);
const GAN = { whoosh: 1.7, tic: 0.5, pop: 0.55, ding: 0.5, golpe: 0.6, riser: 0.55, sting: 0.55 }; // ganancia base de cada efecto
const dur = tl.totalSeg.toFixed(3);
const ff = ["-y", "-v", "error", "-hwaccel", "auto", "-i", bruto];
let n = 1;
const g = [];
const vozIns = [];
if (conVoz) for (const p of tl.planos) if (p.vozAudio) { ff.push("-i", p.vozAudio.archivo); g.push(`[${n}:a]aresample=48000,aformat=channel_layouts=mono,adelay=${p.vozAudio.ms}|${p.vozAudio.ms}[v${n}]`); vozIns.push(`[v${n}]`); n++; }
const sfxIns = [];
for (const p of tl.planos) for (const s of p.sfxAbs) { ff.push("-i", join(dirSon, s.s + ".wav")); g.push(`[${n}:a]aresample=48000,volume=${(GAN[s.s] * s.v).toFixed(3)},adelay=${s.ms}|${s.ms}[s${n}]`); sfxIns.push(`[s${n}]`); n++; }
const mezcla = [];
if (vozIns.length) { g.push(`${vozIns.join("")}amix=inputs=${vozIns.length}:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=7[voz]`); mezcla.push("[voz]"); }
if (sfxIns.length) { g.push(`${sfxIns.join("")}amix=inputs=${sfxIns.length}:normalize=0:duration=longest[sfx]`); mezcla.push("[sfx]"); }
if (!flags["sin-musica"]) { ff.push("-i", join(dirSon, "lecho.wav")); g.push(`[${n}:a]aresample=48000,loudnorm=I=-34:TP=-6:LRA=7[bed]`); mezcla.push("[bed]"); n++; } // lecho ~20 dB bajo la voz
g.push(`${mezcla.join("")}amix=inputs=${mezcla.length}:normalize=0:duration=longest,aformat=channel_layouts=stereo,alimiter=limit=0.89:level=disabled,apad[a]`);
const scr = join(tmp, "grafo.txt");
writeFileSync(scr, g.join(";\n"));
ff.push("-/filter_complex", scr, "-map", "0:v:0", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-t", dur, "-movflags", "+faststart", salida);
execFileSync("ffmpeg", ff, { stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });

// Comprobación: duración, códecs y sonoridad
try {
  const pr = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,width,height,r_frame_rate,duration", "-of", "json", salida], { encoding: "utf8" }));
  console.log("ffprobe:", pr.streams.map((s) => `${s.codec_name} ${s.width ? s.width + "x" + s.height + " " + s.r_frame_rate : ""} ${Number(s.duration).toFixed(2)} s`).join(" | "));
  const lo = execFileSync("ffmpeg", ["-hide_banner", "-nostats", "-i", salida, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
} catch (e) {
  const t = String(e.stderr || e.stdout || "");
  const m = t.match(/I:\s+(-?[\d.]+) LUFS[\s\S]*?Peak:\s+(-?[\d.]+) dBFS/);
  if (m) console.log(`Sonoridad: ${m[1]} LUFS integrados, pico ${m[2]} dBFS`);
}
console.log(`Reel: ${salida}\nTiempo total: ${((Date.now() - t0) / 1000).toFixed(0)} s (hasta el fin del render: ${tRender.toFixed(0)} s)`);
