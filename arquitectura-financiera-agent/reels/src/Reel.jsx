import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from "remotion";
import { calcularTimeline, limpiar, normalizar } from "./timeline.js";

// ---------- Marca (wiki/marca/imagen-renovada-2026-12.md §5) ----------
const C = { navy: "#1c2333", ink: "#0a0a0f", gold: "#c9a84c", cream: "#f4efe6", gray: "#6b7280", grayL: "#9ca3af" };
const F = { serif: "'Playfair Display', serif", mono: "'DM Mono', monospace", syne: "'Syne', sans-serif" };
const HANDLE = "@arquitectura_financieralife";

// Zona segura Reels: libre ~250 px arriba y ~350 px abajo.
const SAFE_TOP = 250;
const SAFE_BOTTOM = 350;
const W = 1080;
const H = 1920;
const MX = 80; // margen lateral
const BOX_W = W - MX * 2; // 920

const fontFace = `
*{font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1;}
@font-face{font-family:'Playfair Display';font-weight:900;src:url(${staticFile("fonts/playfair-display-latin-900-normal.woff2")}) format('woff2');}
@font-face{font-family:'Playfair Display';font-weight:700;src:url(${staticFile("fonts/playfair-display-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:400;src:url(${staticFile("fonts/dm-mono-latin-400-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:500;src:url(${staticFile("fonts/dm-mono-latin-500-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:700;src:url(${staticFile("fonts/syne-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:800;src:url(${staticFile("fonts/syne-latin-800-normal.woff2")}) format('woff2');}
`;

// Tema por escena: ritmo navy / crema / dorado (cierre).
const TEMA = {
  gancho: { bg: C.navy, fg: C.cream, acc: C.gold, sec: C.grayL, grid: "rgba(201,168,76,.05)", tag: C.gold },
  base: { bg: C.navy, fg: C.cream, acc: C.gold, sec: C.grayL, grid: "rgba(201,168,76,.05)", tag: C.gold },
  significa: { bg: C.cream, fg: C.navy, acc: "#8a6d1f", sec: C.gray, grid: "rgba(28,35,51,.06)", tag: C.navy },
  puedes: { bg: C.navy, fg: C.cream, acc: C.gold, sec: C.grayL, grid: "rgba(201,168,76,.05)", tag: C.gold },
  cierre: { bg: C.gold, fg: C.ink, acc: C.ink, sec: "#3b3114", grid: "rgba(10,10,15,.07)", tag: C.ink },
};
// Etiquetas por tipo de reel: noticia (la noticia y tu bolsillo) o explicador (finanzas de cada día).
const ETIQUETAS_TIPO = {
  noticia: { gancho: "LA NOTICIA Y TU BOLSILLO", base: "QUÉ HA PASADO" },
  explicador: { gancho: "FINANZAS DE CADA DÍA", base: "CÓMO FUNCIONA" },
};
const ETIQUETA = {
  gancho: "LA NOTICIA Y TU BOLSILLO",
  base: "QUÉ HA PASADO",
  significa: "QUÉ SIGNIFICA PARA TI",
  puedes: "QUÉ PUEDES HACER",
  cierre: "GUÁRDALO",
};

