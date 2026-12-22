// Ciclo único e idempotente (seguro cada hora): token → publicar → autocorregir bloqueadas → generar si toca → métricas (1 vez al día).
// Salvaguardas fijas: lo BLOQUEADO nunca sale · como mucho 1 publicación al día · solo API oficial · respuestas = borradores · cero mensajes directos.
import { writeFileSync, readFileSync, unlinkSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { COLA_DIR, HOSTING, IG_USER_ID, reelsActivos } from "./config.js";
import { listar, registro, diasReservados, hoyLocal } from "./cola.js";
import { renovarTokenSiToca } from "./token.js";
import { elegible, publicarPendientes } from "./publicar.js";
import { autocorregir, generarPieza } from "./generar.js";
import { leerMetricas } from "./metricas.js";
import { avisar } from "./avisos.js";
import { diaLocal, leerEstado, primeraVezHoy } from "./estado.js";
import { newsletterEnCiclo } from "./newsletter.js";
import { resumenSiToca } from "./resumen.js";
import { alertaAlumnos } from "./finstreak.js";
import { sincronizarSuscriptores } from "./suscriptores.js";
import { cfgVoz, pasoReelVoz } from "./reel-voz.js";
import { pasoPlanGrabacion } from "./plan-grabacion.js";

const LOCK = () => join(COLA_DIR, "ciclo.lock");
const LOCK_CADUCA_MIN = 60;

function tomarCandado() {
  mkdirSync(COLA_DIR, { recursive: true });
  if (existsSync(LOCK())) {
    let edad = Infinity;
    try {
      edad = (Date.now() - new Date(JSON.parse(readFileSync(LOCK(), "utf8")).inicio).getTime()) / 6e4;
    } catch {}
    if (edad < LOCK_CADUCA_MIN) return false;
    registro(`ciclo: candado caducado (${Math.round(edad)} min), se retoma`);
    unlinkSync(LOCK());
  }
  try {
    writeFileSync(LOCK(), JSON.stringify({ pid: process.pid, inicio: new Date().toISOString() }), { flag: "wx" });
    return true;
  } catch {
    return false;
  }
}

const horasDesde = (iso) => (Date.now() - new Date(iso).getTime()) / 36e5;

// Pieza viva = real, no bloqueada, en borrador/verificada/aprobada y que sale dentro de los próximos 2 días.
export function piezasVivas() {
  const limite = Date.now() + 2 * 864e5;
  return listar().filter(
    (m) => !m.simulado && !m.bloqueada && ["borrador", "verificada", "aprobada"].includes(m.estado) && !(m.aplazada_hasta && new Date(m.aplazada_hasta).getTime() > limite) && !(m.salida_dia && m.salida_dia > hoyLocal())
  );
}

export async function ciclo({ seco = false } = {}) {
  const log = (l) => {
    const t = `${seco ? "[seco] " : ""}${l}`;
    registro(`ciclo: ${t}`);
    console.log(t);
  };
  if (!tomarCandado()) {
    log("otra ejecución en curso (cola/ciclo.lock): se omite");
    return { omitido: "candado" };
  }
  const res = {};
  try {
    log("inicio");
    const tokenOk = Boolean(process.env.IG_ACCESS_TOKEN && IG_USER_ID);
    const hostingOk = HOSTING !== "ninguno";
    const faltan = [!tokenOk && "IG_ACCESS_TOKEN/IG_USER_ID", !hostingOk && "HOSTING (supabase, carpeta o s3)"].filter(Boolean);
    if (faltan.length) {
      log(`faltan: ${faltan.join(", ")}; solo se genera y verifica`);
      if (!seco && primeraVezHoy("faltan-config")) await avisar(null, "El ciclo de Instagram no puede publicar", `Falta en el .env: ${faltan.join(", ")}. Mientras tanto genera y verifica piezas.`);
    }

    // 1. Token
    try {
      res.token = await renovarTokenSiToca({ seco });
      log(`token: ${res.token.accion}${res.token.motivo ? ` (${res.token.motivo})` : ""}`);
    } catch (e) {
      log(`token: error ${e.message}`);
    }

    // 2. Publicar (misma lógica que `npm run publicar`, con el modo de .env; 1 al día, nunca bloqueadas)
    try {
      if (!tokenOk || !hostingOk) {
        res.publicar = "omitido (falta configuración)";
      } else if (seco) {
        const c = listar().filter((m) => !m.simulado).map((m) => ({ id: m.id, ...elegible(m) })).filter((x) => x.si);
        res.publicar = c.length ? `publicaría ${c[0].id} (${c[0].motivo})` : "nada que publicar";
      } else {
        const r = await publicarPendientes({});
        res.publicar = r.length ? r.map((x) => `${x.id}: ${x.ok ? "publicada" : "ERROR " + x.error}`).join("; ") : "nada que publicar ahora";
      }
      log(`publicar: ${res.publicar}`);
    } catch (e) {
      log(`publicar: error ${e.message}`);
    }

    // 2b. Autocorrección de piezas ya en cola y bloqueadas (una sola vez por pieza)
    for (const m of listar().filter((x) => !x.simulado && x.bloqueada && !x.campana && x.estado === "borrador" && !x.correcciones?.length)) {
      if (seco) {
        log(`autocorregiría ${m.id}`);
        continue;
      }
      try {
        const f = await autocorregir(m.id);
        log(`autocorrección ${m.id}: ${f.estado}${f.bloqueada ? " (bloqueada)" : ""}`);
        if (f.estado === "descartada") {
          log("pieza descartada: se intenta generar el siguiente tema (una vez)");
          await generarPieza({ tipo: "auto", forzar: true, reintentar: false });
        }
      } catch (e) {
        log(`autocorrección ${m.id}: error ${e.message}`);
      }
    }

    // 2c. Reels con la voz de Diego (2026-12-20): guion con antelación, recogida de grabaciones y montaje.
    //     Con reel_ciclo.voz.activo (por defecto) sustituye a la generación de carruseles y reels con voz IA.
    const modoVoz = cfgVoz().activo;
    if (modoVoz) {
      try {
        const r = await pasoReelVoz({ seco });
        log(`reel-voz: ${Object.entries(r).map(([k, v]) => `${k}: ${v}`).join(" · ")}`);
      } catch (e) {
        log(`reel-voz: error ${e.message}`);
        if (!seco && primeraVezHoy("reel-voz-fallo")) await avisar(null, "El ciclo no pudo preparar el reel", e.message.slice(0, 250));
      }
      // 2d. Calendario de grabación (Diego, 2026-12-20): el lunes, la semana de dentro de 2 semanas.
      try {
        log(`plan-grabacion: ${await pasoPlanGrabacion({ seco })}`);
      } catch (e) {
        log(`plan-grabacion: error ${e.message}`);
      }
    }

    // 3. Generar si no hay pieza viva para 2 días y han pasado ≥ 2 días desde la última generación
    try {
      const vivas = piezasVivas();
      const reales = listar().filter((m) => !m.simulado && !m.salida_dia);
      const ultima = reales.length ? Math.max(...reales.map((m) => new Date(m.creada_original || m.creada).getTime())) : 0;
      const horas = ultima ? (Date.now() - ultima) / 36e5 : Infinity;
      if (modoVoz) log("generar: modo reel con voz de Diego (sin carruseles ni voz IA)");
      else if (diasReservados().includes(hoyLocal())) log("generar: día reservado a una pieza de campaña (calendario.json dias_reservados), no toca");
      else if (vivas.length) log(`generar: hay ${vivas.length} pieza(s) viva(s), no toca`);
      else if (horas < (reelsActivos() ? 20 : 47)) log(`generar: la última generación fue hace ${horas.toFixed(0)} h (<${reelsActivos() ? 20 : 47}), no toca`);
      else {
        log("generar: toca una pieza nueva");
        // En seco se genera contenido simulado (sin API ni avisos); si no, el generador autocorrige solo.
        const m = await generarPieza({ tipo: "auto", simulado: seco });
        log(m ? `generar: ${m.id} [${m.estado}${m.bloqueada ? ", bloqueada" : ""}]` : "generar: según el calendario hoy no toca nada");
        res.generada = m?.id;
      }
    } catch (e) {
      log(`generar: error ${e.message}`);
      if (!seco && primeraVezHoy("generar-fallo")) await avisar(null, "El ciclo no pudo generar la pieza", e.message.slice(0, 200));
    }

    // 4. Métricas, una vez al día
    try {
      if (!tokenOk) log("métricas: omitidas (sin token)");
      else if (leerEstado().metricas_ultima === diaLocal()) log("métricas: ya leídas hoy");
      else if (seco) log("métricas: las leería ahora (solo lectura)");
      else log(`métricas: ${JSON.stringify(await leerMetricas())}`);
    } catch (e) {
      log(`métricas: error ${e.message}`);
    }
    // 5. Newsletter de los jueves: se genera el miércoles (≥10:00) y se programa pasada la ventana de veto (envío desactivado sin MailerLite)
    try {
      const n = await newsletterEnCiclo({ seco });
      log(`newsletter: ${Object.values(n).join("; ")}`);
    } catch (e) {
      log(`newsletter: error ${e.message}`);
      if (!seco && primeraVezHoy("newsletter-fallo")) await avisar(null, "Newsletter: no se pudo generar", e.message.slice(0, 250));
    }

    // 5a. Altas y bajas de la newsletter de FinStreak -> grupo de MailerLite (solo recuentos en el log)
    try {
      const s = await sincronizarSuscriptores({ seco });
      log(`suscriptores: ${JSON.stringify(s)}`);
    } catch (e) {
      log(`suscriptores: error ${e.message}`);
    }

    // 5b. Aviso inmediato de alumnos nuevos en FinStreak (solo el número)
    try {
      const al = await alertaAlumnos({ seco, avisar });
      log(`finstreak: ${al.accion}${al.motivo ? ` (${al.motivo})` : ""}`);
    } catch (e) {
      log(`finstreak: error ${e.message}`);
    }

    // 6. Resumen diario por correo (≥21:00, una vez al día; va después de las métricas para llevar datos del día)
    try {
      const r = await resumenSiToca({ seco });
      log(`resumen diario: ${r.accion}${r.motivo ? ` (${r.motivo})` : ""}`);
    } catch (e) {
      log(`resumen diario: error ${e.message}`);
    }
    log("fin");
  } finally {
    try {
      unlinkSync(LOCK());
    } catch {}
  }
  return res;
}
