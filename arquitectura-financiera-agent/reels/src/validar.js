import { ORDEN, normalizar } from "./timeline.js";
const MAX = { gancho: 120, base: 170, significa: 200, puedes: 160, cierre: 120 };

// tipo "noticia" (por defecto): fecha, fuente y cifra obligatorias. tipo "explicador": fuente/fecha/cifra opcionales
// (si hay cifra externa, la fuente y la fecha las exige la verificación del ciclo; las cifras de ejemplo van con "ejemplo": true en la cifra).
export function validar(entrada) {
  const err = [];
  if (!entrada || typeof entrada !== "object") return ["El JSON no es un objeto"];
  const reel = normalizar(entrada);
  const noticia = reel.tipo === "noticia";
  if (noticia || reel.fecha) if (!/^\d{4}-\d{2}-\d{2}$/.test(reel.fecha || "")) err.push("fecha: formato AAAA-MM-DD (fecha del dato)");
  if (noticia && (!reel.fuente || typeof reel.fuente !== "string")) err.push("fuente: obligatoria en tipo noticia (se ve en pantalla)");
  if (!reel.escenas) return [...err, "escenas: obligatorio"];
  for (const k of ORDEN) {
    const e = reel.escenas[k];
    if (!e || typeof e.texto !== "string" || !e.texto.trim()) { err.push(`escenas.${k}.texto: obligatorio`); continue; }
    if (e.texto.replace(/\*\*/g, "").length > MAX[k]) err.push(`escenas.${k}.texto: máx. ${MAX[k]} caracteres`);
    if (e.pasos && (!Array.isArray(e.pasos) || e.pasos.length > 3)) err.push(`escenas.${k}.pasos: array de 3 como máximo`);
  }
  const c = reel.escenas.base?.cifra;
  if (c ? typeof c.valor !== "number" : noticia) err.push("escenas.base.cifra.valor: número obligatorio" + (noticia ? " en tipo noticia" : " si hay cifra"));
  return err;
}
