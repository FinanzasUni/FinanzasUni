// Línea de tiempo del vídeo de YouTube «Tu primera nómina» y de sus shorts (voz por frase -> escenas con «cues»).
export const FPS = 30;

// Escenas y frases canónicas (el orden importa: las frases anteriores al recorte de un short cuentan como «ya ocurridas»).
export const CANON = {
  hook: ["g1", "g2", "g3", "g4", "g5"],
  regla: ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9"],
  ejemplo: ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "e10", "e11"],
  adapta: ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "a10"],
  resumen: ["s1", "s2", "s3", "s4", "s5"],
  cta: ["c1", "c2", "c3", "c4"],
  aviso: ["z1"],
};
const rango = (tipo, de, a) => { const c = CANON[tipo]; return c.slice(c.indexOf(de), c.indexOf(a) + 1); };

export const MODOS = {
  wide: { layout: "wide", pausa: 1.05, inicio: 0.6, outro: 0, escenas: [
    { tipo: "hook", ids: CANON.hook, lead: 0, tail: 0.9 },
    { tipo: "regla", ids: CANON.regla, lead: 2.2, tail: 1.0 },
    { tipo: "ejemplo", ids: CANON.ejemplo, lead: 2.2, tail: 1.0 },
    { tipo: "adapta", ids: CANON.adapta, lead: 2.2, tail: 1.0 },
    { tipo: "resumen", ids: CANON.resumen, lead: 0.8, tail: 1.5 },
    { tipo: "cta", ids: CANON.cta, lead: 0.5, tail: 1.5 },
    { tipo: "aviso", ids: CANON.aviso, lead: 0.5, tail: 5 },
  ] },
  A: { layout: "tall", short: "A", pausa: 0.9, inicio: 0.3, outro: 4, escenas: [{ tipo: "ejemplo", ids: rango("ejemplo", "e1", "e7"), lead: 0.3, tail: 0.8 }] },
  B: { layout: "tall", short: "B", pausa: 0.9, inicio: 0.3, outro: 4, escenas: [{ tipo: "ejemplo", ids: rango("ejemplo", "e4", "e11"), lead: 0.3, tail: 0.8 }] },
  C: { layout: "tall", short: "C", pausa: 0.9, inicio: 0.3, outro: 4.6, escenas: [{ tipo: "adapta", ids: rango("adapta", "a1", "a7"), lead: 0.3, tail: 1.6 }] },
};


// ---- Vídeo 3: fondo de emergencia ----
const FCANON = {
  hook3: ["h1", "h2", "h3", "h4", "h5", "h6"],
  que3: ["q1", "q2", "q3", "q4", "q5", "q6", "q7"],
  cuanto3: ["k1", "k2", "k3", "k4", "k5", "k6", "k7", "k8", "k9", "k10", "k11"],
  donde3: ["d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8", "d9", "d10", "d11", "d12", "d13", "d14"],
  resumen3: ["r1", "r2", "r3", "r4", "r5", "r6"],
  cta: ["u1", "u2", "u3", "u4"],
  aviso: ["z1"],
};
const frango = (tipo, de, a) => { const c = FCANON[tipo]; return c.slice(c.indexOf(de), c.indexOf(a) + 1); };
const FMODOS = {
  wide: { layout: "wide", pausa: 0.9, inicio: 0.6, outro: 0, escenas: [
    { tipo: "hook3", ids: FCANON.hook3, lead: 0, tail: 0.9 },
    { tipo: "que3", ids: FCANON.que3, lead: 2.2, tail: 1.0 },
    { tipo: "cuanto3", ids: FCANON.cuanto3, lead: 2.2, tail: 1.0 },
    { tipo: "donde3", ids: FCANON.donde3, lead: 2.2, tail: 1.0 },
    { tipo: "resumen3", ids: FCANON.resumen3, lead: 0.8, tail: 2.5 },
    { tipo: "cta", ids: FCANON.cta, lead: 0.5, tail: 1.5 },
    { tipo: "aviso", ids: FCANON.aviso, lead: 0.5, tail: 5 },
  ] },
  A: { layout: "tall", short: "A", pausa: 1.1, inicio: 0.3, outro: 5.2, escenas: [{ tipo: "cuanto3", ids: frango("cuanto3", "k5", "k8"), lead: 0.4, tail: 2.5 }] },
  B: { layout: "tall", short: "B", pausa: 0.9, inicio: 0.3, outro: 4.6, escenas: [{ tipo: "cuanto3", ids: frango("cuanto3", "k8", "k11"), lead: 0.3, tail: 1.2 }] },
  C: { layout: "tall", short: "C", pausa: 0.9, inicio: 0.3, outro: 4.6, escenas: [{ tipo: "donde3", ids: frango("donde3", "d1", "d9"), lead: 0.3, tail: 1.2 }] },
};
export const VIDEOS = { nomina: { CANON, MODOS }, fondo: { CANON: FCANON, MODOS: FMODOS } };

