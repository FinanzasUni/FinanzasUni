// Calendario de grabación (decisión de Diego, 2026-12-20): cada lunes se prepara la semana que empieza 14 días después,
// para que Diego sepa qué días graba y el ciclo tenga margen para montar y producir.
// - Reels con voz (martes y jueves, reel_ciclo.voz): reserva el tema en calendario.json (campo reel_voz_fecha) para que
//   generarReelVoz use ese mismo tema; el guion llega antelacion_dias antes (o la de reel_ciclo.voz.antelaciones) y se propone grabar el primer domingo hasta la víspera (con el Semanal) o, si no hay, el día del guion.
// - Semanal de noticias (domingo): se graba el mismo domingo, con el guion que se prepara esa mañana.
// Salida: Marca personal/output/calendario-grabacion/semana-AAAA-MM-DD.md + .ics, correo a Diego. Estado: plan_grabacion_semana.
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { CALENDARIO, REPO } from "./config.js";
import { cfgVoz, elegirTemaReel, antelacionPara } from "./reel-voz.js";
import { leerCalendario, agendaTemas } from "./generar.js";
import { listar, registro } from "./cola.js";
import { leerEstado, guardarEstado } from "./estado.js";
import { avisar } from "./avisos.js";

const SALIDA = join(REPO, "output", "calendario-grabacion");
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const f = (d) => d.toLocaleDateString("sv-SE");
const mas = (fecha, n) => {
  const d = new Date(`${fecha}T12:00:00`);
  d.setDate(d.getDate() + n);
  return f(d);
};
const txt = (fecha) => {
  const d = new Date(`${fecha}T12:00:00`);
  return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
};
const lunesDe = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return f(x);
};

// Semana objetivo por defecto: la que empieza dos lunes después del lunes de esta semana.
export const semanaObjetivo = (hoy = new Date()) => mas(lunesDe(hoy), 14);

function siguienteEpisodio(domingo) {
  const eps = listar()
    .filter((m) => !m.simulado && /semanal-ep(\d+)/.test(m.id))
    .map((m) => ({ n: Number(m.id.match(/semanal-ep(\d+)/)[1]), dia: m.id.slice(0, 10) }))
    .sort((a, b) => b.n - a.n);
  if (!eps.length) return null;
  const semanas = Math.round((new Date(`${domingo}T12:00:00`) - new Date(`${eps[0].dia}T12:00:00`)) / (7 * 864e5));
  return semanas > 0 ? eps[0].n + semanas : null;
}

