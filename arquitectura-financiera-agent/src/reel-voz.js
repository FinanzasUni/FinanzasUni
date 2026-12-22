// Reels con la voz de Diego (decisión de Diego, 2026-12-20): el ciclo ya no genera carruseles ni reels con voz IA.
// Flujo por pieza: generar guion + plano a plano (estilo v2) con antelación -> verificar -> correo a Diego con el guion
// (estado «esperando-voz») -> Diego graba y deja el audio en Descargas (o lo manda por WhatsApp al PC) -> el ciclo lo
// reconoce, lo limpia, lo trocea por plano y monta el vídeo (estado «verificada») -> Diego aprueba -> sale a su hora.
// Configuración: calendario.json -> reel_ciclo.voz (ver cfgVoz). Comandos: npm run reel-voz -- generar|montar|paso.
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync, copyFileSync } from "fs";
import { join, extname, resolve, basename } from "path";
import { execFileSync } from "child_process";
import { CALENDARIO, REELS_DIR, PYTHON_VOZ } from "./config.js";
import { MODEL, llamar } from "./claude.js";
import { crearDir, dirDe, guardarMeta, leerMeta, guardarCaption, leerCaption, listar, registro, hoyLocal, cambiarEstado } from "./cola.js";
import { leerCalendario, agendaTemas, marcarHechoTema, temasYaHechos } from "./generar.js";
import { verificarTexto, sumarUso } from "./verificar.js";
import { avisar } from "./avisos.js";
import { leerEstado, guardarEstado, primeraVezHoy } from "./estado.js";
import { validarV2 } from "../reels/src/v2-lib.js";

