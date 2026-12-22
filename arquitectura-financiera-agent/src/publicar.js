// Publicador: Instagram Graph API. Carrusel = contenedores hijos + CAROUSEL + media_publish. Reel = REELS + video_url + media_publish.
// Sin token (o con --seco, o con piezas simuladas) hace una prueba en seco y la registra. Nada se publica sin pasar por elegible().
import { existsSync } from "fs";
import { join } from "path";
import { IG_USER_ID, igBase, PUBLICACION, VENTANA_VETO_HORAS, reelsActivos } from "./config.js";
import { cambiarEstado, dirDe, guardarMeta, imagenes, leerCaption, leerMeta, listar, registro, diasReservados, hoyLocal } from "./cola.js";
import { subirArchivos, borrarArchivos } from "./hosting/index.js";
import { avisar, avisarPrevio, avisarResultado } from "./avisos.js";
import { renderHistoria } from "./historia.js";

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
// El token se lee en cada llamada: el ciclo puede renovarlo (src/token.js) y reescribir process.env.
const token = () => process.env.IG_ACCESS_TOKEN || "";
const TOLERANCIA_H = 0.1; // 6 min: la tarea de las 20:00 debe poder publicar lo generado a las 08:00:xx

async function api(metodo, ruta, params) {
  const url = new URL(`${igBase()}${ruta}`);
  const init = { method: metodo };
  if (metodo === "GET") {
    for (const [k, v] of Object.entries({ ...params, access_token: token() })) url.searchParams.set(k, String(v));
  } else {
    init.body = new URLSearchParams({ ...params, access_token: token() });
  }
  const r = await fetch(url, init);
  const data = await r.json();
  if (data.error) throw new Error(`Instagram: ${data.error.message}`);
  return data;
}

async function esperarContenedor(id, intentos = 30, pausa = 3000) {
  for (let i = 0; i < intentos; i++) {
    const { status_code } = await api("GET", `/${id}`, { fields: "status_code" });
    if (status_code === "FINISHED") return;
    if (status_code === "ERROR" || status_code === "EXPIRED") throw new Error(`El contenedor ${id} terminó en ${status_code}`);
    await esperar(pausa);
  }
  throw new Error(`El contenedor ${id} no terminó a tiempo`);
}

const horasDesde = (iso) => (Date.now() - new Date(iso).getTime()) / 36e5;

// ¿Puede publicarse ahora según el modo? Lo bloqueado, rechazado, publicado o aplazado, nunca.
export function elegible(meta) {
  if (meta.formato === "texto" && !reelsActivos()) return { si: false, motivo: "reel sin voz con REELS_ACTIVOS=0" };
  if (meta.bloqueada) return { si: false, motivo: "BLOQUEADA: no pasa la verificación" };
  if (["rechazada", "publicada"].includes(meta.estado)) return { si: false, motivo: `estado ${meta.estado}` };
  // Campaña: una pieza con salida_dia no sale antes de su día; en un día reservado solo sale la de ese día.
  if (meta.salida_dia && meta.salida_dia > hoyLocal()) return { si: false, motivo: `campaña: sale el ${meta.salida_dia}` };
  if (!meta.salida_dia && diasReservados().includes(hoyLocal())) return { si: false, motivo: "día reservado a una pieza de campaña" };
  if (meta.aplazada_hasta && new Date(meta.aplazada_hasta) > new Date()) return { si: false, motivo: `aplazada hasta ${meta.aplazada_hasta}` };
  const fallos = (meta.publicacion?.intentos || []).filter((i) => i.modo === "real" && !i.ok && horasDesde(i.fecha) < 24);
  if (fallos.length >= 3) return { si: false, motivo: "3 intentos fallidos en 24 h: revisar el error" };
  if (fallos.length && horasDesde(fallos[fallos.length - 1].fecha) < 2) return { si: false, motivo: "reintento tras un fallo: esperando 2 h" };
  if (meta.estado === "aprobada") return { si: true, motivo: "aprobada" };
  if (PUBLICACION === "veto" && meta.estado === "verificada" && meta.verificacion?.ok) {
    const h = horasDesde(meta.creada);
    if (h >= VENTANA_VETO_HORAS - TOLERANCIA_H) return { si: true, motivo: `veto: ${h.toFixed(1)} h sin rechazo` };
    return { si: false, motivo: `veto: faltan ${(VENTANA_VETO_HORAS - h).toFixed(1)} h` };
  }
  return { si: false, motivo: `estado ${meta.estado} (modo ${PUBLICACION})` };
}

