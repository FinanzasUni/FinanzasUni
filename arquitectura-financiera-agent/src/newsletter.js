// Newsletter semanal (sale los jueves a las 08:00 en modo veto). Se genera los miércoles (primera pasada del ciclo desde las 10:00).
// Salida: cola/newsletter/AAAA-MM-DD/ (fecha = jueves de envío) con newsletter.html (email-safe), newsletter.md, contenido.json y meta.json.
// El envío real vive en mailerlite.js y está DESACTIVADO hasta tener MAILERLITE_API_KEY + NEWSLETTER_ENVIO=1.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "fs";
import { join } from "path";
import { AGENTE, COLA_DIR } from "./config.js";
import { llamar } from "./claude.js";
import { candidatas } from "./noticias.js";
import { tema } from "./tema.js";
import { registro } from "./cola.js";
import { avisar } from "./avisos.js";
import { verificarTexto, sumarUso } from "./verificar.js";
import { diaLocal, guardarEstado, leerEstado, primeraVezHoy } from "./estado.js";
import { cancelarCampana, mailerliteActivo, programarCampana, suscriptoresGrupo } from "./mailerlite.js";

const CURSO = process.env.FINSTREAK_CURSO || join(AGENTE, "..", "..", "finstreak", "content", "curso");
const APP_URL = (process.env.FINSTREAK_URL || "https://app.arquitecturafinancieralife.es").replace(/\/$/, "");
const AVISO_EDU = "Contenido educativo, no es asesoramiento financiero.";
const ID_OK = /^\d{4}-\d{2}-\d{2}(-simulado)?$/;

export const idNewsletterValido = (id) => ID_OK.test(String(id));
const raiz = () => join(COLA_DIR, "newsletter");
export const dirNewsletter = (id) => {
  if (!idNewsletterValido(id)) throw new Error("Identificador de newsletter no válido");
  return join(raiz(), id);
};

// Jueves siguiente (estricto: si hoy es jueves, el de dentro de 7 días).
export function proximoJueves(desde = new Date()) {
  const d = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + 1);
  while (d.getDay() !== 4) d.setDate(d.getDate() + 1);
  return diaLocal(d);
}
const fechaES = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "" : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const palabras = (t) => (String(t).match(/[\p{L}\p{N}]+/gu) || []).length;

// ─── Píldora: lección del curso sin repetir ─────────────────────────────────
export function leccionesCurso() {
  const out = [];
  const idx = JSON.parse(readFileSync(join(CURSO, "indice.json"), "utf8"));
  for (const m of idx.modulos) {
    const f = join(CURSO, m.archivo);
    if (!existsSync(f)) continue;
    const mod = JSON.parse(readFileSync(f, "utf8"));
    for (const l of mod.lecciones || []) {
      if (l.tipo && l.tipo !== "leccion") continue;
      const texto = (l.bloques || []).filter((b) => b.tipo === "texto").map((b) => b.md).join("\n\n").slice(0, 2500);
      if (texto) out.push({ id: l.id, titulo: l.titulo, modulo: mod.titulo, texto, url: `${APP_URL}/ruta/${l.id}` });
    }
  }
  return out;
}

// ─── Contenido ──────────────────────────────────────────────────────────────
function contenidoSimulado() {
  return {
    asunto: "SIMULADO · Lo que pasó esta semana con tu dinero",
    preheader: "Texto de ejemplo, sin API",
    intro: "Hola, esto es una newsletter simulada para probar el diseño. Ninguna cifra de aquí es real.",
    noticias: [1, 2, 3].map((n) => ({
      titulo: `Noticia simulada ${n}`,
      que_ha_pasado: "Ha ocurrido algo de ejemplo que te sirve para ver cómo queda el párrafo en el correo. Es texto de relleno con unas cuantas frases.",
      por_que_te_importa: "Porque afecta a tu bolsillo de estudiante: alquiler, ahorro o primer sueldo. Aquí iría la explicación sencilla.",
      que_significa_para_ti: "Qué puedes hacer tú: revisar tu presupuesto y apuntar la cifra que te interese.",
      fuente: "Fuente simulada", url: "https://example.com/noticia-simulada", fecha: new Date().toISOString(),
    })),
    pildora: { titulo: "Qué es el dinero (y qué no es)", texto: "El dinero es un acuerdo: vale porque todos aceptamos que vale. Esa idea cambia cómo lo miras.", idea_clave: "Piensa en el dinero como una herramienta, no como un objetivo.", leccion: { id: "m01-l01", titulo: "Qué es el dinero (y qué no es)", url: `${APP_URL}/ruta/m01-l01` } },
    cta: "Practica esta y otras lecciones en la app, con ejercicios de dos minutos.",
    cierre: "Nos leemos el jueves que viene. Si te ha servido, reenvíasela a alguien que empiece con esto.",
  };
}