const MAX_SEG = 75;
const EXT_AUDIO = [".mp4", ".m4a", ".opus", ".ogg", ".mp3", ".wav", ".aac"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export function cfgVoz() {
  let c = {};
  try {
    if (existsSync(CALENDARIO)) c = JSON.parse(readFileSync(CALENDARIO, "utf8")).reel_ciclo?.voz || {};
  } catch {}
  return {
    activo: c.activo !== false,
    dias_salida: Array.isArray(c.dias_salida) ? c.dias_salida : [2, 4], // martes y jueves
    hora: c.hora || "14:00",
    antelacion_dias: Number.isFinite(c.antelacion_dias) ? c.antelacion_dias : 2,
    aviso_hora: Number.isFinite(c.aviso_hora) ? c.aviso_hora : 10, // el día de salida, a partir de esta hora, aviso urgente si falta la voz
    carpeta_audios: process.env.VOZ_CARPETA || c.carpeta_audios || join(process.env.USERPROFILE || "", "Downloads"),
    pausas: Array.isArray(c.pausas) ? c.pausas : [], // [{desde, hasta}] en AAAA-MM-DD: no se generan reels para esas fechas
    antelaciones: Array.isArray(c.antelaciones) ? c.antelaciones : [], // [{desde, hasta, dias}]: antelación distinta para salidas en ese periodo (exámenes)
  };
}

// Días de antelación del guion para una fecha de salida (la de su periodo especial, si cae en uno).
export function antelacionPara(fecha, cfg = cfgVoz()) {
  const p = cfg.antelaciones.find((a) => a.desde <= fecha && fecha <= a.hasta && Number.isFinite(a.dias));
  return p ? p.dias : cfg.antelacion_dias;
}

const fechaStr = (d) => d.toLocaleDateString("sv-SE");
const diaTxt = (f) => {
  const d = new Date(`${f}T12:00:00`);
  return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
};
const enPausa = (f, cfg) => cfg.pausas.some((p) => p.desde <= f && f <= p.hasta);
const viva = (m) => !["rechazada", "descartada"].includes(m.estado);

// Fechas de salida (1..antelación días vista) que aún no tienen pieza.
export function salidasSinPieza({ cfg = cfgVoz(), ahora = new Date(), piezas = listar() } = {}) {
  const ocupadas = new Set(piezas.filter((m) => !m.simulado && viva(m) && m.salida_dia).map((m) => m.salida_dia));
  const out = [];
  const max = Math.max(cfg.antelacion_dias, ...cfg.antelaciones.map((a) => a.dias || 0));
  for (let i = 1; i <= max; i++) {
    const d = new Date(ahora);
    d.setDate(d.getDate() + i);
    const f = fechaStr(d);
    if (i <= antelacionPara(f, cfg) && cfg.dias_salida.includes(d.getDay()) && !ocupadas.has(f) && !enPausa(f, cfg)) out.push(f);
  }
  return out;
}

// Tema del calendario para esa fecha (el jueves, preferentemente la serie «El mapa del dinero»).
// Si el plan de grabación del lunes ya reservó un tema para esa fecha (reel_voz_fecha), manda ese; los reservados para otra fecha no se tocan.
export function elegirTemaReel(fecha, { excluir = new Set() } = {}) {
  const todos = agendaTemas(leerCalendario(), { sinReels: true, sinNoticias: true }).filter(
    (x) => (!x.item.fecha || x.item.fecha <= fecha) && (!x.item.reel_voz_fecha || x.item.reel_voz_fecha === fecha) && !excluir.has(`${x.lista}:${x.idx}`)
  );
  if (!todos.length) return null;
  const reservado = todos.find((x) => x.item.reel_voz_fecha === fecha);
  if (reservado) return reservado;
  const jueves = new Date(`${fecha}T12:00:00`).getDay() === 4;
  const esTesis = (x) => /mapa del dinero|^la tesis/i.test(x.item.tema || "");
  return (jueves && todos.find(esTesis)) || todos.find((x) => !esTesis(x)) || todos[0];
}

function promptReelVoz({ tema, angulo, fecha, evitar, problemas }) {
  const ejemplo = readFileSync(join(REELS_DIR, "ejemplos", "reel-voz-ejemplo.json"), "utf8");
  return `Escribe un reel de Instagram de Arquitectura Financiera que Diego grabará con SU voz (solo voz, sin cara). Sale el ${diaTxt(fecha)}.
${tema ? `Tema: «${tema}».${angulo ? ` Ángulo y notas: ${angulo}` : ""}` : `Propón tú el tema: uno útil para jóvenes de 16-28 años en España que no repita estos: ${evitar.slice(0, 40).join(" | ")}.`}
${new Date(`${fecha}T12:00:00`).getDay() === 4 ? "Es jueves: si encaja, forma parte de la serie «El mapa del dinero» (qué sostiene a cada activo, sin decir si comprar)." : ""}

Formato: un JSON de plano a plano igual que este ejemplo (mismo esquema y mismos tipos de plano):
${ejemplo}

Reglas:
- 10-14 planos, 90-120 palabras habladas en total (35-50 s). Cada plano tiene "voz": UNA frase corta que Diego dice (se corta su grabación por esas frases). Las cifras en la voz, escritas en letra («setenta y dos», «dos mil siete»); en pantalla, en número.
- Gancho en el plano 1 (pregunta o afirmación fuerte, sin alarmismo). Cierre con "tipo": "cierre" (cta «Guárdalo», cita = nombre de la serie, aviso con «Educación, no recomendación» y «Imágenes de archivo ilustrativas»). Una pregunta para comentarios antes del cierre.
- Tipos de plano permitidos: slam, texto, numero, contador, linea, barras, foco, botones (opciones solo con números cortos «1», «2», «3»), cierre. Campos obligatorios: los del ejemplo.
- Cada cifra con fuente y fecha en pantalla ("fuente" o "etiqueta"); solo datos que puedas sostener con fuente oficial o cálculo propio explicado. Rentabilidades siempre «de ejemplo». Nada de recomendaciones, predicciones ni promesas (CNMV). Sin «compra», «vende», «invierte en».
- "clip": {"q": [2 consultas de 1-2 palabras en inglés], "fondo": gradiente|particulas|cuadricula|velas}. Nada de personas, caras, logos, pantallas de bancos o brokers ni temas festivos. "politico": true en planos de bancos centrales, tipos, impuestos, Estado, aranceles o elecciones (ahí solo skylines o abstractos).
- Raíz: "version": 2, "formato": "reel", "ejemplo": false, "voz_ia": false, "episodio": 0, "serie": nombre corto de la serie («Dato de la semana», «El mapa del dinero · N», «Tu dinero, día a día»…), "planos": [...].
${problemas?.length ? `\nLa versión anterior tenía estos problemas; corrígelos todos:\n- ${problemas.join("\n- ")}\n` : ""}
Responde SOLO con JSON, sin markdown: {"tema": "...", "plan": {...}, "caption": "texto del post de Instagram: gancho, desarrollo breve con cifras, fuentes con fecha, aviso «Esto es educación, no una recomendación», pregunta, 5 hashtags al final"}`;
}

function extraer(texto) {
  return JSON.parse(texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1));
}