// Texto mostrado a partir de las palabras habladas: fusiona «cincuenta, treinta, veinte» -> 50/30/20, handle, miles y «%».
export function mostrar(palabras) {
  const out = [];
  for (let i = 0; i < palabras.length; i++) {
    const p = palabras[i], w = p.w;
    const lw = (k) => (palabras[i + k]?.w || "").toLowerCase().replace(/[^a-záéíóúñ]/g, "");
    const fin = (s) => (s.match(/[.,;:!?…]+$/) || [""])[0];
    if (lw(0) === "cincuenta" && lw(1) === "treinta" && lw(2) === "veinte") {
      out.push({ w: "50/30/20" + fin(palabras[i + 2].w), t0: p.t0, t1: palabras[i + 2].t1 }); i += 2; continue;
    }
    if (lw(0) === "arroba" && lw(1) === "arquitectura" && lw(2) === "financiera" && lw(3) === "life") {
      out.push({ w: "@arquitectura_financieralife" + fin(palabras[i + 3].w), t0: p.t0, t1: palabras[i + 3].t1 }); i += 3; continue;
    }
    const FR = [[["dos", "mil", "ochocientos", "ochenta"], "2.880"], [["mil", "doscientos"], "1.200"], [["trescientos", "sesenta"], "360"], [["doscientos", "cuarenta"], "240"], [["seiscientos"], "600"]];
    const hit = FR.find(([ws]) => ws.every((x, k) => lw(k) === x));
    if (hit) { const n = hit[0].length; out.push({ w: hit[1] + fin(palabras[i + n - 1].w), t0: p.t0, t1: palabras[i + n - 1].t1 }); i += n - 1; continue; }
    if (w === "%" && out.length) { const u = out[out.length - 1]; u.w += " %"; u.t1 = Math.max(u.t1, p.t1); continue; }
    let m = w.replace(/^(\d)(\d{3})(?!\d)/, "$1.$2");
    out.push({ w: m, t0: p.t0, t1: p.t1 });
  }
  return out;
}

// manifest: {id: {dur, palabras:[{w,t0,t1}]}}  ->  {total, escenas:[{tipo,t0,t1,cues,fins}], palabras:[{w,t0,t1}], audio:[{id,t0}], outro}
export function construir(modoId, manifest, opciones = {}) {
  const V = VIDEOS[opciones.video || "nomina"];
  const m = { ...V.MODOS[modoId], ...opciones };
  let cur = m.inicio;
  const escenas = [], palabras = [], audio = [], frases = [];
  for (const e of m.escenas) {
    const t0 = cur; cur += e.lead;
    const abs = {}, absFin = {};
    e.ids.forEach((id, k) => {
      const d = manifest[id]; if (!d) throw new Error("falta la frase " + id);
      abs[id] = cur; absFin[id] = cur + d.dur;
      if (d.wav !== null) audio.push({ id, t0: cur });
      const pal = mostrar(d.palabras.map((p) => ({ w: p.w, t0: cur + p.t0, t1: cur + p.t1 })));
      pal.forEach((p) => palabras.push({ ...p, id }));
      frases.push({ id, t0: cur, t1: cur + d.dur, palabras: pal });
      cur += d.dur + (k < e.ids.length - 1 ? m.pausa : 0);
    });
    const t1 = cur + e.tail; cur = t1;
    const cues = {}, fins = {};
    V.CANON[e.tipo].forEach((id) => {
      if (id in abs) { cues[id] = abs[id] - t0; fins[id] = absFin[id] - t0; }
      else if (V.CANON[e.tipo].indexOf(id) < V.CANON[e.tipo].indexOf(e.ids[0])) { cues[id] = -999; fins[id] = -998; }
      else { cues[id] = 9999; fins[id] = 10000; }
    });
    escenas.push({ tipo: e.tipo, t0, t1, cues, fins, short: m.short || null });
  }
  const total = cur + (m.outro || 0);
  return { video: opciones.video || "nomina", layout: m.layout, short: m.short || null, total, outro: m.outro ? { t0: cur, t1: total } : null, escenas, palabras, audio, frases };
}

// Subtítulos SRT por frases (máx. ~2 líneas de 42 caracteres)
export function aSrt(tl) {
  const f = (s) => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), mi = Math.floor(ms / 60000) % 60, se = Math.floor(ms / 1000) % 60, r = ms % 1000; const z = (n, l = 2) => String(n).padStart(l, "0"); return `${z(h)}:${z(mi)}:${z(se)},${z(r, 3)}`; };
  let n = 1, out = "";
  for (const fr of tl.frases) {
    let cur = [];
    const vol = () => { if (!cur.length) return; const txt = cur.map((p) => p.w).join(" "); const mid = txt.length > 42 ? txt.lastIndexOf(" ", Math.ceil(txt.length / 2)) : -1; const t = mid > 0 ? txt.slice(0, mid) + "\n" + txt.slice(mid + 1) : txt; out += `${n++}\n${f(cur[0].t0)} --> ${f(cur[cur.length - 1].t1 + 0.12)}\n${t}\n\n`; cur = []; };
    for (const p of fr.palabras) { cur.push(p); if (cur.map((x) => x.w).join(" ").length > 70) vol(); }
    vol();
  }
  return out;
}