function archivosDe(id, meta) {
  const dir = dirDe(id);
  // Reel sin voz: la portada que va como cover_url es el JPEG (la API de Meta lo admite siempre); el PNG queda para la UI.
  if (meta.tipo === "reel") return [join(dir, "video.mp4"), join(dir, ["texto", "voz"].includes(meta.formato) ? "portada.jpg" : "portada.png")].filter(existsSync);
  return imagenes(id).map((f) => join(dir, f));
}

// Un corte de red puede perder la respuesta de media_publish con el post ya publicado (duplicado del 22-12-2026).
// Antes de enviar nada se busca el mismo caption entre los últimos medios de la cuenta.
const normalizar = (t) => (t || "").normalize("NFC").replace(/\s+/g, " ").trim();
async function buscarEnInstagram(id) {
  const caption = normalizar(leerCaption(id));
  if (!caption) return null;
  const { data } = await api("GET", `/${IG_USER_ID}/media`, { fields: "id,caption,timestamp,permalink", limit: 25 });
  if (!Array.isArray(data)) throw new Error("Instagram: respuesta sin lista de medios");
  return data.find((m) => normalizar(m.caption) === caption) || null;
}

// La pieza ya está en Instagram: se marca publicada, con la fecha real, sin volver a subirla ni sacar historia.
async function reconciliar(id, medio) {
  const intento = { fecha: new Date(medio.timestamp).toISOString(), modo: "real", motivo: "ya estaba en Instagram", pasos: [`encontrada en la cuenta, media_id ${medio.id}; no se vuelve a subir`], media_id: medio.id, permalink: medio.permalink, ok: true };
  const m = leerMeta(id);
  m.publicacion = { intentos: [...(m.publicacion?.intentos || []), intento].slice(-10) };
  guardarMeta(id, m);
  cambiarEstado(id, "publicada", `media_id ${medio.id} (ya estaba en Instagram)`);
  registro(`publicar ${id}: ya estaba en Instagram (media_id ${medio.id}); marcada como publicada sin volver a subirla`);
  try {
    const b = await borrarArchivos(id, archivosDe(id, m));
    registro(`hosting ${id}: borrado ${b.ok ? "ok" : "FALLIDO"} (${b.detalle})`);
  } catch (e) {
    registro(`hosting ${id}: borrado FALLIDO (${e.message})`);
  }
  try {
    await avisarResultado(leerMeta(id), intento);
  } catch {}
  return intento;
}

