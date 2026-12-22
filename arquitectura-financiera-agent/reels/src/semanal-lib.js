// Lógica pura del reel semanal «La semana, en 60 segundos»: escenas, guion hablado, duraciones y validación.
// La usan Remotion (calculateMetadata y composición) y render-semanal.mjs (validación, voz y mezcla de audio).
export const FPS = 30;
export const ORDEN = ["gancho", "sting", "n1", "n2", "n3", "bolsa", "cartera", "pregunta", "proxima", "cierre"];
export const MAX_TOTAL = 75; // s (tope duro; subido de 60 a 75 por Diego el 2026-12-13 al pasar a su voz)
export const VOZ_PALABRAS_MAX = 200;

const LEAD = 0.35; // s de animación antes de que empiece la voz de la escena
const GAP = 0.15; // s entre frases de una misma escena
const TAIL = 0.3; // s tras la última palabra
const COLA = { gancho: 1.9 }; // cuenta atrás 3-2-1 al final del gancho
const MIN = { gancho: 6.5, sting: 2, n1: 6, n2: 6, n3: 6, bolsa: 8.5, cartera: 8, pregunta: 4.5, proxima: 5.5, cierre: 4 };
const FIJA = { sting: 2 };
export const VOZ_ESTIMADA = 2.6; // palabras/s para estimar sin voz (Studio, --voz=sin)

export const limpiar = (t = "") => String(t).replace(/\*\*/g, "");
export const contarPalabras = (t = "") => limpiar(t).trim().split(/\s+/).filter(Boolean).length;

const comoLista = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);

// Guion hablado de una escena: lista de frases (cada una se genera y se alinea por separado).
export function vozEscena(sem, clave) {
  if (clave === "gancho") return comoLista(sem.adivina?.voz);
  if (/^n[123]$/.test(clave)) return comoLista(sem.noticias?.[Number(clave[1]) - 1]?.voz);
  if (clave === "pregunta") return comoLista(sem.interaccion?.voz);
  if (["bolsa", "cartera", "proxima", "cierre"].includes(clave)) return comoLista(sem[clave]?.voz);
  return [];
}

export function listarSegmentos(sem) {
  const out = [];
  for (const clave of ORDEN) vozEscena(sem, clave).forEach((texto, idx) => out.push({ clave, idx, texto: limpiar(texto) }));
  return out;
}

// Manifiesto sintético (sin audio): reparte el tiempo por nº de palabras.
export function manifiestoEstimado(sem) {
  return listarSegmentos(sem).map((s) => {
    const ws = limpiar(s.texto).split(/\s+/).filter(Boolean);
    const d = ws.length / VOZ_ESTIMADA + 0.3;
    return { ...s, dur: d, archivo: null, palabras: ws.map((w, i) => ({ w, t0: (i / ws.length) * (d - 0.3), t1: ((i + 1) / ws.length) * (d - 0.3) })) };
  });
}

// Devuelve { escenas:[{clave,desde,frames,seg,segs:[{idx,texto,archivo,inicio,frames,palabras:[{w,f0,f1}]}]}], totalFrames, totalSeg, hayVoz }
// manifest: [{clave,idx,texto,dur,archivo,palabras:[{w,t0,t1}]}] (de voz_semanal.py). Sin manifest se estima.
export function calcular(sem, manifest, { voz = true } = {}) {
  const m = manifest && manifest.length ? manifest : manifiestoEstimado(sem);
  let desde = 0;
  const escenas = ORDEN.map((clave) => {
    const segsM = m.filter((x) => x.clave === clave).sort((a, b) => a.idx - b.idx);
    let t = sem.voz_ia === false ? 0.15 : LEAD; // con la voz de Diego, menos margen: sus frases ya traen su respiración
    const segs = segsM.map((x) => {
      const r = {
        idx: x.idx, texto: x.texto, archivo: x.archivo, inicio: Math.round(t * FPS), frames: Math.round(x.dur * FPS),
        palabras: x.palabras.map((p) => ({ w: p.w, f0: Math.round((t + p.t0) * FPS), f1: Math.round((t + p.t1) * FPS) })),
      };
      t += x.dur + GAP;
      return r;
    });
    const finVoz = segs.length ? t - GAP : 0;
    const seg = FIJA[clave] ?? Math.max(MIN[clave], finVoz + (sem.voz_ia === false ? 0.15 : TAIL) + (COLA[clave] || 0));
    const frames = Math.round(seg * FPS);
    const r = { clave, desde, frames, seg: frames / FPS, segs };
    desde += frames;
    return r;
  });
  return { escenas, totalFrames: desde, totalSeg: desde / FPS, hayVoz: voz };
}

// ---------- Validación ----------
const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const norm = (s) => String(s).trim().toLowerCase();
export const ICONOS = ["es", "ue", "us", "euro", "casa", "cesta", "empleo", "energia", "tipos", "grafico", "grafico-baja"];