function promptNewsletter(cands, leccion, fechaEnvio) {
  const lista = cands.map((c, i) => `${i}. [${c.fuente}${c.fecha ? ` · ${c.fecha.slice(0, 10)}` : ""}] ${c.titulo}${c.resumen ? ` — ${c.resumen}` : ""}`).join("\n");
  return `Escribe la newsletter semanal de Arquitectura Financiera (sale el jueves ${fechaEnvio}). Es un resumen de lo más relevante de la semana en economía y finanzas para jóvenes en España (18-23 años, universitarios con poco dinero).

Noticias candidatas de los últimos 7 días (de RSS de medios y organismos):
${lista}

Reglas:
- Elige 3 noticias (4 como máximo) que de verdad toquen a un joven en España (vivienda y alquiler, empleo, impuestos, ahorro, tipos de interés, inflación, consumo, becas). Descarta lo irrelevante. Devuelve el número de cada una en "indice".
- Para cada noticia: "que_ha_pasado" (2-3 frases, con palabras tuyas, solo hechos de la candidata), "por_que_te_importa" (2-3 frases) y "que_significa_para_ti" (2-3 frases con una acción o idea concreta, sin decir qué comprar).
- Solo cifras que aparezcan en el titular o resumen de la candidata. No inventes ninguna. Sin predicciones ni recomendaciones de productos, brokers, fondos o cripto.
- Total entre 600 y 900 palabras contando todo. Tuteo, voz de Diego, frases cortas, sin tono de gurú.
- "intro": 2-3 frases de saludo que anticipen la semana. "cierre": 1-2 frases.
- Píldora de aprendizaje: basada SOLO en esta lección del curso «Finanzas para Empezar» (módulo «${leccion.modulo}», lección «${leccion.titulo}»). Resume una idea útil en 80-120 palabras y una "idea_clave" de una frase:
<leccion>
${leccion.texto}
</leccion>
- "cta": 1-2 frases (sin prometer nada que no esté en la lección, sí puedes decir que el curso de la app es gratis, porque lo es) que inviten a seguir esa lección en la app (el enlace lo pone el sistema).

Responde SOLO con JSON, sin markdown:
{"asunto":"","preheader":"","intro":"","noticias":[{"indice":0,"titulo":"","que_ha_pasado":"","por_que_te_importa":"","que_significa_para_ti":""}],"pildora":{"titulo":"","texto":"","idea_clave":""},"cta":"","cierre":""}`;
}

function extraerJSON(texto) {
  const a = texto.indexOf("{");
  const b = texto.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("La respuesta no contiene JSON");
  return JSON.parse(texto.slice(a, b + 1));
}

// Las fuentes (nombre, url, fecha) salen de las candidatas, no de lo que diga Claude.
function resolverContenido(bruto, cands, leccion) {
  const noticias = [];
  const vistos = new Set();
  for (const n of bruto.noticias || []) {
    const c = cands[Number(n.indice)];
    if (!c || vistos.has(c.url)) continue;
    vistos.add(c.url);
    noticias.push({ titulo: n.titulo, que_ha_pasado: n.que_ha_pasado, por_que_te_importa: n.por_que_te_importa, que_significa_para_ti: n.que_significa_para_ti, fuente: c.fuente, url: c.url, fecha: c.fecha, titulo_original: c.titulo });
  }
  if (noticias.length < 2) throw new Error("Claude no eligió suficientes noticias válidas de la lista");
  return {
    asunto: bruto.asunto, preheader: bruto.preheader, intro: bruto.intro, noticias,
    pildora: { titulo: bruto.pildora?.titulo || leccion.titulo, texto: bruto.pildora?.texto, idea_clave: bruto.pildora?.idea_clave, leccion: { id: leccion.id, titulo: leccion.titulo, url: leccion.url } },
    cta: bruto.cta, cierre: bruto.cierre,
  };
}