export async function publicarPieza(id, { seco = false, motivo = "manual" } = {}) {
  const meta = leerMeta(id);
  const esReel = meta.tipo === "reel";
  const archivos = archivosDe(id, meta);
  const caption = leerCaption(id);
  const sinCredenciales = !token() || !IG_USER_ID;
  const enSeco = seco || sinCredenciales || meta.simulado;
  const razonSeco = seco ? "solicitado" : meta.simulado ? "pieza simulada" : sinCredenciales ? "sin IG_ACCESS_TOKEN/IG_USER_ID" : "";
  const permitido = meta.estado === "aprobada" || (motivo.startsWith("veto") && meta.estado === "verificada" && !meta.bloqueada);
  if (!enSeco && !permitido) throw new Error(`No se publica una pieza en estado ${meta.estado}`);
  if (!enSeco && meta.formato === "texto" && !reelsActivos()) throw new Error("Reels sin voz desactivados (REELS_ACTIVOS=0 en .env)");
  if (!enSeco && meta.bloqueada) throw new Error("La pieza está bloqueada por la verificación");
  if (esReel ? archivos.length < 1 : archivos.length < 2) throw new Error(esReel ? "Falta video.mp4" : "Un carrusel necesita al menos 2 imágenes");

  const pasos = [];
  const intento = { fecha: new Date().toISOString(), modo: enSeco ? "seco" : "real", motivo, razon_seco: razonSeco || undefined, pasos };
  try {
    // Si la consulta falla, no se publica: cuenta como intento fallido y se reintenta más tarde.
    const yaPublicada = enSeco ? null : await buscarEnInstagram(id);
    if (yaPublicada) return await reconciliar(id, yaPublicada);
    const urls = await subirArchivos(id, archivos, { seco: enSeco });
    pasos.push(`archivos en URL pública: ${urls.length}`);
    if (enSeco) {
      if (esReel) {
        pasos.push(`POST /media media_type=REELS video_url=${urls[0]} share_to_feed=true cover_url=${urls[1] || "(sin portada)"} caption=(${caption.length} caracteres)`);
        pasos.push("GET /<contenedor>?fields=status_code hasta FINISHED");
      } else {
        urls.forEach((u, i) => pasos.push(`POST /media image_url=${u} is_carousel_item=true  (hijo ${i + 1})`));
        pasos.push(`POST /media media_type=CAROUSEL children=[${urls.length} ids] caption=(${caption.length} caracteres)`);
      }
      pasos.push("POST /media_publish creation_id=<id del contenedor>");
      if (process.env.HISTORIA !== "0" && !(process.env.HISTORIA === "reels" && !esReel)) pasos.push("después: historia.png (1080x1920) → POST /media media_type=STORIES image_url=… → media_publish");
      pasos.push("PRUEBA EN SECO: no se ha llamado a la API de Meta");
    } else if (esReel) {
      const params = { media_type: "REELS", video_url: urls[0], caption, share_to_feed: "true" };
      if (urls[1]) params.cover_url = urls[1];
      const c = await api("POST", `/${IG_USER_ID}/media`, params);
      await esperarContenedor(c.id, 60, 5000);
      const pub = await api("POST", `/${IG_USER_ID}/media_publish`, { creation_id: c.id });
      pasos.push(`reel publicado, media_id ${pub.id}`);
      intento.media_id = pub.id;
    } else {
      const hijos = [];
      for (const u of urls) hijos.push((await api("POST", `/${IG_USER_ID}/media`, { image_url: u, is_carousel_item: "true" })).id);
      for (const h of hijos) await esperarContenedor(h);
      pasos.push(`hijos creados: ${hijos.length}`);
      // Colaboradores (meta.colaboradores = ["usuario", ...], máx. 3): invitación de colaboración. Si Meta lo rechaza, se publica sin ellos y se anota.
      const base = { media_type: "CAROUSEL", children: hijos.join(","), caption };
      let c;
      if (meta.colaboradores?.length) {
        try {
          c = await api("POST", `/${IG_USER_ID}/media`, { ...base, collaborators: JSON.stringify(meta.colaboradores.slice(0, 3)) });
          pasos.push(`colaboradores invitados: ${meta.colaboradores.join(", ")}`);
        } catch (e) {
          pasos.push(`colaboradores rechazados por Meta (${e.message}); se publica sin ellos`);
        }
      }
      if (!c) c = await api("POST", `/${IG_USER_ID}/media`, base);
      await esperarContenedor(c.id);
      const pub = await api("POST", `/${IG_USER_ID}/media_publish`, { creation_id: c.id });
      pasos.push(`publicado, media_id ${pub.id}`);
      intento.media_id = pub.id;
    }
    intento.ok = true;
    if (!enSeco && intento.media_id) {
      try { intento.permalink = (await api("GET", `/${intento.media_id}`, { fields: "permalink" })).permalink; } catch {}
    }
  } catch (e) {
    intento.ok = false;
    intento.error = e.message;
  }
  const m = leerMeta(id);
  m.publicacion = { intentos: [...(m.publicacion?.intentos || []), intento].slice(-10) };
  guardarMeta(id, m);
  registro(`publicar ${id}: ${intento.modo} ${intento.ok ? "ok" : "ERROR " + intento.error}`);
  if (intento.ok && !enSeco) {
    cambiarEstado(id, "publicada", `media_id ${intento.media_id} (${motivo})`);
    // Instagram ya tiene su copia: se limpia el hosting. Si falla, solo se anota.
    const b = await borrarArchivos(id, archivos);
    registro(`hosting ${id}: borrado ${b.ok ? "ok" : "FALLIDO"} (${b.detalle})`);
    await publicarHistoria(id);
  }
  try {
    await avisarResultado(leerMeta(id), intento);
  } catch {}
  return intento;
}

// "Publicar ya": Diego salta el veto. Solo una pieza verificada (no bloqueada) o aprobada.
export async function publicarYa(id, { seco = false } = {}) {
  const meta = leerMeta(id);
  if (meta.bloqueada) throw new Error("La pieza está bloqueada: corrígela y vuelve a verificar");
  if (meta.estado === "verificada") cambiarEstado(id, "aprobada", "publicar ya (Diego)");
  else if (meta.estado !== "aprobada") throw new Error(`No se puede publicar una pieza en estado ${meta.estado}`);
  return publicarPieza(id, { seco, motivo: "manual: publicar ya" });
}

export function aplazar(id, horas = 24) {
  const meta = leerMeta(id);
  if (["publicada", "rechazada"].includes(meta.estado)) throw new Error(`La pieza está ${meta.estado}`);
  const base = Math.max(Date.now(), meta.aplazada_hasta ? new Date(meta.aplazada_hasta).getTime() : 0);
  meta.aplazada_hasta = new Date(base + horas * 36e5).toISOString();
  meta.avisos = { ...(meta.avisos || {}), previo: false }; // vuelve a avisar antes de la nueva hora
  meta.historial = [...(meta.historial || []), { estado: meta.estado, fecha: new Date().toISOString(), nota: `aplazada ${horas} h` }];
  guardarMeta(id, meta);
  return meta;
}