// ---------- Utilidades ----------
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fechaES = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
};
const numES = (v, dec = 0) => {
  const [ent, frac] = Math.abs(v).toFixed(dec).split(".");
  const miles = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${v < 0 ? "-" : ""}${miles}${frac ? "," + frac : ""}`;
};

// Tamaño de fuente que cabe en ancho x alto (estimación por nº de caracteres).
function fit(texto, { width = BOX_W, maxH, max, min, charW = 0.52, lh = 1.2 }) {
  const len = limpiar(texto).length;
  for (let s = max; s >= min; s -= 2) {
    const perLine = Math.max(1, Math.floor(width / (s * charW)));
    const lines = Math.ceil(len / perLine) + 0.3; // margen por cortes de palabra
    if (lines * s * lh <= maxH) return s;
  }
  return min;
}

// Texto palabra a palabra con entrada (fade + subida). **dorado** = énfasis.
const Palabras = ({ texto, size, family, weight, color, acc, delay = 0, lh = 1.2, italic = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const partes = texto.split(/(\*\*[^*]+\*\*)/).filter(Boolean);
  const palabras = [];
  partes.forEach((p) => {
    const enf = p.startsWith("**");
    limpiar(p).split(/\s+/).filter(Boolean).forEach((w) => palabras.push({ w, enf }));
  });
  const paso = Math.min(3, Math.floor(40 / Math.max(1, palabras.length)) || 1);
  return (
    <div style={{ fontFamily: family, fontWeight: weight, fontSize: size, lineHeight: lh, color, fontStyle: italic ? "italic" : "normal" }}>
      {palabras.map((p, i) => {
        const pr = spring({ frame: frame - delay - i * paso, fps, config: { damping: 200 }, durationInFrames: 14 });
        return (
          <span key={i} style={{ display: "inline-block", marginRight: "0.28em", opacity: pr, transform: `translateY(${(1 - pr) * 28}px)`, color: p.enf ? acc : color }}>
            {p.w}
          </span>
        );
      })}
    </div>
  );
};

const Etiqueta = ({ children, color, delay = 0 }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame - delay, [0, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const x = interpolate(frame - delay, [0, 12], [-30, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ opacity: o, transform: `translateX(${x}px)`, fontFamily: F.syne, fontWeight: 800, fontSize: 34, letterSpacing: 4, color, borderLeft: `6px solid ${color}`, paddingLeft: 22, marginBottom: 44 }}>
      {children}
    </div>
  );
};

// Logo: 7 barras de logo-af-horizontal.png dibujadas en SVG (el PNG lleva fondo y el texto recortado).
const Marca = ({ color }) => {
  const alturas = [14, 20, 28, 20, 34, 40, 30];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <svg width="62" height="46" viewBox="0 0 62 46">
        {alturas.map((h, i) => (
          <g key={i}>
            <rect x={i * 9} y={42 - h} width="6" height={h} fill={color} opacity={0.35} />
            <rect x={i * 9} y={42 - h} width="6" height="4" fill={color} />
          </g>
        ))}
        <rect x="0" y="43" width="60" height="3" fill={color} />
      </svg>
      <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 30, letterSpacing: 4, color, opacity: 0.8 }}>ARQUITECTURA FINANCIERA</div>
    </div>
  );
};

// ---------- Escenas ----------
const Gancho = ({ e, t, tipo }) => {
  const size = fit(e.texto, { maxH: 760, max: 112, min: 68, lh: 1.14, charW: 0.54 });
  return (
    <>
      <Etiqueta color={t.tag}>{ETIQUETAS_TIPO[tipo].gancho}</Etiqueta>
      <Palabras texto={e.texto} size={size} family={F.serif} weight={900} color={t.fg} acc={t.acc} delay={8} lh={1.14} />
    </>
  );
};

const Base = ({ e, t, tipo, fuente, fecha }) => {
  const frame = useCurrentFrame();
  const c = e.cifra;
  const tFuente = interpolate(frame, [45, 58], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // Pie: noticia = fuente + fecha del dato; explicador = fuente si la hay, o aviso de ejemplo ilustrativo.
  const pie = tipo === "noticia" || fuente ? (
    <>
      Fuente: {fuente}
      {fecha && (
        <>
          <br />
          Fecha del dato: {fechaES(fecha)}
        </>
      )}
    </>
  ) : (
    <>{e.nota || "Ejemplo ilustrativo con cifras redondeadas."}</>
  );
  let cifraEl = null;
  if (c) {
    const dec = c.decimales ?? 0;
    const final = `${c.prefijo || ""}${numES(c.valor, dec)}${c.sufijo || ""}`;
    const size = fit(final, { maxH: 260, max: 230, min: 120, charW: 0.6, lh: 1 });
    const p = interpolate(frame, [10, 55], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
    const actual = `${c.prefijo || ""}${numES(c.valor * p, dec)}${c.sufijo || ""}`;
    const pop = spring({ frame: frame - 6, fps: 30, config: { damping: 14 } });
    cifraEl = (
      <>
        <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: size, lineHeight: 1, color: t.acc, transform: `scale(${0.9 + 0.1 * pop})`, transformOrigin: "left center", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
          {actual}
        </div>
        {c.etiqueta && <div style={{ fontFamily: F.mono, fontSize: 38, color: t.sec, marginTop: 12, marginBottom: 40, opacity: tFuente }}>{c.etiqueta}</div>}
      </>
    );
  }
  return (
    <>
      <Etiqueta color={t.tag}>{ETIQUETAS_TIPO[tipo].base}</Etiqueta>
      {cifraEl}
      <Palabras texto={e.texto} size={c ? fit(e.texto, { maxH: 330, max: 58, min: 44, lh: 1.25 }) : fit(e.texto, { maxH: 700, max: 76, min: 48, lh: 1.25 })} family={F.serif} weight={700} color={t.fg} acc={t.acc} delay={c ? 30 : 8} lh={1.25} />
      <div style={{ marginTop: 44, opacity: c ? tFuente : 1, fontFamily: F.mono, fontSize: 32, lineHeight: 1.45, color: t.sec, borderTop: `2px solid rgba(201,168,76,.35)`, paddingTop: 22 }}>{pie}</div>
    </>
  );
};

const Significa = ({ e, t }) => {
  const size = fit(e.texto, { maxH: 820, max: 88, min: 56, lh: 1.2, charW: 0.53 });
  return (
    <>
      <Etiqueta color={t.tag}>{ETIQUETA.significa}</Etiqueta>
      <Palabras texto={e.texto} size={size} family={F.serif} weight={700} color={t.fg} acc={t.acc} delay={8} />
    </>
  );
};

const Puedes = ({ e, t }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pasos = e.pasos || [];
  const size = fit(e.texto, { maxH: 300, max: 72, min: 50, lh: 1.2 });
  const base = 8 + limpiar(e.texto).split(/\s+/).length * 3 + 8;
  return (
    <>
      <Etiqueta color={t.tag}>{ETIQUETA.puedes}</Etiqueta>
      <Palabras texto={e.texto} size={size} family={F.serif} weight={700} color={t.fg} acc={t.acc} delay={8} />
      <div style={{ marginTop: 56, display: "flex", flexDirection: "column", gap: 34 }}>
        {pasos.map((p, i) => {
          const d = base + i * 18;
          const pr = spring({ frame: frame - d, fps, config: { damping: 200 }, durationInFrames: 16 });
          const tam = fit(p, { width: BOX_W - 70, maxH: 170, max: 52, min: 40, charW: 0.6, lh: 1.25 });
          return (
            <div key={i} style={{ display: "flex", gap: 24, alignItems: "flex-start", opacity: pr, transform: `translateX(${(1 - pr) * -40}px)` }}>
              <div style={{ fontFamily: F.mono, fontSize: 34, color: t.acc, marginTop: tam * 0.2 }}>◆</div>
              <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: tam, lineHeight: 1.25, color: t.fg }}>{limpiar(p)}</div>
            </div>
          );
        })}
      </div>
    </>
  );
};

const Cierre = ({ e, t, reel }) => {
  const frame = useCurrentFrame();
  const size = fit(e.texto, { maxH: 520, max: 88, min: 56, lh: 1.15, charW: 0.53 });
  const o = interpolate(frame, [30, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
      <Etiqueta color={t.tag}>{(e.cta || "Guárdalo").toUpperCase()}</Etiqueta>
      <Palabras texto={e.texto} size={size} family={F.serif} weight={900} color={t.fg} acc={t.fg} delay={6} lh={1.15} />
      <div style={{ opacity: o, marginTop: 56, fontFamily: F.syne, fontWeight: 800, fontSize: 34, color: t.fg, whiteSpace: "nowrap" }}>{HANDLE}</div>
      <div style={{ opacity: o, marginTop: 18, fontFamily: F.mono, fontSize: 30, color: t.sec }}>{e.aviso || "Educación, no recomendación."}</div>
    </>
  );
};

const Escena = ({ clave, reel }) => {
  const e = reel.escenas[clave];
  const t = TEMA[clave];
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 5], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: t.bg }}>
      {/* rejilla fina de 60 px */}
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${t.grid} 1px, transparent 1px), linear-gradient(90deg, ${t.grid} 1px, transparent 1px)`, backgroundSize: "60px 60px" }} />
      <div style={{ position: "absolute", left: MX, top: SAFE_TOP + 10 }}>
        <Marca color={clave === "significa" ? C.navy : clave === "cierre" ? C.ink : C.gold} />
      </div>
      <div style={{ position: "absolute", left: MX, width: BOX_W, top: SAFE_TOP + 130, height: H - SAFE_TOP - SAFE_BOTTOM - 130 - 90, display: "flex", flexDirection: "column", justifyContent: "center", opacity: fade }}>
        {clave === "gancho" && <Gancho e={e} t={t} tipo={reel.tipo} />}
        {clave === "base" && <Base e={e} t={t} tipo={reel.tipo} fuente={reel.fuente} fecha={reel.fecha} />}
        {clave === "significa" && <Significa e={e} t={t} />}
        {clave === "puedes" && <Puedes e={e} t={t} />}
        {clave === "cierre" && <Cierre e={e} t={t} reel={reel} />}
      </div>
      {/* pie dentro de la zona segura: handle + marca de EJEMPLO */}
      <div style={{ position: "absolute", left: MX, width: BOX_W, top: H - SAFE_BOTTOM - 70, display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: F.mono, fontSize: 30, color: t.sec }}>
        <span>{clave === "cierre" ? "" : HANDLE}</span>
        {reel.ejemplo && <span style={{ fontFamily: F.syne, fontWeight: 800, letterSpacing: 4, color: t.tag, border: `3px solid ${t.tag}`, padding: "6px 18px" }}>EJEMPLO</span>}
      </div>
    </AbsoluteFill>
  );
};

