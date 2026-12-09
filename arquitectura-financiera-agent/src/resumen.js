// Resumen diario por correo (🔵): publicado hoy, lo que sale mañana, comentarios, seguidores/alcance, alumnos nuevos y errores.
// Lo lanza el ciclo a partir de las 21:00 (una vez al día). `npm run resumen [-- --seco]` lo imprime sin enviar ni guardar estado.
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { COLA_DIR } from "./config.js";
import { listar, registro } from "./cola.js";
import { asuntoAF, correo, horaPrevista } from "./avisos.js";
import { diaLocal, guardarEstado, leerEstado } from "./estado.js";
import { alumnosNuevos } from "./finstreak.js";

const json = (f, defecto) => {
  try {
    return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : defecto;
  } catch {
    return defecto;
  }
};
const hora = (d) => d.toLocaleString("es-ES", { weekday: "long", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const tipo = (m) => ({ post: "Post", informe: "Informe", noticia: "Noticia", reel: "Reel" })[m.tipo] || m.tipo;

export function seccionesResumen(ahora = new Date()) {
  const hoy = diaLocal(ahora);
  const manana = diaLocal(new Date(ahora.getTime() + 864e5));
  const reales = listar().filter((m) => !m.simulado);

  const publicadas = [];
  for (const m of reales) {
    const ok = (m.publicacion?.intentos || []).filter((i) => i.modo === "real" && i.ok && diaLocal(new Date(i.fecha)) === hoy).pop();
    if (ok) publicadas.push(`- ${tipo(m)}: «${m.tema}»${ok.permalink ? ` ${ok.permalink}` : ""}`);
  }
  const sale = reales
    .map((m) => ({ m, h: horaPrevista(m) }))
    .filter((x) => x.h && ["borrador", "verificada", "aprobada"].includes(x.m.estado) && x.h > ahora && diaLocal(x.h) <= manana)
    .sort((a, b) => a.h - b.h)
    .map((x) => `- ${hora(x.h)}: ${tipo(x.m)} «${x.m.tema}»${x.m.bloqueada ? " (BLOQUEADA, no saldrá)" : ""}`);

  const coms = json(join(COLA_DIR, "comentarios-pendientes.json"), []).filter((c) => c.timestamp && diaLocal(new Date(c.timestamp)) === hoy);
  const comentarios = coms.slice(0, 8).map((c) => `- @${c.username || "?"}: ${String(c.text || "").replace(/\s+/g, " ").slice(0, 140)}`);

  const met = json(join(COLA_DIR, "metricas", `${hoy}.json`), null);
  const ayer = json(join(COLA_DIR, "metricas", `${diaLocal(new Date(ahora.getTime() - 864e5))}.json`), null);
  let metricas = "Sin lectura de métricas hoy.";
  if (met?.perfil) {
    const seg = met.perfil.followers_count;
    const dif = ayer?.perfil ? seg - ayer.perfil.followers_count : null;
    const reach = (met.insights_cuenta || []).find((x) => x.name === "reach")?.total_value?.value;
    metricas = `Seguidores: ${seg}${dif != null ? ` (${dif >= 0 ? "+" : ""}${dif} desde ayer)` : ""}${reach != null ? ` · Alcance (7 días): ${reach}` : ""}`;
  }

  const desde = ahora.getTime() - 864e5;
  const errores = [];
  const reg = join(COLA_DIR, "registro.log");
  if (existsSync(reg)) {
    for (const l of readFileSync(reg, "utf8").split("\n")) {
      const t = new Date(l.slice(0, 24)).getTime();
      if (t >= desde && /\berror\b|fallid|falló/i.test(l)) errores.push(`- ${l.slice(25, 200)}`);
    }
  }
  return { publicadas, sale, comentarios, ncoms: coms.length, metricas, errores: [...new Set(errores)].slice(-8) };
}

export async function enviarResumen({ seco = false, ahora = new Date() } = {}) {
  const s = seccionesResumen(ahora);
  const al = await alumnosNuevos(ahora);
  const alumnos = al.error ? `No disponible (${al.error}).` : al.primera ? `Total ${al.total}; desde mañana contaré los nuevos.` : `${al.nuevos} nuevo(s)${al.total != null ? ` (total ${al.total})` : ""}.`;
  const lista = (a, vacio) => (a.length ? a.join("\n") : vacio);
  const texto = [
    `Resumen del ${ahora.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })}`,
    `\nPUBLICADO HOY\n${lista(s.publicadas, "Nada hoy.")}`,
    `\nSALE PRONTO (puedes vetarlo en la cola)\n${lista(s.sale, "Nada programado para mañana.")}`,
    `\nCOMENTARIOS NUEVOS (${s.ncoms})\n${lista(s.comentarios, "Ninguno hoy.")}${s.ncoms > 8 ? `\n… y ${s.ncoms - 8} más en cola/comentarios-pendientes.json` : ""}`,
    `\nCUENTA\n${s.metricas}`,
    `\nALUMNOS NUEVOS EN FINSTREAK\n${alumnos}`,
    `\nERRORES (últimas 24 h)\n${lista(s.errores, "Ninguno.")}`,
  ].join("\n");
  const asunto = `Resumen del día ${String(ahora.getDate()).padStart(2, "0")}/${String(ahora.getMonth() + 1).padStart(2, "0")}`;
  if (seco) process.env.AVISOS_SECO = "1";
  const ok = await correo(asuntoAF("resumen", asunto), texto);
  registro(`resumen diario: correo=${ok}${seco ? " (seco)" : ""}`);
  if (!seco && ok) guardarEstado({ resumen_ultimo: diaLocal(ahora), ...(al.parche || {}) });
  return { ok, alumnos: al };
}

// Para el ciclo: a partir de las 21:00 y una vez al día. Sin SMTP no insiste (se marca para no repetir la tarea cada hora).
export async function resumenSiToca({ seco = false, ahora = new Date() } = {}) {
  if (ahora.getHours() < 21) return { accion: "no_toca", motivo: "antes de las 21:00" };
  if (leerEstado().resumen_ultimo === diaLocal(ahora)) return { accion: "no_toca", motivo: "ya enviado hoy" };
  if (seco) return { accion: "lo_enviaría" };
  if (!process.env.AVISOS_SMTP_HOST) {
    guardarEstado({ resumen_ultimo: diaLocal(ahora) });
    registro("resumen diario omitido: sin AVISOS_SMTP_HOST");
    return { accion: "omitido", motivo: "sin SMTP" };
  }
  const r = await enviarResumen({ ahora });
  return { accion: r.ok ? "enviado" : "fallido" };
}