// ─── Campos editables (UI) ──────────────────────────────────────────────────
export function camposEditables(c) {
  const f = [
    { ruta: "asunto", etiqueta: "Asunto", corto: true, valor: c.asunto },
    { ruta: "preheader", etiqueta: "Pre-encabezado", corto: true, valor: c.preheader },
    { ruta: "intro", etiqueta: "Introducción", valor: c.intro },
  ];
  c.noticias.forEach((n, i) => {
    f.push({ ruta: `noticias.${i}.titulo`, etiqueta: `Noticia ${i + 1}: título`, corto: true, valor: n.titulo });
    f.push({ ruta: `noticias.${i}.que_ha_pasado`, etiqueta: `Noticia ${i + 1}: qué ha pasado`, valor: n.que_ha_pasado });
    f.push({ ruta: `noticias.${i}.por_que_te_importa`, etiqueta: `Noticia ${i + 1}: por qué te importa`, valor: n.por_que_te_importa });
    f.push({ ruta: `noticias.${i}.que_significa_para_ti`, etiqueta: `Noticia ${i + 1}: qué significa para ti`, valor: n.que_significa_para_ti });
  });
  f.push({ ruta: "pildora.titulo", etiqueta: "Píldora: título", corto: true, valor: c.pildora.titulo });
  f.push({ ruta: "pildora.texto", etiqueta: "Píldora: texto", valor: c.pildora.texto });
  f.push({ ruta: "pildora.idea_clave", etiqueta: "Píldora: idea clave", corto: true, valor: c.pildora.idea_clave });
  f.push({ ruta: "cta", etiqueta: "Invitación a la app", valor: c.cta });
  f.push({ ruta: "cierre", etiqueta: "Cierre", valor: c.cierre });
  return f;
}
export function aplicarCampos(c, cambios) {
  const permitidas = new Set(camposEditables(c).map((x) => x.ruta));
  for (const [ruta, valor] of Object.entries(cambios || {})) {
    if (!permitidas.has(ruta) || typeof valor !== "string") continue;
    const p = ruta.split(".");
    let o = c;
    for (const k of p.slice(0, -1)) o = o[k];
    o[p.at(-1)] = valor;
  }
  return c;
}

// ─── Render ─────────────────────────────────────────────────────────────────
const parrafos = (t, estilo) => String(t ?? "").split(/\n+/).filter(Boolean).map((p) => `<p style="${estilo}">${esc(p)}</p>`).join("");

export function renderMD(c) {
  const n = c.noticias.map((x) => `## ${x.titulo}\n**Qué ha pasado.** ${x.que_ha_pasado}\n\n**Por qué te importa.** ${x.por_que_te_importa}\n\n**Qué significa para ti.** ${x.que_significa_para_ti}\n\nFuente: [${x.fuente}](${x.url}) · ${fechaES(x.fecha)}`).join("\n\n");
  return `# ${c.asunto}\n\n${c.intro}\n\n${n}\n\n## Píldora de aprendizaje: ${c.pildora.titulo}\n${c.pildora.texto}\n\n**Idea clave:** ${c.pildora.idea_clave}\n\n[Ver la lección en la app](${c.pildora.leccion.url})\n\n## Sigue en la app\n${c.cta}\n\n[Abrir FinStreak](${APP_URL})\n\n${c.cierre}\n\nDarme de baja: {$unsubscribe}\n\n${AVISO_EDU}\n`;
}