export function textoParaVerificar(plan, caption) {
  const pant = plan.planos.map((p) => [p.texto, p.sub, p.etiqueta, p.fuente, p.titulo, p.pie, p.aviso, p.cita].filter(Boolean).join(" · ")).filter(Boolean);
  return `GUION HABLADO (voz de Diego):\n${plan.planos.filter((p) => p.voz).map((p) => p.voz).join("\n")}\n\nTEXTO EN PANTALLA:\n${pant.join("\n")}\n\nCAPTION:\n${caption}`;
}

export function guionParaGrabar(plan, fecha) {
  return [
    `GUION PARA GRABAR · ${plan.serie} · sale el ${diaTxt(fecha)}`,
    "Solo voz, una toma, tono de contárselo a un amigo. Cada línea = un plano: medio segundo de pausa al final.",
    "Si te equivocas, repite la línea entera. Puedes cambiar alguna palabra, pero NO las cifras.",
    "Cuando lo tengas: déjalo en Descargas (o mándalo por WhatsApp al PC). El ciclo lo reconoce solo y te avisa al montarlo.",
    "",
    ...plan.planos.filter((p) => p.voz).map((p) => `  ${p.voz}`),
  ].join("\n");
}

const aplazadaHasta = (fecha, hora) => new Date(`${fecha}T${hora}:00`).toISOString();

