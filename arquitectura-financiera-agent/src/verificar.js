// Verificación antes de aprobar: comprobaciones locales (deterministas) + una llamada a Claude con la lista de control.
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { REPO, PRECIO_IN, PRECIO_OUT } from "./config.js";
import { llamar } from "./claude.js";
import { esFuenteOficial } from "./reel-texto.js";
import { leerMeta, guardarMeta, leerPieza, leerCaption, cambiarEstado } from "./cola.js";

// Palabras prohibidas: se leen de la sección "Words we ban" de brand-profile.md.
// Las que llevan una nota entre paréntesis en el perfil dependen del contexto: se avisan, no se rechazan solas.
export function palabrasProhibidas() {
  const f = join(REPO, "brand-profile.md");
  if (!existsSync(f)) return [];
  const txt = readFileSync(f, "utf8");
  const m = txt.match(/\*\*Words we ban:\*\*([\s\S]*?)\n- \*\*/);
  if (!m) return [];
  const out = [];
  for (const x of m[1].matchAll(/"([^"]+)"(\s*\()?/g)) {
    out.push({ texto: x[1].replace(/(…|\.\.\.)$/, "").trim().toLowerCase(), contextual: Boolean(x[2]) });
  }
  return out.filter((p) => p.texto.length > 2);
}

export function textoDePieza(pieza, caption) {
  const trozos = [];
  for (const s of pieza.slides || []) {
    trozos.push(s.etiqueta, s.titulo, s.subtexto, s.cifra, s.cta, s.fuente, s.fecha_dato, ...(s.puntos || []));
    for (const lado of [s.izquierda, s.derecha]) if (lado) trozos.push(lado.titulo, ...(lado.puntos || []));
    for (const f of s.filas || []) trozos.push(f.concepto, f.valor, f.fecha);
  }
  if (pieza.formato === "texto") {
    // Reel sin voz: escenas es un objeto {gancho, base, significa, puedes, cierre}.
    for (const e of Object.values(pieza.escenas || {})) {
      const c = e.cifra;
      trozos.push(e.texto, ...(e.pasos || []), c && `${c.prefijo || ""}${c.valor}${c.sufijo || ""} ${c.etiqueta || ""}`);
    }
    trozos.push(pieza.noticia?.url, pieza.noticia?.fecha);
  } else {
    for (const e of pieza.escenas || []) trozos.push(e.pantalla, e.locucion, e.cifra, ...(e.puntos || []));
  }
  trozos.push(pieza.fuente, caption);
  return trozos.filter(Boolean).join("\n");
}