// Versión para pegar en el editor de Substack: HTML simple (sin tablas ni estilos), sin enlace de baja (lo pone Substack).
// Se abre en el navegador, Ctrl+A, Ctrl+C y se pega en el cuerpo del post: conserva títulos, negritas y enlaces.
export function renderSubstack(c) {
  const p = (t) => String(t ?? "").split(/\n+/).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join("\n");
  const a = (url, txt) => `<a href="${esc(url)}">${esc(txt)}</a>`;
  const n = c.noticias.map((x) => `<h2>${esc(x.titulo)}</h2>
<p><strong>Qué ha pasado.</strong> ${esc(x.que_ha_pasado)}</p>
<p><strong>Por qué te importa.</strong> ${esc(x.por_que_te_importa)}</p>
<p><strong>Qué significa para ti.</strong> ${esc(x.que_significa_para_ti)}</p>
<p><em>Fuente: ${a(x.url, x.fuente)} · ${esc(fechaES(x.fecha))}</em></p>`).join("\n");
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(c.asunto)}</title></head><body style="max-width:680px;margin:2em auto;font-family:Georgia,serif;line-height:1.6">
${p(c.intro)}
${n}
<h2>Píldora de aprendizaje: ${esc(c.pildora.titulo)}</h2>
${p(c.pildora.texto)}
<p><strong>Idea clave:</strong> ${esc(c.pildora.idea_clave)}</p>
<p>${a(c.pildora.leccion.url, "Hacer esta lección en la app →")}</p>
<h2>Sigue en la app</h2>
${p(c.cta)}
<p>${a(APP_URL, "Abrir FinStreak (gratis)")}</p>
${p(c.cierre)}
<p><em>${esc(AVISO_EDU)}</em></p>
</body></html>
`;
}

export function renderHTML(c, { simulado = false } = {}) {
  const k = tema.colores;
  const serif = "Georgia, 'Times New Roman', serif";
  const sans = "Arial, Helvetica, sans-serif";
  const p = `margin:0 0 12px 0;font-family:${sans};font-size:16px;line-height:1.55;color:${k.ink};`;
  const etq = (t) => `<p style="margin:14px 0 4px 0;font-family:${sans};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;font-weight:bold;color:${k.oxido};">${t}</p>`;
  const noticias = c.noticias
    .map(
      (n) => `<tr><td style="padding:24px 32px 8px 32px;border-top:1px solid #ddd5c4;">
<h2 style="margin:0 0 8px 0;font-family:${serif};font-size:22px;line-height:1.25;color:${k.navy};">${esc(n.titulo)}</h2>
${etq("Qué ha pasado")}${parrafos(n.que_ha_pasado, p)}
${etq("Por qué te importa")}${parrafos(n.por_que_te_importa, p)}
${etq("Qué significa para ti")}${parrafos(n.que_significa_para_ti, p)}
<p style="margin:4px 0 16px 0;font-family:${sans};font-size:12px;color:${k.gris};">Fuente: <a href="${esc(n.url)}" style="color:${k.oxido};">${esc(n.fuente)}</a> · ${fechaES(n.fecha)}</p>
</td></tr>`
    )
    .join("\n");
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.asunto)}</title></head>
<body style="margin:0;padding:0;background:${k.cream};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(c.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${k.cream};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;">
${simulado ? `<tr><td style="background:${k.alerta};color:#fff;font-family:${sans};font-size:12px;text-align:center;padding:6px;font-weight:bold;">SIMULADO: contenido de prueba</td></tr>` : ""}
<tr><td style="background:${k.navy};padding:28px 32px;">
<p style="margin:0;font-family:${serif};font-size:26px;color:${k.gold};font-weight:bold;">${esc(tema.marca)}</p>
<p style="margin:6px 0 0 0;font-family:${sans};font-size:13px;color:#d9d4c7;">La newsletter de los jueves · ${esc(tema.handle)}</p></td></tr>
<tr><td style="padding:28px 32px 16px 32px;"><h1 style="margin:0 0 14px 0;font-family:${serif};font-size:26px;line-height:1.25;color:${k.navy};">${esc(c.asunto)}</h1>${parrafos(c.intro, p)}</td></tr>
${noticias}
<tr><td style="padding:8px 32px 24px 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${k.cream};border-left:4px solid ${k.gold};"><tr><td style="padding:18px 20px;">
<p style="margin:0 0 6px 0;font-family:${sans};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;font-weight:bold;color:${k.oxido};">Píldora de aprendizaje</p>
<h2 style="margin:0 0 8px 0;font-family:${serif};font-size:20px;color:${k.navy};">${esc(c.pildora.titulo)}</h2>
${parrafos(c.pildora.texto, p)}
<p style="${p}"><b>Idea clave:</b> ${esc(c.pildora.idea_clave)}</p>
<p style="margin:0;font-family:${sans};font-size:14px;"><a href="${esc(c.pildora.leccion.url)}" style="color:${k.oxido};font-weight:bold;">Hacer esta lección en la app &rarr;</a></p>
</td></tr></table></td></tr>
<tr><td align="center" style="padding:8px 32px 28px 32px;">${parrafos(c.cta, p + "text-align:center;")}
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${k.gold};padding:14px 28px;"><a href="${APP_URL}" style="font-family:${sans};font-size:16px;font-weight:bold;color:${k.navy};text-decoration:none;">Abrir FinStreak</a></td></tr></table></td></tr>
<tr><td style="padding:0 32px 24px 32px;">${parrafos(c.cierre, p)}<p style="${p}">Diego</p></td></tr>
<tr><td style="background:${k.navy};padding:20px 32px;">
<p style="margin:0 0 8px 0;font-family:${sans};font-size:12px;line-height:1.5;color:#d9d4c7;">${AVISO_EDU}</p>
<p style="margin:0;font-family:${sans};font-size:12px;color:#d9d4c7;">¿No quieres recibirla? <a href="{$unsubscribe}" style="color:${k.gold};">Darme de baja</a></p></td></tr>
</table></td></tr></table></body></html>`;
}