// Crea la pieza en la cola (estado «esperando-voz») y manda el guion a Diego. prueba = no escribe en la cola ni en el calendario.
export async function generarReelVoz({ fecha, tema, angulo, simulado = false, prueba = false } = {}) {
  const cfg = cfgVoz();
  fecha = fecha || salidasSinPieza({ cfg })[0];
  if (!fecha) throw new Error("No hay ninguna fecha de salida libre en los próximos días (usa --fecha AAAA-MM-DD).");
  let sel = null;
  let origen = "tema indicado";
  if (!tema) {
    sel = elegirTemaReel(fecha);
    if (sel) ({ tema, angulo } = sel.item), (origen = "calendario");
    else origen = "propuesta de Claude (calendario sin temas para esa fecha)";
  }
  const evitar = (() => {
    const h = temasYaHechos();
    return [...h.cola, ...h.calendario, ...h.wiki];
  })();

  let plan, caption, ver, uso = {};
  for (let intento = 0; intento < 3; intento++) {
    let errores = [];
    if (simulado) {
      plan = JSON.parse(readFileSync(join(REELS_DIR, "ejemplos", "reel-voz-ejemplo.json"), "utf8"));
      caption = "Pieza simulada (prueba del flujo de reels con voz).\n\n#prueba";
      tema = tema || "Prueba: la regla del 72";
    } else {
      const r = await llamar(promptReelVoz({ tema, angulo, fecha, evitar, problemas: ver?.problemas || errores }), { maxTokens: 8000 });
      uso = sumarUso(uso, r.uso, intento ? "regeneracion" : "generacion");
      try {
        const j = extraer(r.texto);
        plan = j.plan;
        caption = j.caption || "";
        tema = tema || j.tema;
      } catch (e) {
        registro(`reel-voz: respuesta ilegible (${e.message}); se repite`);
        continue;
      }
    }
    Object.assign(plan, { version: 2, formato: "reel", ejemplo: false, voz_ia: false, episodio: 0 });
    const v = validarV2(plan);
    if (v.err.length) {
      registro(`reel-voz: plan no válido (${v.err.slice(0, 3).join("; ")})`);
      ver = { ok: false, problemas: v.err };
      if (simulado) throw new Error("El ejemplo no valida: " + v.err.join("; "));
      continue;
    }
    ver = await verificarTexto(textoParaVerificar(plan, caption), { tipo: "guion de reel", simulado });
    if (ver.uso) uso = sumarUso(uso, ver.uso, "verificacion");
    if (ver.ok) break;
    registro(`reel-voz: verificación con problemas (${ver.problemas.slice(0, 2).join("; ")}); se regenera`);
  }
  if (!plan || !ver) throw new Error("Claude no devolvió un reel válido tras 3 intentos.");
  const ok = ver.ok === true;

  if (prueba) return { prueba: true, fecha, tema, plan, caption, verificacion: ver };

  const id = crearDir(`reel-${tema}`.slice(0, 60));
  const dir = dirDe(id);
  writeFileSync(join(dir, "pieza.json"), JSON.stringify(plan, null, 1));
  writeFileSync(join(dir, "guion-voz.json"), JSON.stringify({ bloques: plan.planos.filter((p) => p.voz).map((p) => ({ clave: p.id, texto: p.voz })) }, null, 1));
  writeFileSync(join(dir, "guion-para-grabar.txt"), guionParaGrabar(plan, fecha));
  guardarCaption(id, caption);
  const ahora = new Date().toISOString();
  const estado = ok ? "esperando-voz" : "borrador";
  const meta = {
    id,
    tipo: "reel",
    formato: "voz",
    subtipo: "reel-voz",
    tema,
    origen,
    estado,
    bloqueada: !ok,
    simulado,
    modelo: simulado ? "simulado" : MODEL,
    slides: 0,
    etiqueta_ia: false,
    salida_dia: fecha,
    aplazada_hasta: aplazadaHasta(fecha, cfg.hora),
    creada: ahora,
    verificacion: { fecha: ahora, ok, simulada: simulado, problemas: ver.problemas || [], avisos: ver.avisos || [] },
    historial: [{ estado, fecha: ahora, nota: `guion generado (${origen})${ok ? "; esperando la grabación de Diego" : "; BLOQUEADO por la verificación"}` }],
    ...(Object.keys(uso).length && { consumo: uso }),
  };
  guardarMeta(id, meta);
  if (sel && !simulado) marcarHechoTema(sel, id);
  registro(`reel-voz: generado ${id} para el ${fecha} [${estado}]`);
  const guion = readFileSync(join(dir, "guion-para-grabar.txt"), "utf8");
  await avisar(
    meta,
    ok ? `Graba el reel del ${diaTxt(fecha)}` : `Reel del ${diaTxt(fecha)} BLOQUEADO`,
    ok ? `«${tema}». Sale el ${diaTxt(fecha)} a las ${cfg.hora} si lo grabas y lo apruebas.\n\n${guion}` : `«${tema}» no pasa la verificación: ${meta.verificacion.problemas.slice(0, 3).join("; ")}. Corrígelo antes de grabar.`,
    { nivel: ok ? "info" : "urgente" }
  );
  return meta;
}

// ─── Grabaciones ───
const normal = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zñ0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2);
function parecido(texto, plan) {
  const ref = new Set(normal(plan.planos.filter((p) => p.voz).slice(0, 3).map((p) => p.voz).join(" ")));
  const w = normal(texto);
  if (!w.length || !ref.size) return 0;
  return w.filter((x) => ref.has(x)).length / Math.min(w.length, ref.size);
}

export function audiosNuevos({ cfg = cfgVoz(), desde } = {}) {
  if (!existsSync(cfg.carpeta_audios)) return [];
  const vistos = new Set(leerEstado().voz_vistos || []);
  return readdirSync(cfg.carpeta_audios)
    .filter((f) => EXT_AUDIO.includes(extname(f).toLowerCase()))
    .map((f) => {
      const ruta = join(cfg.carpeta_audios, f);
      const s = statSync(ruta);
      return { ruta, clave: `${f}|${s.size}|${s.mtimeMs}`, mtime: s.mtimeMs, size: s.size };
    })
    .filter((a) => !vistos.has(a.clave) && a.size < 60e6 && (!desde || a.mtime >= desde));
}

