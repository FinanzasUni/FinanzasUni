// Publicador: Instagram Graph API (carrusel = contenedores hijos + contenedor CAROUSEL + media_publish).
// Sin token (o con --seco, o con piezas simuladas) hace una prueba en seco y la registra.
import { join } from "path";
import { AUTO_HORAS, IG_TOKEN, IG_USER_ID, IG_VERSION, PUBLICACION } from "./config.js";
import { cambiarEstado, dirDe, guardarMeta, imagenes, leerCaption, leerMeta, listar, registro } from "./cola.js";
import { subirImagenes } from "./hosting/index.js";

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = `https://graph.instagram.com/${IG_VERSION}`;

async function api(metodo, ruta, params) {
  const url = new URL(`${BASE}${ruta}`);
  const init = { method: metodo };
  if (metodo === "GET") {
    for (const [k, v] of Object.entries({ ...params, access_token: IG_TOKEN })) url.searchParams.set(k, String(v));
  } else {
    init.body = new URLSearchParams({ ...params, access_token: IG_TOKEN });
  }
  const r = await fetch(url, init);
  const data = await r.json();
  if (data.error) throw new Error(`Instagram: ${data.error.message}`);
  return data;
}

async function esperarContenedor(id) {
  for (let i = 0; i < 30; i++) {
    const { status_code } = await api("GET", `/${id}`, { fields: "status_code" });
    if (status_code === "FINISHED") return;
    if (status_code === "ERROR" || status_code === "EXPIRED") throw new Error(`El contenedor ${id} terminó en ${status_code}`);
    await esperar(3000);
  }
  throw new Error(`El contenedor ${id} no terminó a tiempo`);
}

function horasDesde(iso) {
  return (Date.now() - new Date(iso).getTime()) / 36e5;
}

// ¿Está lista para publicar según el modo?
export function elegible(meta) {
  if (meta.estado === "aprobada") return { si: true, motivo: "aprobada" };
  if (PUBLICACION === "auto" && meta.estado === "verificada" && meta.verificacion?.ok) {
    const h = horasDesde(meta.verificacion.fecha);
    if (h >= AUTO_HORAS) return { si: true, motivo: `auto: verificada hace ${h.toFixed(1)} h sin rechazo` };
    return { si: false, motivo: `auto: faltan ${(AUTO_HORAS - h).toFixed(1)} h para publicarse sola` };
  }
  return { si: false, motivo: `estado ${meta.estado}` };
}

export async function publicarPieza(id, { seco = false, motivo = "manual" } = {}) {
  const meta = leerMeta(id);
  const dir = dirDe(id);
  const archivos = imagenes(id).map((f) => join(dir, f));
  const caption = leerCaption(id);
  const sinCredenciales = !IG_TOKEN || !IG_USER_ID;
  const enSeco = seco || sinCredenciales || meta.simulado;
  const razonSeco = seco ? "solicitado" : meta.simulado ? "pieza simulada" : sinCredenciales ? "sin IG_ACCESS_TOKEN/IG_USER_ID" : "";
  const permitido = meta.estado === "aprobada" || (motivo.startsWith("auto") && meta.estado === "verificada");
  if (!enSeco && !permitido) throw new Error(`No se publica una pieza en estado ${meta.estado}`);
  if (archivos.length < 2) throw new Error("Un carrusel necesita al menos 2 imágenes");

  const pasos = [];
  const intento = { fecha: new Date().toISOString(), modo: enSeco ? "seco" : "real", motivo, razon_seco: razonSeco || undefined, pasos };
  try {
    const urls = await subirImagenes(id, archivos, { seco: enSeco });
    pasos.push(`imágenes en URL pública: ${urls.length}`);
    if (enSeco) {
      urls.forEach((u, i) => pasos.push(`POST /media image_url=${u} is_carousel_item=true  (hijo ${i + 1})`));
      pasos.push(`POST /media media_type=CAROUSEL children=[${urls.length} ids] caption=(${caption.length} caracteres)`);
      pasos.push("POST /media_publish creation_id=<id del carrusel>");
      pasos.push("PRUEBA EN SECO: no se ha llamado a la API de Meta");
    } else {
      const hijos = [];
      for (const u of urls) {
        const h = await api("POST", `/${IG_USER_ID}/media`, { image_url: u, is_carousel_item: "true" });
        hijos.push(h.id);
      }
      for (const h of hijos) await esperarContenedor(h);
      pasos.push(`hijos creados: ${hijos.length}`);
      const c = await api("POST", `/${IG_USER_ID}/media`, { media_type: "CAROUSEL", children: hijos.join(","), caption });
      await esperarContenedor(c.id);
      const pub = await api("POST", `/${IG_USER_ID}/media_publish`, { creation_id: c.id });
      pasos.push(`publicado, media_id ${pub.id}`);
      intento.media_id = pub.id;
    }
    intento.ok = true;
  } catch (e) {
    intento.ok = false;
    intento.error = e.message;
  }
  const m = leerMeta(id);
  m.publicacion = { intentos: [...(m.publicacion?.intentos || []), intento].slice(-10) };
  guardarMeta(id, m);
  registro(`publicar ${id}: ${intento.modo} ${intento.ok ? "ok" : "ERROR " + intento.error}`);
  if (intento.ok && !enSeco) cambiarEstado(id, "publicada", `media_id ${intento.media_id} (${motivo})`);
  return intento;
}

// Recorre la cola y publica lo que toca (por defecto, una pieza por pasada: ritmo de 1 cada 2 días).
export async function publicarPendientes({ seco = false, max = 1 } = {}) {
  const candidatas = listar().reverse().filter((m) => elegible(m).si);
  const resultados = [];
  for (const m of candidatas.slice(0, max)) {
    resultados.push({ id: m.id, ...(await publicarPieza(m.id, { seco, motivo: elegible(m).motivo })) });
  }
  if (!candidatas.length) registro(`publicar: nada que publicar (modo ${PUBLICACION})`);
  return resultados;
}