// ─── Verificación ───────────────────────────────────────────────────────────
export function comprobacionesLocales(c, html) {
  const problemas = [];
  const avisos = [];
  for (const [i, n] of c.noticias.entries()) if (!n.url || !n.fuente || !n.fecha) problemas.push(`Noticia ${i + 1} sin fuente enlazada o sin fecha`);
  if (c.noticias.length < 2 || c.noticias.length > 5) problemas.push(`Debe haber entre 2 y 5 noticias (hay ${c.noticias.length})`);
  if (!html.includes("{$unsubscribe}")) problemas.push("Falta el enlace de baja {$unsubscribe}");
  if (!/no es asesoramiento financiero/i.test(html)) problemas.push("Falta el aviso educativo");
  if (!c.pildora?.leccion?.url) problemas.push("Falta el enlace de la píldora a la lección");
  const w = palabras(renderMD(c));
  if (w < 500 || w > 1000) avisos.push(`Longitud de ${w} palabras: lo previsto son 600-900`);
  return { problemas, avisos, palabras: w };
}

function textoParaVerificar(c) {
  return renderMD(c).replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)") + "\n" + c.noticias.map((n) => `Fuente declarada: ${n.fuente}, ${fechaES(n.fecha)}, titular original: ${n.titulo_original || ""}`).join("\n");
}

// ─── Archivos ───────────────────────────────────────────────────────────────
export const leerMetaN = (id) => JSON.parse(readFileSync(join(dirNewsletter(id), "meta.json"), "utf8"));
export const guardarMetaN = (id, m) => writeFileSync(join(dirNewsletter(id), "meta.json"), JSON.stringify(m, null, 2));
export const leerContenidoN = (id) => JSON.parse(readFileSync(join(dirNewsletter(id), "contenido.json"), "utf8"));
function escribirSalida(id, c, meta) {
  const d = dirNewsletter(id);
  mkdirSync(d, { recursive: true });
  const html = renderHTML(c, { simulado: meta.simulado });
  writeFileSync(join(d, "contenido.json"), JSON.stringify(c, null, 2));
  writeFileSync(join(d, "newsletter.html"), html);
  writeFileSync(join(d, "newsletter.md"), renderMD(c));
  writeFileSync(join(d, "substack.html"), renderSubstack(c));
  return html;
}
function cambiarEstadoN(id, estado, nota = "") {
  const m = leerMetaN(id);
  m.estado = estado;
  m.historial = [...(m.historial || []), { estado, fecha: new Date().toISOString(), nota }];
  guardarMetaN(id, m);
  return m;
}

export function listarNewsletters() {
  if (!existsSync(raiz())) return [];
  return readdirSync(raiz())
    .filter((d) => idNewsletterValido(d) && existsSync(join(raiz(), d, "meta.json")))
    .sort()
    .reverse()
    .map((id) => ({ id, ...leerMetaN(id) }));
}

