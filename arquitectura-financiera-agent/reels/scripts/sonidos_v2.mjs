// Efectos y lecho sonoro del reel semanal v2, generados con FFmpeg (síntesis pura: sin muestras ni derechos de terceros).
// Uso: node scripts/sonidos_v2.mjs <carpeta_salida>   (también lo llama render-semanal-v2.mjs)
import { execFileSync } from "child_process";
import { mkdirSync, existsSync } from "fs";
import { join, dirname, resolve } from "path";
import { fileURLToPath } from "url";

const base = (args, out) => execFileSync("ffmpeg", ["-y", "-v", "error", ...args, "-ar", "48000", "-ac", "1", out], { stdio: "inherit" });
const ae = (expr, d) => ["-f", "lavfi", "-i", `aevalsrc='${expr}':d=${d}:s=48000`];

export function generarSonidos(dir, durLecho = 62) {
  mkdirSync(dir, { recursive: true });
  const f = (n) => join(dir, n + ".wav");
  const hecho = (n) => existsSync(f(n));
  // tic: clic seco de 2,4 kHz
  if (!hecho("tic")) base([...ae("sin(2*PI*2400*t)*exp(-t*95)*0.8", 0.08)], f("tic"));
  // pop: golpe corto con caída de tono
  if (!hecho("pop")) base([...ae("sin(2*PI*(380+900*exp(-t*40))*t)*exp(-t*30)*0.9", 0.14)], f("pop"));
  // ding: campana de 1.318 Hz con armónicos
  if (!hecho("ding")) base([...ae("(sin(2*PI*1318.5*t)+0.4*sin(2*PI*2637*t)+0.15*sin(2*PI*3951*t))*exp(-t*4.2)*0.55", 1.3)], f("ding"));
  // sting: dos notas (quinta) para la marca de la serie
  if (!hecho("sting")) base([...ae("(sin(2*PI*659.3*t)+0.8*sin(2*PI*987.8*t)+0.3*sin(2*PI*1318.5*t))*exp(-t*5)*min(1,t*80)*0.5", 0.7)], f("sting"));
  // golpe grave: bombo sintético con clic
  if (!hecho("golpe")) base([...ae("sin(2*PI*(46+90*exp(-t*16))*t)*exp(-t*5)*0.95+0.25*(random(0)*2-1)*exp(-t*45)", 0.9)], f("golpe"));
  // riser: ruido y tono que suben durante 1 s, con corte limpio
  if (!hecho("riser")) base([...ae("(0.5*sin(2*PI*(180*t+520*t*t))+0.45*(random(0)*2-1))*t*t*0.7*min(1,(1-t)*40)", 1.0)], f("riser"));
  // whoosh: ruido que pasa de graves a agudos con envolvente en campana
  if (!hecho("whoosh")) {
    base([
      "-f", "lavfi", "-i", "anoisesrc=d=0.5:c=pink:r=48000:a=0.9",
      "-filter_complex",
      "[0:a]asplit[a][b];[a]lowpass=f=900,afade=t=out:st=0.05:d=0.4[lo];[b]highpass=f=2800,afade=t=in:st=0:d=0.35[hi];[lo][hi]amix=inputs=2:normalize=0,afade=t=in:st=0:d=0.12,afade=t=out:st=0.3:d=0.2,volume=0.9",
    ], f("whoosh"));
  }
  // lecho: pasillo suave (acorde Am, sin ritmo), con latido lento. Es relleno propio, no música de terceros.
  if (!hecho("lecho")) {
    base([...ae("(sin(2*PI*110*t)+0.6*sin(2*PI*164.8*t)+0.5*sin(2*PI*220*t)+0.3*sin(2*PI*261.6*t)+0.2*sin(2*PI*329.6*t))*(0.75+0.25*sin(2*PI*0.18*t))*0.18", durLecho), "-af", `lowpass=f=1100,afade=t=in:st=0:d=1.5,afade=t=out:st=${durLecho - 3}:d=3`], f("lecho"));
  }
  return dir;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const d = process.argv[2];
  if (!d) { console.error("Uso: node scripts/sonidos_v2.mjs <carpeta_salida>"); process.exit(1); }
  generarSonidos(resolve(d));
  console.log("Sonidos en", resolve(d));
}