// Construye el plan; si reservar, apunta en calendario.json el tema elegido para cada fecha.
export function planSemana(lunes, { reservar = false } = {}) {
  const cfg = cfgVoz();
  const piezas = listar().filter((m) => !m.simulado && !["rechazada", "descartada"].includes(m.estado));
  const enPausa = (x) => cfg.pausas.some((p) => p.desde <= x && x <= p.hasta);
  const items = [];
  const usados = new Set();
  let deReserva = 0; // temas de la reserva de los jueves usados en esta semana (para la vista en seco)
  for (let i = 0; i < 7; i++) {
    const dia = mas(lunes, i);
    const dow = new Date(`${dia}T12:00:00`).getDay();
    if (cfg.activo && cfg.dias_salida.includes(dow)) {
      if (enPausa(dia)) {
        items.push({ tipo: "pausa", salida: dia });
        continue;
      }
      const ya = piezas.find((m) => m.salida_dia === dia || (m.aplazada_hasta && f(new Date(m.aplazada_hasta)) === dia));
      // Jueves sin tema de la serie disponible: entra en el calendario el siguiente de la reserva (de uno en uno, Diego 2026-12-20).
      let previo = null;
      if (!ya && dow === 4) {
        const esTesis = (x) => /mapa del dinero|^la tesis/i.test(x.item.tema || "");
        const hay = agendaTemas(leerCalendario(), { sinReels: true, sinNoticias: true }).some(
          (x) => esTesis(x) && (!x.item.fecha || x.item.fecha <= dia) && (!x.item.reel_voz_fecha || x.item.reel_voz_fecha === dia) && !usados.has(`${x.lista}:${x.idx}`)
        );
        const cal = leerCalendario();
        const reserva = cal.reel_ciclo?.voz?.reserva_jueves || [];
        if (!hay && reserva.length > deReserva) {
          if (reservar) {
            const t = reserva.shift();
            cal.temas.push({ tema: t.tema, tipo: "post", angulo: t.angulo, fecha: dia, estado: "pendiente", origen: "reserva_jueves" });
            writeFileSync(CALENDARIO, JSON.stringify(cal, null, 2));
            registro(`plan de grabación: entra en el calendario «${t.tema}» para el ${dia} (quedan ${reserva.length} en reserva)`);
          } else previo = reserva[deReserva++];
        }
      }
      const sel = ya || previo ? null : elegirTemaReel(dia, { excluir: usados });
      if (sel) usados.add(`${sel.lista}:${sel.idx}`);
      const tema = ya ? ya.tema : previo ? previo.tema : sel?.item.tema || null;
      if (reservar && sel && !sel.item.reel_voz_fecha) {
        const cal = leerCalendario();
        cal[sel.lista][sel.idx].reel_voz_fecha = dia;
        writeFileSync(CALENDARIO, JSON.stringify(cal, null, 2));
      }
      // Ya grabado y montado: no hay que grabar nada, solo se informa.
      if (ya && ya.estado !== "esperando-voz") {
        items.push({ tipo: "hecho", salida: dia, hora: cfg.hora, tema, ya: `${ya.id} (${ya.estado})` });
        continue;
      }
      items.push({
        tipo: "reel",
        salida: dia,
        hora: cfg.hora,
        tema,
        ya: ya ? `${ya.id} (${ya.estado})` : null,
        guion: mas(dia, -antelacionPara(dia, cfg)),
        limite: mas(dia, -1),
      });
      // Día propuesto para grabar: el primer domingo entre la llegada del guion y el límite (se agrupa con el Semanal); si no hay, el día del guion.
      const it = items[items.length - 1];
      it.grabar = it.guion;
      for (let x = it.guion; x <= it.limite; x = mas(x, 1)) if (new Date(`${x}T12:00:00`).getDay() === 0) { it.grabar = x; break; }
    }
    if (dow === 0) items.push({ tipo: "semanal", salida: dia, episodio: siguienteEpisodio(dia), guion: dia, limite: dia, grabar: dia });
  }
  return items;
}

export function textoPlan(lunes, items) {
  const dom = mas(lunes, 6);
  const L = [`CALENDARIO DE GRABACIÓN · semana del ${txt(lunes)} al ${txt(dom)}`, ""];
  const graba = items.filter((x) => ["reel", "semanal"].includes(x.tipo)).sort((a, b) => a.grabar.localeCompare(b.grabar) || (a.tipo === "semanal" ? -1 : 1));
  if (!graba.length) L.push("Esta semana no te toca grabar nada.");
  for (const x of graba) {
    if (x.tipo === "reel")
      L.push(
        `🎙️ ${txt(x.grabar)} · grabar el reel del ${txt(x.salida)} (${x.hora})`,
        `   Tema: ${x.tema ? `«${x.tema}»` : "lo propone Claude al escribir el guion (el calendario no tiene tema libre)"}`,
        `   Guion: te llega por correo el ${txt(x.guion)}. Graba como muy tarde el ${txt(x.limite)}; el día de salida a las 10:00 es el último aviso.`,
        ...(x.ya ? [`   Ya está en la cola: ${x.ya}`] : []),
        ""
      );
    else
      L.push(
        `📰 ${txt(x.salida)} · Semanal de noticias${x.episodio ? ` Ep. ${x.episodio}` : ""} (sale el mismo domingo)`,
        "   Guion: el domingo por la mañana, en sesión con Claude, con las noticias de la semana. Grabar ese mismo día.",
        ""
      );
  }
  const hechos = items.filter((x) => x.tipo === "hecho");
  if (hechos.length) L.push(`✅ Ya grabado y en cola: ${hechos.map((x) => `${txt(x.salida)} «${x.tema}» (${x.ya})`).join("; ")}`, "");
  const pausas = items.filter((x) => x.tipo === "pausa");
  if (pausas.length) L.push(`⏸️ En pausa (sin reel): ${pausas.map((x) => txt(x.salida)).join(", ")}`, "");
  const n = graba.length;
  L.push(`Total: ${n} ${n === 1 ? "grabación" : "grabaciones"} (~10 min cada una). Los temas quedan reservados en el calendario; si quieres cambiar alguno, dímelo antes de que llegue el guion.`);
  return L.join("\n");
}