export async function verificarNewsletter(id) {
  const c = leerContenidoN(id);
  const meta = leerMetaN(id);
  const html = readFileSync(join(dirNewsletter(id), "newsletter.html"), "utf8");
  const local = comprobacionesLocales(c, html);
  const v = await verificarTexto(textoParaVerificar(c), { tipo: "newsletter", locales: local, simulado: meta.simulado });
  const m = leerMetaN(id);
  m.palabras = local.palabras;
  m.bloqueada = !v.ok;
  m.verificacion = { fecha: v.fecha, ok: v.ok, simulada: v.simulada, problemas: v.problemas, avisos: v.avisos, claude: v.claude };
  if (v.uso) m.consumo = sumarUso(m.consumo, v.uso, "verificacion");
  guardarMetaN(id, m);
  if (["borrador", "verificada"].includes(m.estado)) cambiarEstadoN(id, v.ok ? "verificada" : "borrador", v.ok ? "verificación superada" : "verificación con problemas");
  return leerMetaN(id);
}

// Hasta `max` intentos: Claude corrige el contenido, se vuelve a renderizar y verificar. Si no se arregla, queda descartada.
export async function autocorregirNewsletter(id, { max = 2 } = {}) {
  let meta = leerMetaN(id);
  if (meta.simulado) return meta;
  for (let i = 0; i < max && meta.bloqueada; i++) {
    const c = leerContenidoN(id);
    const { texto, uso } = await llamar(
      `Corrige esta newsletter para que pase la revisión. Mantén la estructura, el número de noticias y el campo "indice"/fuentes tal cual; cambia solo lo necesario (quita cifras sin respaldo en la fuente, palabras prohibidas, promesas o recomendaciones) y deja la longitud en 600-900 palabras.\n\nProblemas detectados:\n- ${meta.verificacion.problemas.join("\n- ")}\n\nContenido actual (JSON):\n${JSON.stringify({ asunto: c.asunto, preheader: c.preheader, intro: c.intro, noticias: c.noticias.map((n) => ({ titulo: n.titulo, que_ha_pasado: n.que_ha_pasado, por_que_te_importa: n.por_que_te_importa, que_significa_para_ti: n.que_significa_para_ti })), pildora: { titulo: c.pildora.titulo, texto: c.pildora.texto, idea_clave: c.pildora.idea_clave }, cta: c.cta, cierre: c.cierre })}\n\nResponde SOLO con el JSON completo corregido, con la misma forma.`,
      { maxTokens: 5000, effort: "medium" }
    );
    try {
      const nuevo = extraerJSON(texto);
      c.asunto = nuevo.asunto ?? c.asunto; c.preheader = nuevo.preheader ?? c.preheader; c.intro = nuevo.intro ?? c.intro;
      (nuevo.noticias || []).forEach((n, k) => c.noticias[k] && Object.assign(c.noticias[k], { titulo: n.titulo, que_ha_pasado: n.que_ha_pasado, por_que_te_importa: n.por_que_te_importa, que_significa_para_ti: n.que_significa_para_ti }));
      Object.assign(c.pildora, { titulo: nuevo.pildora?.titulo ?? c.pildora.titulo, texto: nuevo.pildora?.texto ?? c.pildora.texto, idea_clave: nuevo.pildora?.idea_clave ?? c.pildora.idea_clave });
      c.cta = nuevo.cta ?? c.cta; c.cierre = nuevo.cierre ?? c.cierre;
      escribirSalida(id, c, meta);
    } catch (e) {
      registro(`newsletter ${id}: corrección ilegible (${e.message})`);
    }
    const m = leerMetaN(id);
    m.correcciones = [...(m.correcciones || []), { fecha: new Date().toISOString(), problemas: meta.verificacion.problemas }];
    m.consumo = sumarUso(m.consumo, uso, `correccion${i + 1}`);
    guardarMetaN(id, m);
    meta = await verificarNewsletter(id);
  }
  if (meta.bloqueada && ["borrador", "verificada"].includes(meta.estado)) meta = cambiarEstadoN(id, "descartada", "no supera la verificación tras la autocorrección");
  return meta;
}

