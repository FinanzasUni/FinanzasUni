// Alumnos nuevos en FinStreak: SOLO lectura y SOLO un número (nunca ids, correos ni nombres).
// GET a /rest/v1/profiles de Supabase con la clave de servicio del .env. Si la tabla no tiene created_at,
// cuenta el total y compara con el total guardado en cola/estado.json.
import { leerEstado } from "./estado.js";

async function contar(base, clave, filtro) {
  const url = `${base.replace(/\/$/, "")}/rest/v1/profiles?select=id${filtro ? `&${filtro}` : ""}`;
  const r = await fetch(url, {
    method: "GET",
    headers: { apikey: clave, Authorization: `Bearer ${clave}`, Prefer: "count=exact", Range: "0-0", "Range-Unit": "items" },
    signal: AbortSignal.timeout(15000),
  });
  if (r.status === 400 || r.status === 404) {
    const cuerpo = await r.json().catch(() => ({}));
    return { columnaFalta: /created_at|42703/.test(`${cuerpo.code} ${cuerpo.message}`), error: `HTTP ${r.status}` };
  }
  if (!r.ok) return { error: `HTTP ${r.status}` };
  const n = Number((r.headers.get("content-range") || "").split("/")[1]);
  return Number.isFinite(n) ? { n } : { error: "respuesta sin recuento" };
}

// Devuelve { nuevos, total?, modo } o { error }. `desde` = ISO de la última vez (por defecto, hace 24 h).
// No guarda nada: quien llama persiste `parche` (para el modo total) cuando el correo salió bien.
export async function alumnosNuevos(ahora = new Date()) {
  const base = process.env.SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !clave) return { error: "sin SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY" };
  const est = leerEstado();
  const desde = est.finstreak_ultima || new Date(ahora.getTime() - 864e5).toISOString();
  try {
    const a = await contar(base, clave, `created_at=gt.${encodeURIComponent(desde)}`);
    if (a.n != null) return { nuevos: a.n, modo: "created_at", parche: { finstreak_ultima: ahora.toISOString() } };
    if (!a.columnaFalta) return { error: a.error };
    const t = await contar(base, clave, "");
    if (t.n == null) return { error: t.error };
    const previo = est.finstreak_total;
    return { nuevos: previo == null ? 0 : Math.max(0, t.n - previo), total: t.n, modo: "total", primera: previo == null, parche: { finstreak_total: t.n, finstreak_ultima: ahora.toISOString() } };
  } catch (e) {
    return { error: String(e.message).slice(0, 100) };
  }
}

// Aviso inmediato (cada pasada del ciclo, cada hora): 🟢 si hay alumnos nuevos desde la última comprobación.
// Estado propio (finstreak_alerta_ultima) para no interferir con el resumen diario. SOLO números, nunca datos personales.
// La primera vez solo fija el punto de partida (no avisa del histórico). Si el correo falla, no avanza y reintenta en la siguiente pasada.
export async function alertaAlumnos({ seco = false, ahora = new Date(), avisar } = {}) {
  const base = process.env.SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !clave) return { accion: "omitido", motivo: "sin Supabase" };
  const { guardarEstado } = await import("./estado.js");
  const desde = leerEstado().finstreak_alerta_ultima;
  if (!desde) {
    if (!seco) guardarEstado({ finstreak_alerta_ultima: ahora.toISOString() });
    return { accion: "punto de partida fijado" };
  }
  const a = await contar(base, clave, `created_at=gt.${encodeURIComponent(desde)}`);
  if (a.n == null) return { accion: "error", motivo: a.error };
  if (a.n === 0) {
    if (!seco) guardarEstado({ finstreak_alerta_ultima: ahora.toISOString() });
    return { accion: "sin alumnos nuevos" };
  }
  const t = await contar(base, clave, "");
  const total = t.n != null ? `\nAlumnos registrados en total: ${t.n}.` : "";
  const texto = `${a.n === 1 ? "Se ha registrado 1 alumno nuevo" : `Se han registrado ${a.n} alumnos nuevos`} en FinStreak desde la última comprobación.${total}\n\nSolo se cuenta el número: el aviso no incluye nombres ni correos.\nApp: https://app.arquitecturafinancieralife.es`;
  const asunto = a.n === 1 ? "Nuevo alumno en FinStreak" : `${a.n} alumnos nuevos en FinStreak`;
  if (seco) {
    console.log(`[seco] aviso: ${asunto}\n${texto}`);
    return { accion: "aviso (seco)", nuevos: a.n };
  }
  const r = await avisar(null, asunto, texto, { nivel: "info" });
  if (r?.correo) guardarEstado({ finstreak_alerta_ultima: ahora.toISOString() });
  return { accion: r?.correo ? "avisado" : "correo fallido, se reintenta", nuevos: a.n };
}