// Historia de aviso tras cada publicación real (HISTORIA=0 en .env la desactiva). Si falla, el post sigue publicado.
export async function publicarHistoria(id) {
  if (process.env.HISTORIA === "0") return;
  if (process.env.HISTORIA === "reels" && leerMeta(id).tipo !== "reel") return;
  const hid = `${id}-historia`;
  let archivo = null;
  try {
    archivo = await renderHistoria(dirDe(id), leerMeta(id));
    if (!archivo) { registro(`historia ${id}: sin portada, no se publica`); return; }
    const [url] = await subirArchivos(hid, [archivo]);
    const c = await api("POST", `/${IG_USER_ID}/media`, { media_type: "STORIES", image_url: url });
    await esperarContenedor(c.id);
    const pub = await api("POST", `/${IG_USER_ID}/media_publish`, { creation_id: c.id });
    const m = leerMeta(id);
    m.historia = { fecha: new Date().toISOString(), media_id: pub.id };
    guardarMeta(id, m);
    registro(`historia ${id}: publicada, media_id ${pub.id}`);
  } catch (e) {
    registro(`historia ${id}: FALLIDA (${e.message})`);
    try { await avisar(null, "La historia no se pudo publicar", `El post ${id} sí está publicado. Error de la historia: ${e.message}`); } catch {}
  } finally {
    if (archivo) { try { await borrarArchivos(hid, [archivo]); } catch {} }
  }
}

const mismoDiaLocal = (iso) => new Date(iso).toDateString() === new Date().toDateString();
export function publicadaHoy() {
  return listar().some((m) => m.estado === "publicada" && (m.publicacion?.intentos || []).some((i) => i.modo === "real" && i.ok && mismoDiaLocal(i.fecha)));
}

// Pasada de la tarea programada: pre-avisos y publicación (como mucho una pieza al día, salvo --todas).
export async function publicarPendientes({ seco = false, todas = false } = {}) {
  const piezas = listar().reverse().filter((m) => seco || !m.simulado);
  // Pre-aviso en el veto: cuando falta menos de 2 h para que salga, una sola vez.
  if (PUBLICACION === "veto" && !seco) {
    for (const m of piezas) {
      if (m.avisos?.previo || m.bloqueada || m.estado !== "verificada" || !m.verificacion?.ok) continue;
      if (m.aplazada_hasta && new Date(m.aplazada_hasta) > new Date()) {
        const falta = (new Date(m.aplazada_hasta) - Date.now()) / 36e5;
        if (falta > 2) continue;
      } else if (VENTANA_VETO_HORAS - horasDesde(m.creada) > 2) continue;
      const mm = leerMeta(m.id);
      mm.avisos = { ...(mm.avisos || {}), previo: true };
      guardarMeta(m.id, mm);
      try {
        await avisarPrevio(mm);
      } catch {}
    }
  }
  // Intentos fallidos que en realidad salieron: se resuelven antes de los límites diarios, para no ocupar el turno de otro día.
  if (!seco && token() && IG_USER_ID) {
    for (const m of piezas) {
      if (["publicada", "rechazada"].includes(m.estado) || !(m.publicacion?.intentos || []).some((i) => i.modo === "real" && !i.ok)) continue;
      try {
        const medio = await buscarEnInstagram(m.id);
        if (medio) await reconciliar(m.id, medio);
      } catch (e) {
        registro(`publicar ${m.id}: no se pudo comprobar si ya estaba en Instagram (${e.message})`);
      }
    }
  }
  if (!seco && !todas && publicadaHoy()) {
    registro("publicar: ya se publicó una pieza hoy");
    return [];
  }
  // También cuenta lo que Diego publica a mano (p. ej. el post del viernes): se pregunta a Instagram.
  if (!seco && !todas && token() && IG_USER_ID) {
    try {
      const { data = [] } = await api("GET", `/${IG_USER_ID}/media`, { fields: "timestamp", limit: 5 });
      if (data.some((m) => mismoDiaLocal(m.timestamp))) {
        registro("publicar: ya hay una publicación hoy en Instagram (quizá manual); se espera a mañana");
        return [];
      }
    } catch (e) {
      registro(`publicar: no se pudo consultar Instagram (${e.message}); se sigue con el límite local`);
    }
  }
  const candidatas = piezas.map((m) => leerMeta(m.id)).filter((m) => elegible(m).si);
  const resultados = [];
  for (const m of candidatas.slice(0, todas ? 99 : 1)) {
    resultados.push({ id: m.id, ...(await publicarPieza(m.id, { seco, motivo: elegible(m).motivo })) });
  }
  if (!candidatas.length) registro(`publicar: nada que publicar (modo ${PUBLICACION})`);
  return resultados;
}
