// npm run voz -- <id> <grabacion> [--modelo small]
// Monta un reel de texto con la voz grabada por Diego: necesita cola/<id>/guion-voz.json (5 bloques, uno por escena).
// grabación → reels/scripts/voz_propia.py (limpieza, silencios, Whisper, -14 LUFS, tiempos por escena) → pieza.voz → render.
// El vídeo anterior se guarda como video-sinvoz.mp4. No cambia el estado: en modo aprobación Diego lo revisa y aprueba.
import { existsSync, copyFileSync, readFileSync, writeFileSync } from "fs";
import { join, resolve } from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import { PYTHON_VOZ, REELS_DIR } from "./config.js";
import { dirDe, idValido, leerMeta, guardarMeta, registro } from "./cola.js";
import { renderizarReelTexto } from "./reel-texto.js";

const run = promisify(execFile);
const args = process.argv.slice(2);
const [id, grabacion] = args.filter((a) => !a.startsWith("--"));
const modelo = (args.find((a) => a.startsWith("--modelo=")) || "--modelo=medium").split("=")[1];

function salir(msg) { console.error(msg); process.exit(1); }
if (!id || !grabacion) salir("Uso: npm run voz -- <id> <grabacion> [--modelo=medium|small] [--quitar=a-b]");
if (!idValido(id)) salir(`Id no válido: ${id}`);
const dir = dirDe(id);
const guion = join(dir, "guion-voz.json");
const audio = resolve(grabacion);
if (!existsSync(guion)) salir(`Falta ${guion} (5 bloques: gancho, base, significa, puedes, cierre)`);
if (!existsSync(audio)) salir(`No encuentro la grabación: ${audio}`);
const meta = leerMeta(id);
if (!(meta.tipo === "reel" && meta.formato === "texto")) salir("Solo para reels de texto (formato: texto)");
if (["publicada", "rechazada", "descartada"].includes(meta.estado)) salir(`La pieza está ${meta.estado}`);

console.log("1/3 Voz: limpieza, silencios, Whisper y tiempos…");
// --quitar=a-b (repetible): tramos del voz.wav anterior que sobran (muletillas, palabras de más).
const quitar = args.filter((a) => a.startsWith("--quitar=")).flatMap((a) => ["--quitar", a.split("=")[1]]);
const { stderr } = await run(PYTHON_VOZ, [join(REELS_DIR, "scripts", "voz_propia.py"), audio, guion, join(dir, "voz"), "--modelo", modelo, ...quitar],
  { timeout: 20 * 60 * 1000, maxBuffer: 1 << 26 });
const aviso = stderr.split("\n").filter((l) => l.startsWith("AVISO")).join(" ");
if (aviso) console.warn(aviso);
const voz = JSON.parse(readFileSync(join(dir, "voz", "voz.json"), "utf8"));
console.log(`   ${voz.duracion} s · escenas ${voz.escenas.join(" / ")} s · guion reconocido ${(voz.cobertura * 100).toFixed(0)} %`);

console.log("2/3 Render del vídeo con la voz…");
const piezaPath = join(dir, "pieza.json");
const pieza = JSON.parse(readFileSync(piezaPath, "utf8"));
pieza.voz = { archivo: "voz/voz.wav", escenas: voz.escenas, duracion: voz.duracion };
writeFileSync(piezaPath, JSON.stringify(pieza, null, 2));
if (existsSync(join(dir, "video.mp4")) && !existsSync(join(dir, "video-sinvoz.mp4"))) copyFileSync(join(dir, "video.mp4"), join(dir, "video-sinvoz.mp4"));
const reel = await renderizarReelTexto(dir, pieza, { simulado: meta.simulado });

console.log("3/3 Ficha…");
const ahora = new Date().toISOString();
const m = leerMeta(id);
m.reel = reel;
m.duracion = reel.duracion;
m.etiqueta_ia = false;
m.voz_propia = { grabacion: audio, cobertura: voz.cobertura, fecha: ahora };
m.historial = [...(m.historial || []), { estado: m.estado, fecha: ahora, nota: `voz de Diego montada (${reel.duracion} s, guion ${(voz.cobertura * 100).toFixed(0)} %)` }];
guardarMeta(id, m);
registro(`voz propia: ${id} montado con la grabación de Diego (${reel.duracion} s)`);
console.log(`Listo: ${join(dir, "video.mp4")} (anterior en video-sinvoz.mp4)`);