export function validar(sem) {
  const err = [];
  const aviso = [];
  if (!sem || typeof sem !== "object") return { err: ["El JSON no es un objeto"], aviso };
  const txt = (v, ruta, max) => {
    if (typeof v !== "string" || !v.trim()) err.push(`${ruta}: texto obligatorio`);
    else if (max && limpiar(v).length > max) err.push(`${ruta}: máx. ${max} caracteres (tiene ${limpiar(v).length})`);
  };
  const num = (v, ruta) => { if (typeof v !== "number" || !isFinite(v)) err.push(`${ruta}: número obligatorio`); };

  if (!Number.isInteger(sem.episodio) || sem.episodio < 1) err.push("episodio: entero >= 1");
  if (!esFecha(sem.semana?.desde) || !esFecha(sem.semana?.hasta)) err.push("semana.desde / semana.hasta: AAAA-MM-DD");
  if (sem.ejemplo !== undefined && typeof sem.ejemplo !== "boolean") err.push("ejemplo: true o false");

  // gancho «adivina»
  const a = sem.adivina || {};
  txt(a.pregunta, "adivina.pregunta", 90);
  if (!Array.isArray(a.opciones) || a.opciones.length !== 3) err.push("adivina.opciones: exactamente 3");
  else a.opciones.forEach((o, i) => txt(o, `adivina.opciones[${i}]`, 24));
  txt(a.respuesta, "adivina.respuesta", 24);
  if (Array.isArray(a.opciones) && a.respuesta && !a.opciones.map(norm).includes(norm(a.respuesta))) err.push("adivina.respuesta debe ser una de las opciones");

  // noticias
  if (!Array.isArray(sem.noticias) || sem.noticias.length !== 3) err.push("noticias: exactamente 3");
  else sem.noticias.forEach((n, i) => {
    const r = `noticias[${i}]`;
    txt(n.titular, `${r}.titular`, 64);
    if (contarPalabras(n.titular) > 8) err.push(`${r}.titular: máx. 8 palabras`);
    if (!ICONOS.includes(n.icono)) err.push(`${r}.icono: uno de ${ICONOS.join(", ")}`);
    num(n.cifra?.valor, `${r}.cifra.valor`);
    if (n.cifra?.antes !== undefined) num(n.cifra.antes, `${r}.cifra.antes`);
    txt(n.cifra?.etiqueta, `${r}.cifra.etiqueta`, 40);
    txt(n.significa, `${r}.significa`, 90);
    txt(n.fuente, `${r}.fuente (se ve en pantalla)`, 60);
    if (!esFecha(n.fecha)) err.push(`${r}.fecha: AAAA-MM-DD (fecha del dato, se ve en pantalla)`);
  });

  // bolsa
  const b = sem.bolsa || {};
  if (!Array.isArray(b.activos) || b.activos.length < 6 || b.activos.length > 8) err.push("bolsa.activos: entre 6 y 8");
  else {
    b.activos.forEach((x, i) => { txt(x.nombre, `bolsa.activos[${i}].nombre`, 18); num(x.pct, `bolsa.activos[${i}].pct`); });
    const mapa = Object.fromEntries(b.activos.map((x) => [norm(x.nombre), x.pct]));
    for (const o of a.opciones || []) if (!(norm(o) in mapa)) err.push(`adivina.opciones: «${o}» no está en bolsa.activos (mismo nombre)`);
    if (a.respuesta && Array.isArray(a.opciones) && norm(a.respuesta) in mapa) {
      const max = Math.max(...a.opciones.map((o) => mapa[norm(o)]).filter((v) => v !== undefined));
      if (mapa[norm(a.respuesta)] !== max) err.push("adivina.respuesta no es la opción con mayor % en bolsa.activos");
    }
  }
  txt(b.fuente, "bolsa.fuente (pie con cierre y fuente)", 90);

  // cartera
  const c = sem.cartera || {};
  num(c.base_eur, "cartera.base_eur");
  if (!Array.isArray(c.carteras) || c.carteras.length !== 3) err.push("cartera.carteras: exactamente 3");
  else c.carteras.forEach((k, i) => {
    const r = `cartera.carteras[${i}]`;
    txt(k.nombre, `${r}.nombre`, 34);
    num(k.pct, `${r}.pct`);
    if (k.acumulado !== undefined) num(k.acumulado, `${r}.acumulado`);
    if (!Array.isArray(k.composicion) || !k.composicion.length) err.push(`${r}.composicion: lista [{n,p}]`);
    else {
      const s = k.composicion.reduce((q, x) => q + (Number(x.p) || 0), 0);
      if (Math.abs(s - 100) > 0.01) err.push(`${r}.composicion: suma ${s} (debe ser 100)`);
    }
  });

  // interacción, próxima semana y cierre
  txt(sem.interaccion?.pregunta, "interaccion.pregunta", 40);
  txt(sem.interaccion?.envio, "interaccion.envio", 50);
  if (!Array.isArray(sem.proxima?.citas) || sem.proxima.citas.length !== 3) err.push("proxima.citas: exactamente 3");
  else sem.proxima.citas.forEach((q, i) => { if (!esFecha(q.fecha)) err.push(`proxima.citas[${i}].fecha: AAAA-MM-DD`); txt(q.texto, `proxima.citas[${i}].texto`, 60); });
  txt(sem.cierre?.cita, "cierre.cita", 30);

  // voz
  let palabras = 0;
  for (const clave of ORDEN) {
    const v = vozEscena(sem, clave);
    if (clave !== "sting" && !v.length) err.push(`voz de la escena «${clave}»: falta (texto o lista de frases)`);
    v.forEach((t) => { if (typeof t !== "string" || !t.trim()) err.push(`voz de «${clave}»: frase vacía`); else palabras += contarPalabras(t); });
  }
  if (palabras > VOZ_PALABRAS_MAX) aviso.push(`guion hablado: ${palabras} palabras (orientativo ${VOZ_PALABRAS_MAX}; el tope real son ${MAX_TOTAL} s)`);
  if (sem.cartera && !/ficticia/i.test(JSON.stringify(sem.cartera.rotulo || "cartera modelo ficticia"))) aviso.push("cartera.rotulo debería decir «ficticia»");
  return { err, aviso, palabras };
}