// ─── Generación ─────────────────────────────────────────────────────────────
export async function generarNewsletter({ simulado = false, forzar = false, ahora = new Date() } = {}) {
  const fecha = proximoJueves(ahora);
  const id = simulado ? `${fecha}-simulado` : fecha;
  if (existsSync(dirNewsletter(id)) && !forzar) {
    const m = leerMetaN(id);
    if (m.estado !== "descartada") return { ...m, id, yaExistia: true };
  }
  let c;
  let uso = null;
  let leccion = null;
  if (simulado) c = contenidoSimulado();
  else {
    const usadas = leerEstado().newsletter_lecciones || [];
    leccion = leccionesCurso().find((l) => !usadas.includes(l.id));
    if (!leccion) throw new Error("No quedan lecciones del curso sin usar en la píldora");
    const { items } = await candidatas({ horas: 168, max: 40 });
    if (items.length < 5) throw new Error(`Solo hay ${items.length} noticias candidatas de los RSS; reintenta más tarde`);
    const r = await llamar(promptNewsletter(items, leccion, fecha), { maxTokens: 5000, effort: "medium" });
    uso = r.uso;
    c = resolverContenido(extraerJSON(r.texto), items, leccion);
  }
  const meta = { id, tipo: "newsletter", simulado, estado: "borrador", fecha_envio: fecha, envio: `${fecha} 08:00 Europe/Madrid`, creada: new Date().toISOString(), leccion: leccion?.id || null, historial: [{ estado: "borrador", fecha: new Date().toISOString(), nota: "generada" }] };
  if (uso) meta.consumo = sumarUso({}, uso, "generacion");
  mkdirSync(dirNewsletter(id), { recursive: true });
  guardarMetaN(id, meta);
  escribirSalida(id, c, meta);
  if (leccion) guardarEstado({ newsletter_lecciones: [...(leerEstado().newsletter_lecciones || []), leccion.id] });
  let m = await verificarNewsletter(id);
  if (m.bloqueada) m = await autocorregirNewsletter(id);
  registro(`newsletter ${id}: ${m.estado}${m.bloqueada ? " (bloqueada)" : ""}, ${m.palabras} palabras`);
  if (!simulado) await avisarNewsletter(id);
  return { ...leerMetaN(id), id };
}

// ─── Avisos ─────────────────────────────────────────────────────────────────
export async function avisarNewsletter(id) {
  const m = leerMetaN(id);
  if (m.avisos?.listo) return { omitido: "ya avisada" };
  const c = leerContenidoN(id);
  const md = readFileSync(join(dirNewsletter(id), "newsletter.md"), "utf8");
  const sub = join(dirNewsletter(id), "substack.html");
  if (!existsSync(sub)) writeFileSync(sub, renderSubstack(c));
  const adj = [{ filename: "newsletter.html", path: join(dirNewsletter(id), "newsletter.html") }];
  const adjSub = [{ filename: "substack.html", path: sub }];
  const resumen = c.noticias.map((n) => `- ${n.titulo}`).join("\n");
  let r;
  if (m.estado === "descartada" || m.bloqueada) {
    r = await avisar(m, "Newsletter bloqueada", `La newsletter del jueves ${m.fecha_envio} no pasa la verificación y no saldrá. Problemas: ${(m.verificacion?.problemas || []).slice(0, 3).join("; ")}\n\nEdítala o recházala en la UI (Cola → Newsletter).`, { adjuntos: adj });
  } else if (mailerliteActivo()) {
    r = await avisar(m, `Newsletter del jueves: veto`, `Asunto: ${c.asunto}\n\n${resumen}\n\nSale el jueves ${m.fecha_envio} a las 08:00 si no la rechazas. Rechazar o editar: UI → Cola → Newsletter.\n\nSi también quieres publicarla en Substack, va adjunta como substack.html.\n\n---\n${md}`, { adjuntos: [...adj, ...adjSub] });
  } else {
    r = await avisar(m, "Newsletter lista para Substack", `La newsletter del jueves ${m.fecha_envio} está verificada y lista para pegar en Substack.

Cómo publicarla (5 min):
1. Abre el adjunto substack.html en el navegador, pulsa Ctrl+A y Ctrl+C.
2. Entra en https://arquitecturafinanciera.substack.com/publish y pulsa New post.
3. Título: ${c.asunto}
4. Pega en el cuerpo (Ctrl+V) y revisa que se vean los títulos y los enlaces.
5. Continue → Schedule: jueves ${m.fecha_envio} a las 08:00 (o Publish now el jueves), con envío por email a los suscriptores.

Noticias de esta semana:
${resumen}

Si no te convence, no la publiques: no sale nada sin ti.

---
${md.replace("Darme de baja: {$unsubscribe}\n\n", "")}`, { nivel: "info", adjuntos: adjSub });
  }
  const mm = leerMetaN(id);
  mm.avisos = { ...(mm.avisos || {}), listo: true };
  guardarMetaN(id, mm);
  return r;
}

