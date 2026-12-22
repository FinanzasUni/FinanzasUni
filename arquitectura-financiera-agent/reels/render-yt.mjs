// Voz de Diego (un solo comando): node render-yt.mjs --diego=<carpeta con voz-diego*.wav|m4a> --out=<carpeta>  (Whisper + alineado + sin etiqueta IA); opciones: --cortar=ini:fin[,ini:fin] (s del original) --whisper-json=<json>
// Uso: node render-yt.mjs --voz=<carpeta con manifest.json> --out=<carpeta de salida> [--modos=wide,A,B,C] [--etiqueta-ia=si|no] [--sufijo=]
//        [--still=seg,seg,...] [--miniatura] [--pausa=0.55] [--pausa-short=0.6]
// manifest.json lo escribe scripts/yt_manifest.py (--guia: voz IA local; --diego: grabación de Diego alineada con Whisper). Cambiar de voz = cambiar --voz.
// Salidas: video-16x9<sufijo>.mp4, short-A/B/C<sufijo>.mp4, voz<sufijo>.wav, subtitulos<sufijo>.srt (audio a -14 LUFS integrado).
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, renderStill } from "@remotion/renderer";
import { execFileSync, spawnSync } from "child_process";
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync, readdirSync } from "fs";
import { resolve, dirname, join } from "path";
import { fileURLToPath } from "url";
import { tmpdir } from "os";
import { construir, aSrt, MODOS } from "./src/yt-lib.js";

const AQUI = dirname(fileURLToPath(import.meta.url));
const flags = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
const VIDEO = flags.video && flags.video !== true ? flags.video : "nomina";
if (flags.diego) {
  // Voz real de Diego: todos los voz-diego*.(wav|m4a|mp3) de la carpeta, en orden alfabético, se alinean con Whisper small (es) y se cortan por frases.
  const dir = resolve(flags.diego);
  const archivos = readdirSync(dir).filter((f) => /^voz-diego.*\.(wav|m4a|mp3)$/i.test(f) && !/completa/i.test(f)).sort().map((f) => join(dir, f));
  if (!archivos.length) { console.error("No hay voz-diego*.wav en " + dir); process.exit(1); }
  const tmpV = join(tmpdir(), "af-yt-diego" + (VIDEO === "nomina" ? "" : "-" + VIDEO)); mkdirSync(tmpV, { recursive: true });
  const PY = join(process.env.USERPROFILE || "", ".claude", "video-env", "Scripts", "python.exe");
  execFileSync(PY, ["-I", join(AQUI, "scripts", "yt_manifest.py"), "--frases", `yt-${VIDEO}-frases.json`, "--diego", ...archivos, "--salida", tmpV, ...(flags.cortar ? String(flags.cortar).split(",").flatMap((c) => ["--cortar", c]) : []), ...(flags["reusar-whisper"] ? ["--reusar-whisper"] : []), ...(flags["whisper-json"] ? ["--whisper-json", resolve(flags["whisper-json"])] : [])], { stdio: "inherit", env: { ...process.env, PYTHONUTF8: "1" } });
  flags.voz = tmpV;
  if (!flags["etiqueta-ia"]) flags["etiqueta-ia"] = "no";
}
if (!flags.voz || !flags.out) { console.error("Uso: node render-yt.mjs --voz=<carpeta> --out=<carpeta> [--modos=wide,A,B,C]"); process.exit(1); }
const modos = (flags.modos || "wide,A,B,C").split(",");
const etiquetaIA = flags["etiqueta-ia"] !== "no";
const sufijo = flags.sufijo && flags.sufijo !== true ? flags.sufijo : "";
const out = resolve(flags.out); mkdirSync(out, { recursive: true });
const manifest = JSON.parse(readFileSync(join(resolve(flags.voz), "manifest.json"), "utf8"));
const opc = (m) => (m === "wide" ? (flags.pausa ? { pausa: +flags.pausa } : {}) : flags["pausa-short"] ? { pausa: +flags["pausa-short"] } : {});
const NOMBRE = { wide: "video-16x9", A: "short-A", B: "short-B", C: "short-C" };

const ff = (args) => { const r = spawnSync("ffmpeg", ["-y", "-hide_banner", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }); if (r.status !== 0) throw new Error("ffmpeg: " + r.stderr.slice(-800)); return r.stderr; };

