// Generador: elige tema (calendario o propuesta), pide la pieza a Claude, la renderiza y la deja en la cola.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { CALENDARIO, CONTENIDO_WIKI, INFORME_WEB, COLA_DIR } from "./config.js";
import { MODEL, llamar } from "./claude.js";
import { crearDir, dirDe, guardarMeta, guardarCaption, hoy, listar, registro, slugify, leerMeta } from "./cola.js";
import { renderizar } from "./render.js";
import { verificar, sumarUso } from "./verificar.js";

const TIPOS_SLIDE = ["portada", "texto", "lista", "dato", "comparar", "tabla", "cierre"];

// ─── Calendario ──────────────────────────────────────────────────────────
const EJEMPLO = {
  _nota:
    "Calendario de EJEMPLO creado automáticamente. El director de marca lo sustituye. Cada tema: tema, tipo (post|informe|auto), angulo (opcional), fecha (opcional, no se usa antes), estado (pendiente|hecho|descartado).",
  ejemplo: true,
  temas: [
    { tema: "Por qué 50 € al mes ya cuentan (el efecto del tiempo)", tipo: "post", angulo: "Universitario con poco dinero", estado: "pendiente" },
    { tema: "Dato de la semana: Euríbor a 12 meses y qué significa", tipo: "informe", angulo: "Un dato, una explicación", estado: "pendiente" },
    { tema: "Qué es el fondo de emergencia y cuántos meses necesitas", tipo: "post", estado: "pendiente" },
    { tema: "Tu primera nómina: qué se queda Hacienda y qué te llega", tipo: "post", angulo: "Segmento 2, primer sueldo", estado: "pendiente" },
    { tema: "Resumen de la semana del dinero", tipo: "informe", angulo: "3-4 cifras fechadas de fuentes oficiales", estado: "pendiente" },
  ],
};

export function leerCalendario() {
  if (!existsSync(CALENDARIO)) {
    mkdirSync(dirname(CALENDARIO), { recursive: true });
    writeFileSync(CALENDARIO, JSON.stringify(EJEMPLO, null, 2));
    registro(`calendario de ejemplo creado en ${CALENDARIO}`);
  }
  const cal = JSON.parse(readFileSync(CALENDARIO, "utf8"));
  cal.temas ??= [];
  return cal;
}

function siguienteDelCalendario(cal) {
  const hoyStr = hoy();
  return cal.temas.findIndex((t) => (t.estado || "pendiente") === "pendiente" && (!t.fecha || t.fecha <= hoyStr) && t.tema);
}

function marcarHecho(idx, id) {
  const cal = leerCalendario();
  if (!cal.temas[idx]) return;
  cal.temas[idx].estado = "hecho";
  cal.temas[idx].pieza = id;
  writeFileSync(CALENDARIO, JSON.stringify(cal, null, 2));
}

function yaHecho() {
  const wiki = existsSync(CONTENIDO_WIKI) ? readdirSync(CONTENIDO_WIKI).filter((f) => f.endsWith(".md")).map((f) => f.replace(/\.md$/, "")) : [];
  const cola = listar().filter((m) => !m.simulado).map((m) => m.tema);
  const cal = existsSync(CALENDARIO) ? leerCalendario().temas.filter((t) => t.estado === "hecho").map((t) => t.tema) : [];
  return { wiki, cola, calendario: cal };
}

function tipoAutomatico() {
  // Una de cada tres piezas es un informe de datos.
  const reales = listar().filter((m) => !m.simulado).length;
  return reales % 3 === 2 ? "informe" : "post";
}