function identificar(rutas) {
  const out = execFileSync(PYTHON_VOZ, [join(REELS_DIR, "scripts", "identificar_voz.py"), ...rutas], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" }, maxBuffer: 1e7 });
  return JSON.parse(out.slice(out.indexOf("["), out.lastIndexOf("]") + 1));
}

// Limpia la grabación, la trocea por plano y monta el vídeo. Deja la pieza en «verificada» para que Diego la apruebe.
export async function montarReelVoz(id, audio) {
  const dir = dirDe(id);
  const meta = leerMeta(id);
  const plan = JSON.parse(readFileSync(join(dir, "pieza.json"), "utf8"));
  const voz = join(dir, `voz${extname(audio).toLowerCase() || ".mp4"}`);
  copyFileSync(audio, voz);
  const env = { ...process.env, PYTHONIOENCODING: "utf-8" };
  const py = (args) => execFileSync(PYTHON_VOZ, args, { cwd: REELS_DIR, encoding: "utf8", env, maxBuffer: 5e7 });
  py([join(REELS_DIR, "scripts", "voz_propia.py"), voz, join(dir, "guion-voz.json"), join(dir, "voz"), "--modelo", "medium"]);
  const vj = JSON.parse(readFileSync(join(dir, "voz", "voz.json"), "utf8"));
  py([join(REELS_DIR, "scripts", "voz_segmentos.py"), join(dir, "voz"), join(dir, "guion-voz.json"), join(dir, "voz", "manifest.json")]);
  execFileSync(process.execPath, [join(REELS_DIR, "render-semanal-v2.mjs"), join(dir, "pieza.json"), join(dir, "video.mp4"), `--manifest=${join(dir, "voz", "manifest.json")}`], { cwd: REELS_DIR, encoding: "utf8", env, maxBuffer: 5e7 });
  const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", join(dir, "video.mp4")], { encoding: "utf8" }));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "0.9", "-i", join(dir, "video.mp4"), "-frames:v", "1", "-q:v", "2", join(dir, "portada.jpg")]);
  let caption = leerCaption(id);
  if (existsSync(join(dir, "creditos.txt")) && !/Vídeos: Pixabay/.test(caption)) {
    const l = caption.trimEnd().split("\n");
    const tags = /^#/.test(l[l.length - 1]) ? l.pop() : "";
    caption = `${l.join("\n").trimEnd()}\n\nVídeos: Pixabay.${tags ? `\n\n${tags}` : ""}\n`;
    guardarCaption(id, caption);
  }
  const ahora = new Date().toISOString();
  const largo = dur > MAX_SEG + 0.5;
  Object.assign(meta, {
    estado: largo ? "borrador" : "verificada",
    bloqueada: largo || meta.bloqueada,
    duracion: Math.round(dur * 10) / 10,
    reel: { duracion: Math.round(dur * 10) / 10, motor_voz: "voz de Diego (grabada)", voz: "Diego", musica: "lecho sintético propio (sin derechos)", plantilla_remotion: "reels/render-semanal-v2.mjs" },
    grabacion: { archivo: basename(audio), cobertura: vj.cobertura, montada: ahora },
  });
  meta.historial = [...(meta.historial || []), { estado: meta.estado, fecha: ahora, nota: largo ? `montado pero dura ${dur.toFixed(1)} s (> ${MAX_SEG})` : `montado con la voz de Diego (${dur.toFixed(1)} s, cobertura del guion ${vj.cobertura})` }];
  guardarMeta(id, meta);
  registro(`reel-voz: montado ${id} con ${basename(audio)} (${dur.toFixed(1)} s, cobertura ${vj.cobertura})`);
  const aviso = vj.cobertura < 0.6 ? ` Ojo: solo el ${Math.round(vj.cobertura * 100)} % de lo grabado coincide con el guion; revisa los subtítulos.` : "";
  await avisar(meta, `Reel montado: apruébalo (${diaTxt(meta.salida_dia)})`, largo ? `«${meta.tema}» dura ${dur.toFixed(1)} s: pasa del tope de ${MAX_SEG} s. Hay que acortarlo.` : `«${meta.tema}» ya tiene tu voz (${dur.toFixed(1)} s). Míralo y apruébalo para que salga el ${diaTxt(meta.salida_dia)} a las ${cfgVoz().hora}.${aviso}`, { nivel: largo ? "urgente" : "info" });
  return meta;
}

// Recoge audios nuevos de la carpeta y los asigna a las piezas que esperan voz.
export async function recogerVoces({ seco = false } = {}) {
  const esperando = listar().filter((m) => m.estado === "esperando-voz");
  if (!esperando.length) return "ninguna pieza espera voz";
  const desde = Math.min(...esperando.map((m) => new Date(m.creada).getTime())) - 36e5;
  const nuevos = audiosNuevos({ desde });
  if (!nuevos.length) return `${esperando.length} pieza(s) esperando voz; sin audios nuevos`;
  if (seco) return `identificaría ${nuevos.length} audio(s) para ${esperando.length} pieza(s)`;
  const ids = identificar(nuevos.map((a) => a.ruta));
  const planes = Object.fromEntries(esperando.map((m) => [m.id, JSON.parse(readFileSync(join(dirDe(m.id), "pieza.json"), "utf8"))]));
  const hechos = [];
  const usados = new Set();
  for (const a of ids) {
    let mejor = null;
    for (const m of esperando) {
      if (usados.has(m.id)) continue;
      const s = parecido(a.texto, planes[m.id]);
      if (!mejor || s > mejor.s) mejor = { id: m.id, s };
    }
    if (mejor && mejor.s >= 0.4) {
      usados.add(mejor.id);
      try {
        await montarReelVoz(mejor.id, a.archivo);
        hechos.push(`${basename(a.archivo)} → ${mejor.id}`);
      } catch (e) {
        registro(`reel-voz: error al montar ${mejor.id}: ${e.message.slice(0, 300)}`);
        hechos.push(`${basename(a.archivo)} → ${mejor.id}: ERROR`);
        await avisar(leerMeta(mejor.id), "No pude montar tu grabación", `${basename(a.archivo)} para «${leerMeta(mejor.id).tema}»: ${e.message.slice(0, 200)}`);
      }
    }
  }
  // Todos los audios mirados quedan como vistos (los que no encajan con ninguna pieza no se vuelven a transcribir)
  const est = leerEstado();
  guardarEstado({ voz_vistos: [...(est.voz_vistos || []), ...nuevos.map((a) => a.clave)].slice(-300) });
  return hechos.length ? hechos.join("; ") : `${nuevos.length} audio(s) nuevos sin relación con las piezas en espera`;
}

// Paso del ciclo: generar con antelación, recoger grabaciones y avisar o caducar lo que no llegó a tiempo.
export async function pasoReelVoz({ seco = false } = {}) {
  const cfg = cfgVoz();
  const res = {};
  const libres = salidasSinPieza({ cfg });
  if (libres.length) {
    if (seco) res.generar = `generaría el reel del ${libres[0]}`;
    else {
      const m = await generarReelVoz({ fecha: libres[0] });
      res.generar = `${m.id} para el ${libres[0]} [${m.estado}]`;
    }
  } else res.generar = "sin fechas libres";
  try {
    res.voces = await recogerVoces({ seco });
  } catch (e) {
    res.voces = `error ${e.message.slice(0, 200)}`;
  }
  const hoy = hoyLocal();
  for (const m of listar().filter((x) => x.estado === "esperando-voz" && !x.simulado)) {
    if (m.salida_dia < hoy) {
      if (!seco) cambiarEstado(m.id, "descartada", "no llegó la grabación a tiempo");
      res[m.id] = "caducada (sin grabación)";
    } else if (m.salida_dia === hoy && new Date().getHours() >= cfg.aviso_hora && !seco && primeraVezHoy(`voz-${m.id}`)) {
      await avisar(m, "Falta tu grabación de hoy", `«${m.tema}» sale hoy a las ${cfg.hora} y aún no tengo tu audio. Si no llega, hoy no se publica nada.`);
      res[m.id] = "aviso urgente";
    }
  }
  return res;
}
