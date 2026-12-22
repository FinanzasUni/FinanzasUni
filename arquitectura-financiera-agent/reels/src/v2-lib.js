// Lógica pura del reel semanal v2 (composición SemanalV2): línea de tiempo por planos, subtítulos y validación.
// La usan Remotion (calculateMetadata y composición) y render-semanal-v2.mjs (validación, voz y mezcla de audio).
export const FPS = 30;
export const MAX_TOTAL = 75; // tope del semanal (Diego, 2026-12-13)
export const VOZ_PALABRAS_MAX = 150;
export const LEAD = 0.04; // s entre el inicio del plano y la voz
export const TAIL = 0.08; // s tras la última palabra
export const MIN_PLANO = 1.2; // s
export const TIPOS = ["slam", "opciones", "sting", "numero", "contador", "texto", "linea", "barras", "foco", "tablero", "cartera", "anillo", "botones", "avion", "calendario", "cierre"];
export const SFX = ["whoosh", "tic", "ding", "golpe", "riser", "pop", "sting"];
export const FX = ["destello", "glitch", "sacudida", "deslizar"];
export const FONDOS = ["gradiente", "particulas", "cuadricula", "velas"];

export const limpiar = (t = "") => String(t).replace(/\*\*/g, "");
export const contarPalabras = (t = "") => limpiar(t).trim().split(/\s+/).filter(Boolean).length;
export const VOZ_ESTIMADA = 2.7;

// "nombre", "nombre@seg" o "nombre@seg:arg"  (p. ej. "destello@0.3:oro")
export function parseFx(s) {
  const m = String(s).match(/^(\w+)(?:@([\d.]+))?(?::(\w+))?$/);
  return m ? { n: m[1], t: Number(m[2] || 0), arg: m[3] || null } : { n: String(s), t: 0, arg: null };
}

export const listarSegmentosV2 = (plan) => plan.planos.filter((p) => p.voz).map((p) => ({ clave: p.id, idx: 0, texto: limpiar(p.voz) }));

export function manifiestoEstimadoV2(plan) {
  return listarSegmentosV2(plan).map((s) => {
    const ws = s.texto.split(/\s+/).filter(Boolean);
    const d = ws.length / VOZ_ESTIMADA + 0.25;
    return { ...s, dur: d, archivo: null, palabras: ws.map((w, i) => ({ w, t0: (i / ws.length) * (d - 0.25), t1: ((i + 1) / ws.length) * (d - 0.25) })) };
  });
}

// manifest: [{clave: idPlano, idx:0, texto, dur, archivo, palabras:[{w,t0,t1}]}] (de voz_semanal.py)
export function calcularV2(plan, manifest) {
  const m = manifest && manifest.length ? manifest : manifiestoEstimadoV2(plan);
  let desde = 0;
  const planos = plan.planos.map((p) => {
    const seg = m.find((x) => x.clave === p.id);
    const seg_s = Math.max(MIN_PLANO, p.dur || 0, seg ? LEAD + seg.dur + TAIL : 0);
    const frames = Math.round(seg_s * FPS);
    const palabras = seg ? seg.palabras.map((w) => ({ w: w.w, f0: desde + Math.round((LEAD + w.t0) * FPS), f1: desde + Math.round((LEAD + w.t1) * FPS) })) : [];
    const r = {
      ...p, desdeValor: p.desde, desde, frames, seg: frames / FPS, palabras,
      vozAudio: seg && seg.archivo ? { archivo: seg.archivo, ms: Math.round(((desde / FPS) + LEAD) * 1000) } : null,
      sfxAbs: (p.sfx || []).map((x) => ({ s: x.s, v: x.v ?? 1, ms: Math.round((desde / FPS + x.t) * 1000) })),
      fxP: (p.fx || []).map(parseFx),
    };
    desde += frames;
    return r;
  });
  return { planos, totalFrames: desde, totalSeg: desde / FPS };
}

// Subtítulos: bloques de 2-3 palabras (reparto parejo dentro de cada frase). Cada bloque = {f0, f1, ws:[{w,f0}]}.
export const SUB_MAX_CHARS = 17;
export function bloquesSub(tl) {
  const out = [];
  for (const p of tl.planos) {
    const ws = p.palabras;
    if (!ws.length) continue;
    // Máx. 3 palabras y SUB_MAX_CHARS caracteres por bloque (a 72 px no caben más en 880 px; 2026-12-20)
    const grupos = [];
    let g = [];
    for (const x of ws) {
      const largo = [...g, x].map((y) => y.w).join(" ").length;
      if (g.length && (g.length >= 3 || largo > SUB_MAX_CHARS)) { grupos.push(g); g = []; }
      g.push(x);
    }
    if (g.length) grupos.push(g);
    const bl = grupos.map((gr) => ({ f0: gr[0].f0, ws: gr.map((x) => ({ w: x.w, f0: x.f0 })), fin: gr[gr.length - 1].f1 }));
    bl.forEach((b, j) => { b.f1 = j < bl.length - 1 ? bl[j + 1].f0 : Math.min(p.desde + p.frames, b.fin + 5); });
    out.push(...bl);
  }
  return out;
}