// ─── Prompts ─────────────────────────────────────────────────────────────
const FORMATO_SLIDES = `Cada slide es un objeto con "tipo" (uno de: portada, texto, lista, dato, comparar, tabla, cierre) y estos campos según el tipo:
- portada: etiqueta, titulo, subtexto
- texto: etiqueta, titulo, subtexto
- lista: etiqueta, titulo, puntos (3-4 frases cortas)
- dato: etiqueta, cifra (ej. "42.000 €" o "2,6 %"), titulo (qué mide la cifra), subtexto, fuente, fecha_dato
- comparar: etiqueta, titulo, izquierda {titulo, puntos}, derecha {titulo, puntos}
- tabla: etiqueta, titulo, filas [{concepto, valor, fecha}], fuente, fecha_dato
- cierre: titulo (con "guárdalo"), subtexto (pregunta concreta para comentarios), cta (2-3 palabras)
Límites para que quepa en 1080x1350: titulo hasta 70 caracteres, subtexto hasta 140, cada punto hasta 60, máximo 4 puntos, máximo 5 filas. Frases cortas, tuteo, una idea por slide.`;

function promptPieza({ tipo, tema, angulo, evitar }) {
  const eleccion = tema
    ? `TEMA: ${tema}${angulo ? `\nÁNGULO: ${angulo}` : ""}`
    : `Nadie ha fijado el tema: elígelo tú según el perfil de marca (segmento 1 o 2, finanzas como núcleo) y sin repetir nada de esta lista de lo ya hecho:\n${JSON.stringify(evitar)}`;
  const comun = `Fecha de hoy: ${hoy()}.\n${eleccion}\n\n${FORMATO_SLIDES}\n\nRespeta el perfil de marca: voz, palabras prohibidas y límites legales. Nada de recomendaciones de productos concretos ni de rentabilidades prometidas. Los datos personales de Diego, solo en porcentajes. Si necesitas un dato que no tienes, no lo inventes: omítelo.`;
  const salida = `\n\nDevuelve SOLO un JSON, sin markdown ni texto alrededor:
{"tema":"tema elegido","titulo_corto":"3-5 palabras para el nombre de carpeta","slides":[...],"alt":["texto alternativo de cada slide, en el mismo orden"],"caption":"caption completa SIN hashtags","hashtags":["#uno","#dos","#tres"]}
La caption: gancho en la primera línea (nunca "En este post"), frases cortas, 120-220 palabras, termina con una pregunta; 3-5 hashtags en el array, nunca más de 5.`;

  if (tipo === "informe") {
    return `Genera una pieza de INFORME para Instagram: un "dato de la semana" o un "resumen de la semana del dinero". Es una pieza de datos, no de opinión.

${comun}

Reglas del informe:
- 3-5 slides: portada (qué dato o qué semana), 1-3 slides de tipo "dato" o "tabla" con cifras reales, y cierre.
- Solo cifras de fuentes gratuitas y oficiales (INE, Banco de España, BCE, Eurostat, AEAT, Seguridad Social, Euríbor oficial del BCE/BdE...). Cada cifra con "fuente" y "fecha_dato" (DD/MM/AAAA).
${INFORME_WEB ? "- Tienes búsqueda web: úsala para localizar el dato más reciente y no cites cifras que no hayas visto en la fuente." : "- No tienes búsqueda web: usa solo cifras que conozcas con certeza y pon su fecha; si dudas de una cifra, no la uses."}
- Una línea de contexto sobre qué significa para un joven en España, sin decir qué comprar, vender ni contratar.
- La caption repite las fuentes y fechas al final, antes de la pregunta.${salida}`;
  }
  return `Genera un POST de Instagram en formato carrusel de 6 a 8 slides.

${comun}

Estructura: 1 portada con gancho (cifra de impacto o pregunta), 2-3 slides de problema o mito y explicación, 1 ejemplo con euros (di que es un ejemplo), cierre con "guárdalo" y pregunta. Usa variedad de tipos de slide (al menos una lista y un dato o comparar).${salida}`;
}

