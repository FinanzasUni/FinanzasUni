// Lógica pura compartida por Remotion (calculateMetadata/composición) y render.mjs (validación).
export const FPS = 30;
// Escena 2 = "base": «qué ha pasado» (tipo noticia) o «cómo funciona» (tipo explicador). El alias antiguo "ocurrido" sigue valiendo.
export const ORDEN = ["gancho", "base", "significa", "puedes", "cierre"];
export const MIN_TOTAL = 30; // s
export const MAX_TOTAL = 45; // s
const PALABRAS_POR_SEG = 3.2; // velocidad de lectura cómoda en móvil
const ENTRADA = 1.2; // s de animación de entrada antes de poder leer todo
const MIN_ESCENA = { gancho: 3.5, base: 6, significa: 4, puedes: 4, cierre: 4.5 };

// Idempotente. Acepta el esquema antiguo (escenas.ocurrido, sin "tipo") y devuelve una copia con escenas.base y tipo ("noticia" por defecto).
export function normalizar(reel) {
  if (!reel || typeof reel !== "object" || !reel.escenas) return reel;
  const escenas = { ...reel.escenas };
  if (!escenas.base && escenas.ocurrido) escenas.base = escenas.ocurrido;
  delete escenas.ocurrido;
  return { ...reel, tipo: reel.tipo === "explicador" ? "explicador" : "noticia", escenas };
}

export const limpiar = (t = "") => String(t).replace(/\*\*/g, "");
export const contarPalabras = (t = "") => limpiar(t).trim().split(/\s+/).filter(Boolean).length;

export function palabrasEscena(clave, e) {
  let n = contarPalabras(e.texto) + contarPalabras(e.apoyo);
  if (Array.isArray(e.pasos)) n += e.pasos.reduce((a, p) => a + contarPalabras(p), 0);
  if (clave === "base") n += contarPalabras(e.cifra?.etiqueta);
  return n;
}

// Devuelve { escenas:[{clave,desde,frames,seg}], totalFrames, totalSeg, aviso }
export function calcularTimeline(reel) {
  reel = normalizar(reel);
  // Voz grabada (scripts/voz_propia.py): las escenas duran lo que dura cada bloque de la voz.
  if (Array.isArray(reel.voz?.escenas) && reel.voz.escenas.length === ORDEN.length) {
    let desde = 0;
    const escenas = ORDEN.map((clave, i) => {
      const frames = Math.max(1, Math.round(reel.voz.escenas[i] * FPS));
      const r = { clave, desde, frames, seg: frames / FPS };
      desde += frames;
      return r;
    });
    const totalSeg = desde / FPS;
    return { escenas, totalFrames: desde, totalSeg, aviso: totalSeg > 60 ? `Voz de ${totalSeg.toFixed(1)} s: más de 60 s, conviene acortar.` : null };
  }
  let durs = ORDEN.map((k) => {
    const e = reel.escenas[k];
    let s = ENTRADA + palabrasEscena(k, e) / PALABRAS_POR_SEG;
    if (k === "base") s += e.cifra ? 1.8 : 0.8; // cuenta hacia arriba + leer fuente y fecha
    if (k === "puedes" && e.pasos?.length) s += 0.4 * e.pasos.length;
    return Math.max(MIN_ESCENA[k], s);
  });
  let total = durs.reduce((a, b) => a + b, 0);
  let aviso = null;
  if (total < MIN_TOTAL) {
    const f = MIN_TOTAL / total; // reparte el tiempo extra: más margen de lectura
    durs = durs.map((d) => d * f);
  } else if (total > MAX_TOTAL) {
    const f = MAX_TOTAL / total;
    if (f < 0.88) throw new Error(`Texto demasiado largo: ${total.toFixed(1)} s calculados (máx. ${MAX_TOTAL} s). Acorta las escenas.`);
    aviso = `Duración comprimida de ${total.toFixed(1)} s a ${MAX_TOTAL} s (factor ${f.toFixed(2)}).`;
    durs = durs.map((d) => d * f);
  }
  let desde = 0;
  const escenas = ORDEN.map((clave, i) => {
    const frames = Math.round(durs[i] * FPS);
    const r = { clave, desde, frames, seg: frames / FPS };
    desde += frames;
    return r;
  });
  return { escenas, totalFrames: desde, totalSeg: desde / FPS, aviso };
}