// Barra de progreso fina (6 px) justo encima de la zona inferior de la interfaz.
const Progreso = ({ tl }) => {
  const frame = useCurrentFrame();
  const esc = tl.escenas.find((s) => frame >= s.desde && frame < s.desde + s.frames) || tl.escenas[tl.escenas.length - 1];
  const color = esc.clave === "significa" ? C.navy : esc.clave === "cierre" ? C.ink : C.gold;
  const pct = Math.min(1, (frame + 1) / tl.totalFrames);
  return (
    <div style={{ position: "absolute", left: MX, width: BOX_W, top: H - SAFE_BOTTOM - 6, height: 6, background: `${color}33`, borderRadius: 3 }}>
      <div style={{ width: `${pct * 100}%`, height: "100%", background: color, borderRadius: 3 }} />
    </div>
  );
};

export const Reel = ({ reel: bruto }) => {
  const reel = normalizar(bruto);
  const tl = calcularTimeline(reel);
  return (
    <AbsoluteFill style={{ background: C.navy }}>
      <style>{fontFace}</style>
      {tl.escenas.map((s) => (
        <Sequence key={s.clave} from={s.desde} durationInFrames={s.frames}>
          <Escena clave={s.clave} reel={reel} />
        </Sequence>
      ))}
      <Progreso tl={tl} />
    </AbsoluteFill>
  );
};