function ics(items) {
  const ev = items
    .filter((x) => ["reel", "semanal"].includes(x.tipo))
    .map((x) => {
      const d = x.grabar.replace(/-/g, "");
      const fin = mas(x.grabar, 1).replace(/-/g, "");
      const resumen = x.tipo === "reel" ? `🎙️ Grabar reel del ${txt(x.salida)}: ${x.tema || "tema por definir"}` : `📰 Grabar Semanal${x.episodio ? ` Ep. ${x.episodio}` : ""}`;
      const desc = x.tipo === "reel" ? `Sale el ${txt(x.salida)} a las ${x.hora}. Graba como muy tarde el ${txt(x.limite)}. Deja el audio en Descargas.` : "Guion el domingo por la mañana con Claude.";
      return ["BEGIN:VEVENT", `UID:af-grabar-${x.tipo}-${x.salida}@arquitecturafinanciera`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${fin}`, `SUMMARY:${resumen.replace(/[,;]/g, "\\$&")}`, `DESCRIPTION:${desc.replace(/[,;]/g, "\\$&")}`, "END:VEVENT"].join("\r\n");
    });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Arquitectura Financiera//Grabaciones//ES", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n");
}

// Genera, guarda y envía el plan. seco = solo lo devuelve (no reserva, no guarda, no envía).
export async function generarPlanGrabacion({ lunes = semanaObjetivo(), seco = false } = {}) {
  const items = planSemana(lunes, { reservar: !seco });
  const texto = textoPlan(lunes, items);
  if (seco) return { lunes, items, texto };
  mkdirSync(SALIDA, { recursive: true });
  const md = join(SALIDA, `semana-${lunes}.md`);
  const ic = join(SALIDA, `semana-${lunes}.ics`);
  writeFileSync(md, `# ${texto.split("\n")[0]}\n\n${texto.split("\n").slice(2).join("\n")}\n`);
  writeFileSync(ic, ics(items));
  await avisar({ id: `plan-${lunes}` }, `Calendario de grabación: semana del ${txt(lunes)}`, `${texto}\n\nAdjunto el .ics para añadirlo a tu calendario.`, {
    nivel: "info",
    adjuntos: [{ filename: `grabaciones-${lunes}.ics`, path: ic }],
  });
  registro(`plan de grabación de la semana ${lunes}: ${items.filter((x) => ["reel", "semanal"].includes(x.tipo)).length} grabaciones`);
  return { lunes, items, texto, md, ics: ic };
}

// Paso del ciclo: una vez por semana (primera pasada desde el lunes 08:00).
export async function pasoPlanGrabacion({ seco = false, ahora = new Date() } = {}) {
  const lunes = semanaObjetivo(ahora);
  if (leerEstado().plan_grabacion_semana === lunes) return `ya enviado (semana ${lunes})`;
  if (ahora.getDay() === 1 && ahora.getHours() < 8) return "antes de las 08:00";
  if (seco) return `enviaría el calendario de la semana ${lunes}`;
  const r = await generarPlanGrabacion({ lunes });
  guardarEstado({ plan_grabacion_semana: lunes });
  return `enviado: semana ${lunes} (${r.items.filter((x) => ["reel", "semanal"].includes(x.tipo)).length} grabaciones)`;
}