function audio(tl, destino, tmp) {
  // 1) mezcla de frases con retardo; 2) loudnorm en dos pasadas a -14 LUFS, TP -1.5 dBTP
  const n = tl.audio.length; const bruto = join(tmp, "bruto.wav");
  const lineas = tl.audio.map((a, k) => `[${k}:a]aresample=48000,aformat=channel_layouts=mono,adelay=${Math.round(a.t0 * 1000)}:all=1[a${k}]`);
  lineas.push(tl.audio.map((_, k) => `[a${k}]`).join("") + `amix=inputs=${n}:normalize=0:dropout_transition=0,apad=whole_dur=${tl.total.toFixed(3)},atrim=0:${tl.total.toFixed(3)},acompressor=threshold=0.06:ratio=3:attack=8:release=140:makeup=2[m]`);
  const script = join(tmp, "mezcla.txt"); writeFileSync(script, lineas.join(";\n"));
  ff([...tl.audio.flatMap((a) => ["-i", manifest[a.id].wav]), "-/filter_complex", script, "-map", "[m]", "-c:a", "pcm_s16le", bruto]);
  // ganancia hasta -14 LUFS integrados + limitador a -1,7 dBFS (la voz tiene picos altos: loudnorm lineal se queda corto); se corrige una vez con la medición
  const medir = (f) => { const l = ff(["-i", f, "-af", "loudnorm=I=-14:TP=-1.5:print_format=json", "-f", "null", "-"]); return JSON.parse(l.slice(l.lastIndexOf("{"), l.lastIndexOf("}") + 1)); };
  let g = -14 - +medir(bruto).input_i;
  for (let k = 0; k < 5; k++) {
    ff(["-i", bruto, "-af", `volume=${g.toFixed(2)}dB,alimiter=limit=0.74:attack=3:release=50:level=disabled,aresample=48000`, "-ac", "1", "-c:a", "pcm_s16le", destino]);
    const e = -14 - +medir(destino).input_i; if (Math.abs(e) < 0.2) break; g += e;
  }
}
const lufs = (f) => { const l = ff(["-i", f, "-af", "loudnorm=I=-14:TP=-1.5:print_format=json", "-f", "null", "-"]); const j = JSON.parse(l.slice(l.lastIndexOf("{"), l.lastIndexOf("}") + 1)); return { I: +j.input_i, TP: +j.input_tp, LRA: +j.input_lra }; };

const publicDir = join(AQUI, "public");
const serveUrl = await bundle({ entryPoint: join(AQUI, "src", "index.jsx"), publicDir });
const informe = {};

if (flags.miniatura) {
  const comp = await selectComposition({ serveUrl, id: VIDEO === "fondo" ? "YtMiniatura3" : "YtMiniatura", inputProps: {} });
  await renderStill({ composition: comp, serveUrl, output: join(out, "miniatura.png"), frame: 0, licenseKey: "free-license" });
  console.log("miniatura.png");
}
for (const m of modos) {
  const tl = construir(m, manifest, { ...opc(m), video: VIDEO });
  const idc = tl.layout === "wide" ? "YtWide" : "YtTall";
  const inputProps = { tl, etiquetaIA };
  const comp = await selectComposition({ serveUrl, id: idc, inputProps });
  console.log(`[${m}] duración ${tl.total.toFixed(1)} s · ${tl.audio.length} frases`);
  if (flags.still) {
    mkdirSync(join(out, "_stills"), { recursive: true });
    for (const s of String(flags.still).split(",")) {
      if (+s >= tl.total) continue;
      await renderStill({ composition: comp, serveUrl, output: join(out, "_stills", `${m}-${s}.png`), frame: Math.round(+s * 30), inputProps, licenseKey: "free-license" });
    }
    continue;
  }
  const tmp = mkdtempSync(join(tmpdir(), "af-yt-"));
  const vozOut = join(tmp, "voz.wav");
  audio(tl, vozOut, tmp);
  if (flags["solo-audio"]) { console.log(m, "solo audio", JSON.stringify(lufs(vozOut))); rmSync(tmp, { recursive: true, force: true }); continue; }
  const mudo = join(tmp, "mudo.mp4");
  let ult = -1;
  await renderMedia({ composition: comp, serveUrl, codec: "h264", outputLocation: mudo, inputProps, pixelFormat: "yuv420p", colorSpace: "bt709", crf: 18, x264Preset: "medium", licenseKey: "free-license",
    onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p > ult) { ult = p; process.stdout.write(` ${p * 10}%`); } } });
  console.log();
  const final = join(out, NOMBRE[m] + sufijo + ".mp4");
  ff(["-i", mudo, "-i", vozOut, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", "-shortest", final]);
  if (m === "wide") {
    ff(["-i", vozOut, "-c:a", "pcm_s16le", join(out, `voz${sufijo}.wav`)]);
    writeFileSync(join(out, `subtitulos${sufijo}.srt`), aSrt(tl));
  }
  writeFileSync(join(out, `_tl-${m}.json`), JSON.stringify({ total: tl.total, escenas: tl.escenas.map((e) => ({ tipo: e.tipo, t0: e.t0, t1: e.t1 })) }, null, 1));
  informe[m] = { archivo: final, dur: tl.total, ...lufs(final) };
  rmSync(tmp, { recursive: true, force: true });
  console.log(m, JSON.stringify(informe[m]));
}
writeFileSync(join(out, `_informe${sufijo}.json`), JSON.stringify(informe, null, 1));