// ─── Contenido simulado (sin gastar API) ─────────────────────────────────
function contenidoSimulado(tipo, tema) {
  const t = tema || (tipo === "informe" ? "Dato de prueba de la semana" : "Pieza de prueba del generador");
  if (tipo === "informe") {
    return {
      tema: t,
      titulo_corto: "informe prueba",
      slides: [
        { tipo: "portada", etiqueta: "Dato de la semana", titulo: "Un dato de prueba para comprobar el render", subtexto: "Contenido falso del modo simulado." },
        { tipo: "dato", etiqueta: "El número", cifra: "2,5 %", titulo: "Cifra inventada para probar la plantilla", subtexto: "Nada de esto es real.", fuente: "Dato de prueba", fecha_dato: "01/01/2026" },
        { tipo: "tabla", etiqueta: "En cifras", titulo: "Tres valores de ejemplo", filas: [{ concepto: "Concepto uno", valor: "1,0 %", fecha: "01/01/2026" }, { concepto: "Concepto dos", valor: "2,0 %", fecha: "01/01/2026" }, { concepto: "Concepto tres", valor: "3,0 %", fecha: "01/01/2026" }], fuente: "Dato de prueba", fecha_dato: "01/01/2026" },
        { tipo: "cierre", titulo: "Guárdalo para comparar la próxima semana", subtexto: "¿Qué dato te gustaría ver?", cta: "Guárdalo" },
      ],
      alt: ["Portada", "Cifra", "Tabla", "Cierre"],
      caption: "Este es un informe simulado para probar el flujo.\nTodas las cifras son inventadas.\nFuente: dato de prueba, 01/01/2026.\n¿Qué dato quieres ver la próxima semana?",
      hashtags: ["#finanzaspersonales", "#educacionfinanciera"],
    };
  }
  return {
    tema: t,
    titulo_corto: "post prueba",
    slides: [
      { tipo: "portada", etiqueta: "Prueba del generador", titulo: "Esto es un carrusel de prueba con un gancho largo para ver el ajuste", subtexto: "Contenido simulado, sin llamar a la API." },
      { tipo: "texto", etiqueta: "El problema", titulo: "Un título de texto normal", subtexto: "Subtexto de apoyo de una o dos líneas para ver cómo respira la plantilla." },
      { tipo: "lista", etiqueta: "Los pasos", titulo: "Tres cosas de ejemplo", puntos: ["Primer punto de la lista", "Segundo punto, algo más largo que el anterior", "Tercer punto"] },
      { tipo: "dato", etiqueta: "El número", cifra: "10.800 €", titulo: "Ejemplo ilustrativo, no un dato real", subtexto: "3 € al día durante 10 años, sin rentabilidad.", fuente: "Cálculo de ejemplo", fecha_dato: "01/01/2026" },
      { tipo: "comparar", etiqueta: "Dos personas", titulo: "Mismo sueldo, distinto hábito", izquierda: { titulo: "Ana", puntos: ["Ahorra primero", "Automático"] }, derecha: { titulo: "Luis", puntos: ["Ahorra si sobra", "Manual"] } },
      { tipo: "tabla", etiqueta: "En cifras", titulo: "Tabla de ejemplo", filas: [{ concepto: "Mes 1", valor: "50 €" }, { concepto: "Mes 12", valor: "600 €" }, { concepto: "Mes 24", valor: "1.200 €" }], fuente: "Cálculo de ejemplo", fecha_dato: "01/01/2026" },
      { tipo: "cierre", titulo: "Guárdalo para cuando empieces", subtexto: "¿Cuánto podrías automatizar este mes?", cta: "Guárdalo" },
    ],
    alt: ["Portada", "Texto", "Lista", "Dato", "Comparación", "Tabla", "Cierre"],
    caption: "Carrusel simulado para probar el generador.\nTodo lo que ves es contenido de prueba.\n¿Cuánto podrías automatizar este mes?",
    hashtags: ["#finanzaspersonales", "#ahorro", "#educacionfinanciera"],
  };
}