export function comprobacionesLocales(pieza, caption, meta = {}) {
  const problemas = [];
  const avisos = [];
  const texto = textoDePieza(pieza, caption).toLowerCase();
  for (const p of palabrasProhibidas()) {
    if (texto.includes(p.texto)) (p.contextual ? avisos : problemas).push(`Palabra prohibida${p.contextual ? " (revisar contexto)" : ""}: "${p.texto}"`);
  }
  const hashtags = (caption.match(/#[\p{L}\p{N}_]+/gu) || []).length;
  if (hashtags > 5) problemas.push(`Hay ${hashtags} hashtags; el máximo es 5`);
  if (caption.length > 2200) problemas.push("La caption supera los 2.200 caracteres de Instagram");
  const n = (pieza.slides || []).length;
  if (pieza.tipo !== "reel" && (n < 2 || n > 10)) problemas.push(`Un carrusel necesita entre 2 y 10 slides (hay ${n})`);
  for (const [i, s] of (pieza.slides || []).entries()) {
    const conCifras = s.tipo === "dato" || s.tipo === "tabla";
    if ((conCifras || pieza.tipo === "informe") && (s.cifra || s.filas?.length) && (!s.fuente || !s.fecha_dato)) {
      problemas.push(`Slide ${i + 1}: cifras sin fuente o sin fecha del dato`);
    }
  }
  if (/\[[^\]]{2,}\]/.test(texto)) avisos.push("Quedan huecos entre corchetes sin rellenar");
  if (pieza.formato === "texto") {
    // Reel sin voz: sin etiqueta de voz; noticia = fuente oficial reciente con fecha; explicador con cifra = ejemplo o fuente.
    const b = pieza.escenas?.base;
    if (pieza.subtipo === "noticia") {
      if (!pieza.noticia?.url || !pieza.noticia?.fecha) problemas.push("Noticia sin fuente enlazada o sin fecha");
      else if (!esFuenteOficial(pieza.noticia.url)) problemas.push(`La fuente de la noticia no es un organismo oficial reconocido: ${pieza.noticia.url}`);
      else if ((Date.now() - new Date(pieza.noticia.fecha).getTime()) / 864e5 > 14) problemas.push(`El dato de la noticia (${pieza.noticia.fecha}) tiene más de 14 días`);
    } else if (b?.cifra && !pieza.fuente && !/ejemplo|supuesto|ilustrativ/i.test(`${b.cifra.etiqueta || ""} ${b.texto || ""}`)) {
      problemas.push("Explicador con cifra sin fuente y sin marcarla como ejemplo");
    }
    const palabras = Object.values(pieza.escenas || {}).reduce((a, e) => a + String(e.texto || "").split(/\s+/).length + (e.pasos || []).join(" ").split(/\s+/).length, 0);
    if (palabras > 120) avisos.push(`Reel con ${palabras} palabras en pantalla (lo previsto: ≤ 95)`);
    const d = meta.duracion;
    if (d && (d < 25 || d > 50)) problemas.push(`Duración de ${d} s fuera del rango previsto (30-45 s)`);
    return { problemas, avisos };
  }
  if (pieza.tipo === "noticia" || (pieza.tipo === "reel" && pieza.plantilla === "noticia-30s")) {
    if (!pieza.noticia?.url || !pieza.noticia?.fecha) problemas.push("Noticia sin fuente enlazada o sin fecha");
  }
  if (pieza.tipo === "reel") {
    if (!/voz generada con ia/i.test(caption)) problemas.push('Falta la línea "Voz generada con IA" en el caption');
    const conCifra = (pieza.escenas || []).some((e) => e.tipo === "cifra") || pieza.plantilla === "noticia-30s";
    if (conCifra && (!pieza.fuente || !pieza.fecha_dato)) problemas.push("Reel con cifras o noticia sin fuente o sin fecha del dato");
    const d = meta.duracion;
    if (d && (d < 15 || d > 60)) problemas.push(`Duración de ${d} s fuera del rango válido (15-60 s)`);
    else if (d && (d < 20 || d > 40)) avisos.push(`Duración de ${d} s: lo previsto son 20-40 s`);
  }
  return { problemas, avisos };
}

export const LISTA = `1. palabras_prohibidas: no aparece ninguna de la lista "Words we ban" del perfil de marca ni el tono de gurú o de promesa.
2. sin_recomendaciones: no recomienda ni desaconseja productos, brokers, fondos, ETF o criptomonedas concretos como decisión de compra o venta; no promete rentabilidad ni predice precios. Citar entidades para comparar condiciones objetivas está permitido; decir "compra X" o "invierte en X", no.
3. cifras_con_fecha_fuente: toda cifra externa (porcentajes, importes, tipos, índices) lleva fuente y fecha del dato, y es plausible. Las cifras ilustrativas de un ejemplo deben decir que son un ejemplo. Los datos personales de Diego van en porcentajes, nunca en euros.
4. tono_y_limites: tuteo, voz de amigo que sabe, sin condescendencia, sin política partidista, sin cripto promocional, sin nombrar a otros creadores.`;

export async function verificar(id) {
  const meta = leerMeta(id);
  const pieza = leerPieza(id);
  const caption = leerCaption(id);
  const local = comprobacionesLocales(pieza, caption, meta);
  let claude = null;
  let uso = null;

  if (meta.simulado) {
    claude = { simulada: true, ok: true, problemas: [] };
  } else {
    const sinVoz = pieza.formato === "texto";
    const extraSinVoz = sinVoz
      ? `\nEs un reel SIN VOZ (texto en pantalla, plantilla de 5 escenas)${pieza.subtipo === "noticia" ? `: noticia con fuente oficial ${pieza.noticia?.url}. Con la búsqueda web abre esa fuente y confirma que la cifra y la fecha coinciden; si no puedes confirmarlo, es un problema` : ": explicador. Comprueba que las cuentas de ejemplo son aritméticamente correctas y están rotuladas como ejemplo, y que no hay cifras externas sin fuente"}.\n`
      : "";
    const verifTools = sinVoz && pieza.subtipo === "noticia" ? { tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 4 }] } : {};
    const pedirV = (extra) => llamar(
      `Eres el revisor final de una pieza de Instagram antes de que Diego la apruebe. Revisa la pieza con esta lista de comprobación, aplicando el perfil de marca:

${LISTA}

${extraSinVoz}
Hallazgos de la comprobación automática (tenlos en cuenta): ${JSON.stringify(local)}

<pieza tipo="${pieza.tipo}">
${textoDePieza(pieza, caption)}
</pieza>

Responde SOLO con JSON, sin markdown ni texto alrededor, con esta forma:
{"palabras_prohibidas":{"ok":true,"detalle":""},"sin_recomendaciones":{"ok":true,"detalle":""},"cifras_con_fecha_fuente":{"ok":true,"detalle":""},"tono_y_limites":{"ok":true,"detalle":""},"problemas":["frase concreta de cada problema y cómo arreglarlo"],"ok":true}
"ok" global es true solo si las cuatro comprobaciones son ok. "detalle" en una frase.`,
      { maxTokens: sinVoz ? 2500 : 1500, effort: "low", extra }
    );
    let rv;
    try {
      rv = await pedirV(verifTools);
    } catch (e) {
      if (!verifTools.tools) throw e;
      rv = await pedirV({});
    }
    const { texto, uso: u } = rv;
    uso = u;
    try {
      claude = JSON.parse(texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1));
    } catch {
      claude = { ok: false, problemas: ["La respuesta del verificador no se pudo leer; vuelve a verificar."], bruto: texto.slice(0, 500) };
    }
  }

  const problemas = [...local.problemas, ...(claude.problemas || [])];
  const ok = local.problemas.length === 0 && claude.ok === true;
  const m = leerMeta(id);
  // BLOQUEADA = no pasa la verificación: nunca se publica sola (ni en veto) hasta corregirla y verificarla de nuevo.
  m.bloqueada = !ok;
  m.verificacion = { fecha: new Date().toISOString(), ok, simulada: Boolean(meta.simulado), problemas, avisos: local.avisos, claude };
  if (uso) m.consumo = sumarUso(m.consumo, uso, "verificacion");
  guardarMeta(id, m);
  // Una pieza ya aprobada/publicada/rechazada no cambia de estado al reverificar.
  if (m.estado === "borrador" || m.estado === "verificada") cambiarEstado(id, ok ? "verificada" : "borrador", ok ? "verificación superada" : "verificación con problemas");
  return leerMeta(id);
}

