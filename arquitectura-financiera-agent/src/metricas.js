// Métricas y comentarios de Instagram: SOLO lectura (GET). No responde a nada.
// Guarda cola/metricas/AAAA-MM-DD.json y añade los comentarios nuevos a cola/comentarios-pendientes.json.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { COLA_DIR, IG_USER_ID, IG_VERSION } from "./config.js";
import { registro } from "./cola.js";
import { guardarEstado, leerEstado, diaLocal } from "./estado.js";

const BASE = `https://graph.instagram.com/${IG_VERSION}`;

async function get(ruta, params = {}) {
  const token = process.env.IG_ACCESS_TOKEN || "";
  const url = new URL(`${BASE}${ruta}`);
  for (const [k, v] of Object.entries({ ...params, access_token: token })) url.searchParams.set(k, String(v));
  const r = await fetch(url, { method: "GET" });
  const d = await r.json();
  if (d.error) throw new Error(`Instagram: ${String(d.error.message).split(token).join("***")}`);
  return d;
}

// Cada sección falla por separado: una métrica no disponible no tumba el resto.
async function seccion(nombre, errores, fn) {
  try {
    return await fn();
  } catch (e) {
    errores[nombre] = e.message;
    return null;
  }
}

export async function leerMetricas() {
  if (!process.env.IG_ACCESS_TOKEN || !IG_USER_ID) return { omitido: "sin IG_ACCESS_TOKEN/IG_USER_ID" };
  const inicio = new Date();
  const errores = {};
  const estado = leerEstado();
  const desde = estado.comentarios_ultima_lectura ? new Date(estado.comentarios_ultima_lectura) : null;
  const hace7 = Math.floor(Date.now() / 1000) - 7 * 86400;

  const perfil = await seccion("perfil", errores, () => get(`/${IG_USER_ID}`, { fields: "username,name,followers_count,follows_count,media_count" }));
  const insights_cuenta = await seccion("insights_cuenta", errores, () =>
    get(`/${IG_USER_ID}/insights`, { metric: "reach,views,accounts_engaged,total_interactions,profile_views", period: "day", metric_type: "total_value", since: hace7, until: Math.floor(Date.now() / 1000) })
  );
  const lista = await seccion("medios", errores, () => get(`/${IG_USER_ID}/media`, { fields: "id,caption,media_type,permalink,timestamp,like_count,comments_count", limit: 10 }));
  const medios = [];
  const comentarios = [];
  for (const m of lista?.data || []) {
    const e2 = {};
    let insights = await seccion("x", e2, () => get(`/${m.id}/insights`, { metric: "reach,saved,shares,likes,comments,total_interactions" }));
    if (!insights) insights = await seccion("x", {}, () => get(`/${m.id}/insights`, { metric: "reach,saved" }));
    medios.push({ ...m, caption: (m.caption || "").slice(0, 120), insights: insights?.data || null });
    const c = await seccion(`comentarios_${m.id}`, errores, () => get(`/${m.id}/comments`, { fields: "id,text,username,timestamp", limit: 50 }));
    for (const x of c?.data || []) if (!desde || new Date(x.timestamp) > desde) comentarios.push({ ...x, media_id: m.id, permalink: m.permalink });
  }

  mkdirSync(join(COLA_DIR, "metricas"), { recursive: true });
  const salida = { fecha: inicio.toISOString(), perfil, insights_cuenta: insights_cuenta?.data || null, medios, comentarios_nuevos: comentarios.length, errores };
  writeFileSync(join(COLA_DIR, "metricas", `${diaLocal(inicio)}.json`), JSON.stringify(salida, null, 2));

  // Comentarios pendientes: se acumulan sin duplicar; nadie responde aquí (los borradores los prepara gestor-instagram).
  const fp = join(COLA_DIR, "comentarios-pendientes.json");
  let previos = [];
  try {
    if (existsSync(fp)) previos = JSON.parse(readFileSync(fp, "utf8"));
  } catch {}
  const vistos = new Set(previos.map((x) => x.id));
  const nuevos = comentarios.filter((x) => !vistos.has(x.id));
  writeFileSync(fp, JSON.stringify([...previos, ...nuevos], null, 2));
  if (!errores.medios) guardarEstado({ comentarios_ultima_lectura: inicio.toISOString() });
  if (!errores.perfil) guardarEstado({ metricas_ultima: diaLocal(inicio) });
  registro(`métricas: ${medios.length} medios, ${nuevos.length} comentarios nuevos${Object.keys(errores).length ? `, secciones con error: ${Object.keys(errores).join(",")}` : ""}`);
  return { medios: medios.length, comentarios_nuevos: nuevos.length, errores };
}