// ---------- Validación ----------
export function validarV2(plan) {
  const err = [], aviso = [], verificar = [];
  if (!plan || !Array.isArray(plan.planos)) return { err: ["planos: lista obligatoria"], aviso, verificar, palabras: 0 };
  const n = plan.planos.length;
  // formato "reel" (2026-12-20): reel suelto (no semanal), sin ticker, episodio ni cartera; 10-34 planos; lleva "serie"
  const esReel = plan.formato === "reel";
  if (esReel) {
    if (n < 10 || n > 34) err.push(`planos: ${n} (reel: admitido 10-34)`);
    if (!plan.serie) err.push("serie: obligatoria en formato reel (se muestra arriba a la derecha)");
    if (plan.planos.some((p) => p.rotulo) && !/ficticia/i.test(plan.cartera?.rotulo || "")) err.push("cartera.rotulo debe decir «ficticia» si algún plano lleva rotulo");
  } else {
  if (n < 20 || n > 34) err.push(`planos: ${n} (esperado 25-30 aprox.; admitido 20-34)`);
  if (!Number.isInteger(plan.episodio)) err.push("episodio: entero");
  if (!plan.semana?.desde || !plan.semana?.hasta) err.push("semana.desde / semana.hasta");
  if (!Array.isArray(plan.ticker) || plan.ticker.length < 4) err.push("ticker: lista de {n, pct} (>= 4)");
  if (!/ficticia/i.test(plan.cartera?.rotulo || "")) err.push("cartera.rotulo debe decir «ficticia»");
  }
  const ids = new Set();
  let palabras = 0;
  plan.planos.forEach((p, i) => {
    const r = `planos[${i}]${p.id ? " (" + p.id + ")" : ""}`;
    if (!p.id || ids.has(p.id)) err.push(`${r}: id obligatorio y único`);
    ids.add(p.id);
    if (!TIPOS.includes(p.tipo)) err.push(`${r}.tipo: uno de ${TIPOS.join(", ")}`);
    if (p.voz) palabras += contarPalabras(p.voz);
    if (p.dur !== undefined && (typeof p.dur !== "number" || p.dur < 0.8 || p.dur > 6)) err.push(`${r}.dur: 0,8-6 s`);
    for (const f of p.fx || []) if (!FX.includes(parseFx(f).n)) err.push(`${r}.fx «${f}»: ${FX.join(", ")}`);
    for (const s of p.sfx || []) if (!SFX.includes(s.s) || typeof s.t !== "number") err.push(`${r}.sfx: {t, s} con s en ${SFX.join(", ")}`);
    if (p.clip && p.clip.q && typeof p.politico !== "boolean") err.push(`${r}.politico: true/false obligatorio en planos con clip (bancos centrales, tipos, impuestos, aranceles, presupuestos y elecciones = true)`);
    if (p.verificar) verificar.push(`${p.id}: ${p.verificar}`);
    const falta = (c) => { if (p[c] === undefined || p[c] === null || p[c] === "") err.push(`${r}.${c}: obligatorio en tipo ${p.tipo}`); };
    const req = { slam: ["texto"], opciones: ["opciones", "pregunta"], sting: ["texto"], numero: ["n", "texto"], contador: ["valor", "etiqueta"], texto: ["texto", "fuente"], linea: ["puntos", "pct", "etiqueta"], barras: ["items"], foco: ["nombre", "pct"], tablero: ["items", "fase", "revelar"], cartera: ["nombre", "pct", "euros"], anillo: ["nombre", "composicion", "pct", "euros"], botones: ["opciones", "texto"], avion: ["texto"], calendario: ["dias", "foco", "citas"], cierre: ["cta", "cita", "aviso"] }[p.tipo] || [];
    req.forEach(falta);
    if (p.tipo === "anillo" && p.composicion && Math.abs(p.composicion.reduce((q, x) => q + x.p, 0) - 100) > 0.01) err.push(`${r}.composicion: debe sumar 100`);
    if (p.tipo === "contador" && !p.fuente && !p.etiqueta) err.push(`${r}: contador sin etiqueta`);
  });
  if (palabras > VOZ_PALABRAS_MAX) aviso.push(`guion hablado: ${palabras} palabras (orientativo <= ${VOZ_PALABRAS_MAX}; el tope real son ${MAX_TOTAL} s)`);
  return { err, aviso, verificar, palabras };
}