export function sumarUso(prev = {}, uso, etapa) {
  const total = { ...(prev.tokens || { in: 0, out: 0, cache_lectura: 0, cache_escritura: 0 }) };
  for (const k of Object.keys(total)) total[k] += uso[k] || 0;
  const out = { tokens: total, etapas: { ...(prev.etapas || {}), [etapa]: uso } };
  // Estimación al alza: toda la entrada (incluida la caché) al precio de entrada normal.
  if (PRECIO_IN || PRECIO_OUT) {
    const entrada = total.in + total.cache_lectura + total.cache_escritura;
    out.coste_estimado = Number(((entrada * PRECIO_IN + total.out * PRECIO_OUT) / 1e6).toFixed(4));
  }
  return out;
}

// Verificación de un texto que no es una pieza de Instagram (p. ej. la newsletter): mismas palabras prohibidas,
// misma lista de control con Claude. `locales` = problemas/avisos propios del llamador. Devuelve {ok, problemas, avisos, claude, uso}.
export async function verificarTexto(texto, { tipo = "texto", locales = { problemas: [], avisos: [] }, simulado = false } = {}) {
  const problemas = [...locales.problemas];
  const avisos = [...locales.avisos];
  const bajo = texto.toLowerCase();
  for (const p of palabrasProhibidas()) {
    if (bajo.includes(p.texto)) (p.contextual ? avisos : problemas).push(`Palabra prohibida${p.contextual ? " (revisar contexto)" : ""}: "${p.texto}"`);
  }
  if (/\[[^\]]{2,}\]/.test(texto.replace(/\{\$unsubscribe\}/g, ""))) avisos.push("Quedan huecos entre corchetes sin rellenar");
  let claude;
  let uso = null;
  if (simulado) {
    claude = { simulada: true, ok: true, problemas: [] };
  } else {
    const r = await llamar(
      `Eres el revisor final de una ${tipo} de Arquitectura Financiera antes de que Diego la deje salir. Revisa el texto con esta lista de comprobación, aplicando el perfil de marca:

${LISTA}

Hallazgos de la comprobación automática (tenlos en cuenta): ${JSON.stringify({ problemas, avisos })}

<${tipo}>
${texto}
</${tipo}>

Responde SOLO con JSON, sin markdown ni texto alrededor, con esta forma:
{"palabras_prohibidas":{"ok":true,"detalle":""},"sin_recomendaciones":{"ok":true,"detalle":""},"cifras_con_fecha_fuente":{"ok":true,"detalle":""},"tono_y_limites":{"ok":true,"detalle":""},"problemas":["frase concreta de cada problema y cómo arreglarlo"],"ok":true}
"ok" global es true solo si las cuatro comprobaciones son ok. "detalle" en una frase.`,
      { maxTokens: 1500, effort: "low" }
    );
    uso = r.uso;
    try {
      claude = JSON.parse(r.texto.slice(r.texto.indexOf("{"), r.texto.lastIndexOf("}") + 1));
    } catch {
      claude = { ok: false, problemas: ["La respuesta del verificador no se pudo leer; vuelve a verificar."] };
    }
  }
  const todos = [...problemas, ...(claude.problemas || [])];
  return { ok: problemas.length === 0 && claude.ok === true, problemas: todos, avisos, claude, uso, fecha: new Date().toISOString(), simulada: simulado };
}