// ─── UI: editar, rechazar ───────────────────────────────────────────────────
export function editarNewsletter(id, cambios) {
  const m = leerMetaN(id);
  if (["programada", "enviada"].includes(m.estado)) throw new Error(`La newsletter está ${m.estado}: recházala antes de editarla`);
  const c = aplicarCampos(leerContenidoN(id), cambios);
  escribirSalida(id, c, m);
  return cambiarEstadoN(id, "borrador", "editada, falta verificar");
}
export async function rechazarNewsletter(id, motivo = "rechazada por Diego") {
  const m = leerMetaN(id);
  if (m.estado === "enviada") throw new Error("Ya se ha enviado");
  if (m.campana_id && mailerliteActivo()) {
    try {
      await cancelarCampana(m.campana_id);
    } catch (e) {
      registro(`newsletter ${id}: no se pudo cancelar la campaña ${m.campana_id}: ${e.message}`);
      await avisar(null, "Newsletter: cancela la campaña en MailerLite", `La newsletter ${id} se ha rechazado pero no pude cancelar la campaña ${m.campana_id}: ${e.message}`);
    }
  }
  return cambiarEstadoN(id, "rechazada", motivo);
}
export const reabrirNewsletter = (id) => {
  if (leerMetaN(id).estado !== "rechazada") throw new Error("Solo se reabre una newsletter rechazada");
  return cambiarEstadoN(id, "borrador", "reabierta");
};

// ─── Ciclo ──────────────────────────────────────────────────────────────────
// 1) Miércoles desde las 10:00 y sin newsletter para el jueves: la genera (y avisa).
// 2) Verificada, no bloqueada ni rechazada, pasada la ventana de veto (20:00 del miércoles) y con MailerLite activo: la programa.
export async function newsletterEnCiclo({ seco = false, ahora = new Date() } = {}) {
  const res = {};
  const jueves = proximoJueves(ahora);
  const hay = existsSync(join(raiz(), jueves, "meta.json"));
  if (ahora.getDay() === 3 && ahora.getHours() >= 10 && !hay) {
    if (seco) res.generar = "generaría la newsletter del jueves";
    else {
      const m = await generarNewsletter({ ahora });
      res.generar = `${m.id} [${m.estado}${m.bloqueada ? ", bloqueada" : ""}]`;
    }
  } else res.generar = hay ? "ya hay newsletter para el jueves" : "no toca";

  const conSuscriptores = !seco && mailerliteActivo() ? (await suscriptoresGrupo().catch(() => 0)) > 0 : false;
  if (!seco && mailerliteActivo() && !conSuscriptores) res.envio = "MailerLite sin suscriptores: no se programa campaña";
  if (!seco && mailerliteActivo() && conSuscriptores) {
    for (const n of listarNewsletters().filter((x) => !x.simulado && x.estado === "verificada" && !x.bloqueada && !x.campana_id)) {
      const envio = new Date(`${n.fecha_envio}T08:00:00`);
      const vetoHasta = new Date(envio.getTime() - 12 * 36e5);
      if (ahora < vetoHasta) continue;
      if (ahora >= envio) { res.envio = `${n.id}: demasiado tarde para programarla`; continue; }
      try {
        const c = leerContenidoN(n.id);
        const { campana_id } = await programarCampana({ asunto: c.asunto, html: readFileSync(join(dirNewsletter(n.id), "newsletter.html"), "utf8"), fecha: n.fecha_envio });
        const mm = leerMetaN(n.id);
        mm.campana_id = campana_id;
        guardarMetaN(n.id, mm);
        cambiarEstadoN(n.id, "programada", `MailerLite campaña ${campana_id}`);
        await avisar(mm, "Newsletter programada", `Programada en MailerLite para el jueves ${n.fecha_envio} a las 08:00.`, { nivel: "info" });
        res.envio = `${n.id}: programada`;
      } catch (e) {
        res.envio = `${n.id}: error ${e.message}`;
        if (primeraVezHoy("newsletter-envio-fallo")) await avisar(null, "Newsletter: error al programar el envío", e.message.slice(0, 250));
      }
    }
  }
  return res;
}

export const rutaHTML = (id) => join(dirNewsletter(id), "newsletter.html");