// ─── Utilidades ──────────────────────────────────────────────────────────
function extraerJSON(texto) {
  const a = texto.indexOf("{");
  const b = texto.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("La respuesta no contiene JSON");
  return JSON.parse(texto.slice(a, b + 1));
}

function normalizar(p, tipo) {
  if (!Array.isArray(p.slides) || p.slides.length === 0) throw new Error("La pieza no trae slides");
  p.slides = p.slides.slice(0, 10).map((s) => ({ ...s, tipo: TIPOS_SLIDE.includes(s.tipo) ? s.tipo : "texto" }));
  p.hashtags = (p.hashtags || []).map((h) => (String(h).startsWith("#") ? String(h) : `#${h}`)).slice(0, 5);
  p.tipo = tipo;
  return p;
}

// ─── Flujo completo ──────────────────────────────────────────────────────
export async function generarPieza({ tipo = "auto", tema, angulo, simulado = false } = {}) {
  let idxCal = -1;
  let origen = "tema indicado";
  if (!tema) {
    const cal = leerCalendario();
    idxCal = siguienteDelCalendario(cal);
    if (idxCal >= 0) {
      const t = cal.temas[idxCal];
      tema = t.tema;
      angulo = t.angulo;
      if (tipo === "auto" && t.tipo && t.tipo !== "auto") tipo = t.tipo;
      origen = "calendario";
    } else {
      origen = "propuesta de Claude (calendario vacío)";
    }
  }
  if (tipo === "auto") tipo = tipoAutomatico();
  if (!["post", "informe"].includes(tipo)) throw new Error(`Tipo no válido: ${tipo}`);

  let bruto, uso = null;
  if (simulado) {
    bruto = contenidoSimulado(tipo, tema);
  } else {
    const extra = tipo === "informe" && INFORME_WEB ? { tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }] } : {};
    const r = await llamar(promptPieza({ tipo, tema, angulo, evitar: tema ? null : yaHecho() }), { maxTokens: 6000, extra });
    uso = r.uso;
    try {
      bruto = extraerJSON(r.texto);
    } catch (e) {
      mkdirSync(COLA_DIR, { recursive: true });
      const f = join(COLA_DIR, `_error-${Date.now()}.txt`);
      writeFileSync(f, r.texto);
      throw new Error(`No se pudo leer la respuesta de Claude (${e.message}). Texto guardado en ${f}`);
    }
  }
  const pieza = normalizar(bruto, tipo);
  pieza.tema = pieza.tema || tema;

  const id = crearDir(pieza.titulo_corto || pieza.tema);
  const dir = dirDe(id);
  writeFileSync(join(dir, "pieza.json"), JSON.stringify(pieza, null, 2));
  const caption = `${pieza.caption.trim()}\n\n${pieza.hashtags.join(" ")}`;
  guardarCaption(id, caption);
  await renderizar(dir, pieza.slides, { informe: tipo === "informe", simulado });

  const ahora = new Date().toISOString();
  guardarMeta(id, {
    id,
    tipo,
    tema: pieza.tema,
    origen,
    estado: "borrador",
    simulado,
    modelo: simulado ? "simulado" : MODEL,
    slides: pieza.slides.length,
    creada: ahora,
    historial: [{ estado: "borrador", fecha: ahora, nota: `generada (${origen})` }],
    ...(uso && { consumo: sumarUso({}, uso, "generacion") }),
  });
  registro(`generada ${id} (${tipo}${simulado ? ", simulada" : ""}, origen: ${origen})`);

  let meta;
  try {
    meta = await verificar(id);
  } catch (e) {
    registro(`verificación fallida de ${id}: ${e.message}`);
    meta = leerMeta(id);
    meta.error_verificacion = e.message;
    guardarMeta(id, meta);
  }
  if (idxCal >= 0 && !simulado) marcarHecho(idxCal, id);
  return meta;
}
