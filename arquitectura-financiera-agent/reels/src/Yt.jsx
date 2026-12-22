import React, { createContext, useContext } from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";

// Vídeo de YouTube «Tu primera nómina» (16:9) y shorts (9:16). Marca: wiki/marca/imagen-renovada-2026-12.md.
// Props: { tl: línea de tiempo de yt-lib.construir, etiquetaIA: bool } (solo voz + animación a pantalla completa)
const C = { navy: "#1c2333", ink: "#0a0a0f", gold: "#c9a84c", cream: "#f4efe6", gray: "#6b7280", grayL: "#9ca3af" };
const F = { serif: "'Playfair Display', serif", mono: "'DM Mono', monospace", syne: "'Syne', sans-serif" };
const fontFace = `
*{font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1;}
@font-face{font-family:'Playfair Display';font-weight:900;src:url(${staticFile("fonts/playfair-display-latin-900-normal.woff2")}) format('woff2');}
@font-face{font-family:'Playfair Display';font-weight:700;src:url(${staticFile("fonts/playfair-display-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:400;src:url(${staticFile("fonts/dm-mono-latin-400-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:500;src:url(${staticFile("fonts/dm-mono-latin-500-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:700;src:url(${staticFile("fonts/syne-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:800;src:url(${staticFile("fonts/syne-latin-800-normal.woff2")}) format('woff2');}
`;
export const HANDLE = "@arquitectura_financieralife";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const EO = Easing.out(Easing.cubic), EIO = Easing.inOut(Easing.cubic);
const P = (t, a, d = 0.6, e = EO) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: e });
const numES = (v) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const Lx = createContext({ tall: false });
const useL = () => useContext(Lx);

// Zona de trabajo: ancho 16:9 = 1700x760 desde (110,170); 9:16 = 880x920 desde (100,330) (zona segura de Reels/Shorts).
const stageOf = (tall) => (tall ? { x: 100, y: 420, w: 880, h: 840 } : { x: 110, y: 170, w: 1700, h: 760 });

// ---------- Iconos (trazo dorado) ----------
const ICONOS = {
  casa: <><path d="M8 30 L32 10 L56 30" /><path d="M14 27 V54 H50 V27" /><path d="M27 54 V38 H37 V54" /></>,
  cesta: <><path d="M8 26 H56 L50 54 H14 Z" /><path d="M20 26 L28 10 M44 26 L36 10" /><path d="M24 34 V46 M32 34 V46 M40 34 V46" /></>,
  bus: <><rect x="10" y="8" width="44" height="42" rx="8" /><path d="M10 30 H54" /><circle cx="21" cy="40" r="2.5" /><circle cx="43" cy="40" r="2.5" /><path d="M16 50 V57 M48 50 V57" /></>,
  entradas: <><path d="M6 20 H58 V28 a4 4 0 0 0 0 8 V44 H6 V36 a4 4 0 0 0 0 -8 Z" /><path d="M22 20 V44" strokeDasharray="3 4" /></>,
  mando: <><rect x="6" y="20" width="52" height="26" rx="13" /><path d="M20 27 V39 M14 33 H26" /><circle cx="43" cy="30" r="2.5" /><circle cx="49" cy="36" r="2.5" /></>,
  pelicula: <><rect x="8" y="12" width="48" height="40" rx="4" /><path d="M20 12 V52 M44 12 V52 M8 24 H20 M8 38 H20 M44 24 H56 M44 38 H56" /></>,
  escudo: <><path d="M32 6 L54 14 V32 C54 44 44 54 32 58 C20 54 10 44 10 32 V14 Z" /><path d="M22 32 L30 40 L43 24" /></>,
  hucha: <><ellipse cx="30" cy="36" rx="22" ry="16" /><path d="M14 24 L18 13 L27 21" /><circle cx="43" cy="31" r="2" /><path d="M16 49 V57 M42 49 V57 M24 22 H36" /><path d="M52 31 C60 30 60 40 54 41" /></>,
  calendario: <><rect x="8" y="14" width="48" height="42" rx="5" /><path d="M8 26 H56 M20 8 V20 M44 8 V20" /><path d="M20 36 H26 M32 36 H38 M44 36 H48 M20 46 H26 M32 46 H38" /></>,
  check: <path d="M10 34 L26 50 L54 14" />,
  campana: <><path d="M14 46 H50 L44 38 V26 a12 12 0 0 0 -24 0 V38 Z" /><path d="M28 52 a4 4 0 0 0 8 0" /></>,
};
const Icono = ({ n, size = 90, color = C.gold, sw = 4, style }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", ...style }}>{ICONOS[n]}</svg>
);

// ---------- Piezas básicas ----------
const Etq = ({ children, color = C.gold, size = 34, style }) => (
  <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: size, letterSpacing: 5, color, textTransform: "uppercase", ...style }}>{children}</div>
);
const Titulo = ({ children, size = 100, color = C.cream, style }) => (
  <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: size, lineHeight: 1.06, color, textAlign: "center", ...style }}>{children}</div>
);
const Fade = ({ t, a, b = 1e9, d = 0.5, children, style, rise = 24 }) => {
  const i = P(t, a, d), o = 1 - P(t, b, 0.3);
  const v = Math.min(i, o);
  return <div style={{ opacity: v, transform: `translateY(${(1 - i) * rise}px)`, ...style }}>{children}</div>;
};
const Cuenta = ({ t, a, d = 0.9, de = 0, a2, sufijo = " €" }) => numES(de + (a2 - de) * P(t, a, d)) + sufijo;

// ---------- Barra de reparto ----------
const SEG = [
  { nom: "Necesidades", bg: C.cream, fg: C.navy },
  { nom: "Gustos", bg: C.grayL, fg: C.ink },
  { nom: "Ahorro", bg: C.gold, fg: C.ink },
];
function Barra({ w, h, pcts, vis = [1, 1, 1], dim = [1, 1, 1], pctSize, nombres = true, euros = null, eurosVis = [1, 1, 1], eurosSize, eurosHl = [1, 1, 1], tall }) {
  const xs = []; let ac = 0;
  pcts.forEach((p) => { xs.push({ x0: (w * ac) / 100, ww: (w * p) / 100 }); ac += p; });
  return (
    <div style={{ position: "relative", width: w }}>
      {euros && (
        <div style={{ position: "relative", height: eurosSize * 1.3 }}>
          {euros.map((e, i) => (
            <div key={i} style={{ position: "absolute", left: xs[i].x0, width: xs[i].ww, textAlign: "center", bottom: 0, opacity: eurosVis[i] * (0.35 + 0.65 * eurosHl[i]), transform: `translateY(${(1 - eurosVis[i]) * 30}px) scale(${0.9 + 0.1 * eurosHl[i] + (eurosHl[i] > 1 ? 0 : 0)})` }}>
              <span style={{ fontFamily: F.serif, fontWeight: 900, fontSize: eurosSize, color: i === 2 ? C.gold : C.cream, whiteSpace: "nowrap" }}>{e}</span>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: "flex", width: w, height: h, border: `3px solid ${C.gold}55`, borderRadius: 18, overflow: "hidden", boxSizing: "border-box", background: "rgba(244,239,230,.04)" }}>
        {SEG.map((s, i) => (
          <div key={i} style={{ width: xs[i].ww * vis[i], height: "100%", background: s.bg, opacity: dim[i], display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", borderRight: i < 2 ? `3px solid ${C.navy}` : "none", boxSizing: "border-box" }}>
            <span style={{ fontFamily: F.serif, fontWeight: 900, fontSize: pctSize, color: s.fg, whiteSpace: "nowrap" }}>{Math.round(pcts[i])} %</span>
          </div>
        ))}
      </div>
      {nombres && (
        <div style={{ position: "relative", height: 56, marginTop: 12 }}>
          {SEG.map((s, i) => (
            <div key={i} style={{ position: "absolute", left: xs[i].x0, width: xs[i].ww, textAlign: "center", opacity: vis[i] * dim[i] }}>
              <Etq size={tall ? 20 : 32} color={i === 2 ? C.gold : C.cream} style={{ letterSpacing: tall ? 2 : 4 }}>{s.nom}</Etq>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
const centros = (w, pcts) => { let ac = 0; return pcts.map((p) => { const c = (w * (ac + p / 2)) / 100; ac += p; return c; }); };

// ---------- ESCENAS ----------
// Cada escena recibe: t (segundos locales), cues (inicio de cada frase en la escena), fins (fin), tall.
function Hook({ t, cues }) {
  const { tall } = useL();
  const ini = cues.g2 - 0.3, fin = cues.g3 + 1.0;
  const dec = P(t, ini, fin - ini, EIO);
  const val = Math.round(1200 * (1 - dec));
  const sh = dec > 0 && dec < 1 ? Math.sin(t * 40) * 3 * (1 - dec) : 0;
  const titulo = P(t, cues.g4 - 0.2, 0.7);
  const sz = tall ? 220 : 340;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: 1 - titulo, transform: `translateX(${sh}px) scale(${1 - 0.06 * titulo})`, textAlign: "center", display: tall ? "block" : "block" }}>
        <Etq size={tall ? 30 : 40} style={{ marginBottom: 10, opacity: P(t, 0.2, 0.5) }}>Tu primera nómina</Etq>
        <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: sz, color: dec > 0.85 ? C.grayL : C.gold, lineHeight: 1, opacity: P(t, 0, 0.5) }}>{numES(val)} €</div>
        <Fade t={t} a={cues.g3} d={0.4}>
          <Titulo size={tall ? 90 : 120} style={{ marginTop: 20 }}>¿Dónde se fue?</Titulo>
        </Fade>
      </div>
      <div style={{ position: "absolute", opacity: titulo, transform: `translateY(${(1 - titulo) * 40}px)`, textAlign: "center" }}>
        <Etq size={40} style={{ marginBottom: 24 }}>Regla 50/30/20 · con un ejemplo</Etq>
        <Titulo size={tall ? 110 : 150}>Tu primera nómina</Titulo>
        <Titulo size={tall ? 70 : 90} color={C.gold} style={{ fontStyle: "italic", fontWeight: 700, marginTop: 14 }}>qué hacer con ella</Titulo>
      </div>
    </AbsoluteFill>
  );
}

const Bloque = ({ t, n, texto, cue, d = 1.5 }) => {
  // Título de bloque: a pantalla grande al principio, luego se recoge arriba
  const grande = 1 - P(t, d - 0.5, 0.6, EIO);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: grande, transform: `scale(${0.9 + 0.1 * grande})`, pointerEvents: "none" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 340, color: "rgba(201,168,76,.18)", lineHeight: 0.8 }}>{n}</div>
          <Titulo size={110} style={{ marginTop: -60 }}>{texto}</Titulo>
        </div>
      </div>
    </>
  );
};

function Regla({ t, cues, fins }) {
  const st = stageOf(false);
  const W = 1560, H = 190;
  const xs = [0.5, 0.3, 0.2];
  const vis = [P(t, cues.r1 + 0.3, 0.9), P(t, cues.r1 + 1.6, 0.9), P(t, cues.r1 + 2.8, 0.9)];
  const hl = (i, c1, c2) => { const on = P(t, c1, 0.4) * (1 - P(t, c2, 0.4)); return 0.4 + 0.6 * on; };
  const dim = [hl(0, cues.r4, cues.r5), hl(1, cues.r5, cues.r6), hl(2, cues.r6, cues.r7)].map((v, i) => (t < cues.r4 ? 1 : t > cues.r7 ? 1 : v));
  const barraIn = P(t, cues.r1 - 0.2, 0.7);
  const cs = centros(W, [50, 30, 20]);
  const grupos = [
    { c: cues.r4, ic: [["casa", "Casa"], ["cesta", "Comida"], ["bus", "Transporte"]] },
    { c: cues.r5, ic: [["entradas", "Entradas"], ["mando", "Juegos"], ["pelicula", "Cine"]] },
    { c: cues.r6, ic: [["escudo", "Colchón"], ["hucha", "Ahorro"]] },
  ];
  return (
    <AbsoluteFill>
      <Bloque t={t} n="1" texto="La regla" />
      <div style={{ position: "absolute", left: st.x, top: st.y, width: st.w, height: st.h, opacity: P(t, 1.3, 0.6) }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
          <Etq size={44}>1 · La regla</Etq>
          <Etq size={30} color={C.grayL} style={{ letterSpacing: 3 }}>una guía, no una ley</Etq>
        </div>
        <div style={{ marginTop: 120, marginLeft: (st.w - W) / 2, opacity: barraIn, transform: `translateY(${(1 - barraIn) * 40}px)` }}>
          <Barra w={W} h={H} pcts={[50, 30, 20]} vis={vis} dim={dim} pctSize={92} tall={false} />
          <div style={{ position: "relative", height: 200, marginTop: 10 }}>
            {grupos.map((g, gi) => (
              <div key={gi} style={{ position: "absolute", left: cs[gi] - 260, width: 520, display: "flex", justifyContent: "center", gap: 36, opacity: P(t, g.c, 0.5) * (t > cues.r7 ? 0.75 : 1) }}>
                {g.ic.map(([n, l], k) => (
                  <div key={n} style={{ textAlign: "center", opacity: P(t, g.c + 0.35 * k, 0.4), transform: `translateY(${(1 - P(t, g.c + 0.35 * k, 0.4)) * 24}px)` }}>
                    <Icono n={n} size={120} />
                    <div style={{ fontFamily: F.mono, fontSize: 26, color: C.cream, marginTop: 6 }}>{l}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <Fade t={t} a={cues.r8 - 0.1} style={{ position: "absolute", left: 0, right: 0, bottom: 20, display: "flex", justifyContent: "center" }}>
          <div style={{ background: C.gold, color: C.ink, fontFamily: F.syne, fontWeight: 800, fontSize: 50, padding: "22px 44px", borderRadius: 14, letterSpacing: 2 }}>
            NETO = lo que entra en tu cuenta
          </div>
        </Fade>
      </div>
    </AbsoluteFill>
  );
}

function Ejemplo({ t, cues, fins }) {
  const { tall } = useL();
  const st = stageOf(tall);
  const W = tall ? 880 : 1560, H = tall ? 160 : 170;
  const largo = !tall; // en el vídeo largo hay título de bloque
  const dx = largo ? 1.5 : 0;
  const pctSize = tall ? 66 : 86, eSize = tall ? 70 : 112;
  const barraIn = P(t, cues.e1 - 0.1 + dx * 0, 0.7);
  const eVis = [P(t, cues.e2 + 0.2, 0.5), P(t, cues.e3 + 0.2, 0.5), P(t, cues.e4 + 0.2, 0.5)];
  const hl = (c1, c2) => 0.4 + 0.6 * P(t, c1, 0.3) * (1 - P(t, c2, 0.3));
  // resalta el tramo que se está contando; al principio y al final (e5+) todo normal salvo el ahorro
  let eHl = [1, 1, 1];
  if (t < cues.e4 - 0.1) eHl = [hl(cues.e2, cues.e3), hl(cues.e3, cues.e4), 0.5];
  else if (t < cues.e8) eHl = [0.45, 0.45, 1];
  const fase1 = 1 - P(t, cues.e8 - 0.2, 0.5);
  const cs = centros(W, [50, 30, 20]);
  const cuota = (cs[2] || 0);
  // ficha «primero»: el chip de 240 € vuela a la hucha
  const vuelo = P(t, cues.e7 + 0.2, 1.3, EIO);
  const areaH = tall ? 380 : 270;
  const huchaS = tall ? 150 : 150;

  // fase 2
  const f2 = P(t, cues.e8 - 0.1, 0.6);
  const e10 = cues.e10, e10f = fins.e10;
  const m0 = e10 + 0.9, m1 = Math.max(m0 + 1, e10f - 1.1);
  const meses = Math.floor(P(t, m0, m1 - m0, Easing.linear) * 12 + 1e-6);
  const mesesN = t >= m1 ? 12 : meses;
  const formula = P(t, m1 + 0.1, 0.6);
  const NM = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
  const celda = tall ? 130 : 150;
  const bloqueStyle = { position: "absolute", left: st.x, top: st.y, width: st.w, height: st.h };
  return (
    <AbsoluteFill>
      {largo && <Bloque t={t} n="2" texto="Con 1.200 €" />}
      {/* Fase 1: barra de 1.200 € y el 240 € que va primero */}
      <div style={{ ...bloqueStyle, opacity: (largo ? P(t, 1.3, 0.6) : 1) * fase1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Etq size={tall ? 34 : 44}>{largo ? "2 · Con 1.200 €" : "Con 1.200 € netos al mes"}</Etq>
          <Etq size={tall ? 26 : 30} color={C.grayL} style={{ letterSpacing: 3, border: `2px solid ${C.grayL}`, padding: "6px 14px", borderRadius: 8 }}>Ejemplo ficticio</Etq>
        </div>
        <div style={{ marginTop: tall ? 60 : 36, opacity: barraIn, transform: `translateY(${(1 - barraIn) * 40}px)`, marginLeft: (st.w - W) / 2 }}>
          <Barra w={W} h={H} pcts={[50, 30, 20]} dim={[1, 1, 1].map((v, i) => (eHl[i] < 1 ? 0.55 + 0.45 * eHl[i] : 1))} pctSize={pctSize} tall={tall}
            euros={["600 €", "360 €", "240 €"]} eurosSize={eSize} eurosVis={eVis} eurosHl={eHl} />
        </div>
        {/* Texto de apoyo por frase */}
        <div style={{ position: "absolute", left: 0, top: tall ? 530 : 540, width: tall ? st.w : st.w * 0.7, height: areaH }}>
          <Fade t={t} a={cues.e5} b={cues.e6 - 0.35}><Titulo size={tall ? 62 : 72} color={C.gold} style={{ textAlign: "left" }}>Ahora viene lo importante</Titulo></Fade>
          <Fade t={t} a={cues.e6} b={cues.e7 - 0.35} style={{ position: "absolute", top: 0, left: 0 }}>
            <Titulo size={tall ? 54 : 64} style={{ textAlign: "left" }}>Esos <span style={{ color: C.gold }}>240 €</span> no son{" "}
              <span style={{ textDecoration: "line-through", textDecorationColor: C.gold, textDecorationThickness: 5 }}>lo que sobra</span></Titulo>
          </Fade>
          <Fade t={t} a={cues.e7} b={cues.e8 - 0.35} style={{ position: "absolute", top: 0, left: 0 }}>
            <Titulo size={tall ? 60 : 72} style={{ textAlign: "left" }}>Son lo <span style={{ color: C.gold }}>primero</span> que apartas</Titulo>
            <Etq size={tall ? 32 : 40} color={C.cream} style={{ marginTop: 22 }}>El día que cobras</Etq>
          </Fade>
        </div>
        {/* Hucha bajo el tramo de ahorro y chip que baja */}
        <div style={{ position: "absolute", left: (st.w - W) / 2 + cuota - huchaS / 2 + (tall ? 0 : 0), top: tall ? 640 : 520, opacity: P(t, cues.e6, 0.6) }}>
          <Icono n="hucha" size={huchaS} sw={3.5} />
          <Fade t={t} a={cues.e7 + 1.4} style={{ position: "absolute", left: -20, width: huchaS + 40, textAlign: "center", top: huchaS + 6 }}><Etq size={tall ? 30 : 34} color={C.gold}>1.º</Etq></Fade>
        </div>
        <div style={{ position: "absolute", left: (st.w - W) / 2 + cuota - 85, top: (tall ? 380 : 380) + (tall ? 260 : 140) * vuelo, opacity: P(t, cues.e7 + 0.1, 0.2) * (1 - P(t, cues.e7 + 1.5, 0.3)), transform: `scale(${1 - 0.25 * vuelo})` }}>
          <div style={{ background: C.gold, color: C.ink, fontFamily: F.serif, fontWeight: 900, fontSize: tall ? 54 : 62, padding: "6px 22px", borderRadius: 14 }}>240 €</div>
        </div>
      </div>
      {/* Fase 2: págate a ti primero -> 12 meses -> 2.880 € */}
      <div style={{ ...bloqueStyle, opacity: f2 }}>
        <div style={{ textAlign: tall ? "center" : "left", height: tall ? 220 : 150, position: "relative" }}>
          <Fade t={t} a={cues.e8} b={cues.e9 - 0.35} style={{ position: "absolute", width: "100%" }}>
            <Titulo size={tall ? 92 : 110} color={C.gold} style={{ textAlign: tall ? "center" : "left" }}>Págate a ti primero</Titulo>
          </Fade>
          <Fade t={t} a={cues.e9} b={cues.e10 - 0.35} style={{ position: "absolute", width: "100%" }}>
            <Titulo size={tall ? 62 : 78} style={{ textAlign: tall ? "center" : "left" }}>Si esperas a ver qué queda, <span style={{ color: C.gold }}>casi nunca queda nada</span></Titulo>
          </Fade>
          <Fade t={t} a={cues.e10} b={cues.e11 - 0.35} style={{ position: "absolute", width: "100%" }}>
            <Titulo size={tall ? 70 : 90} style={{ textAlign: tall ? "center" : "left" }}>240 € al mes, <span style={{ color: C.gold }}>12 meses</span></Titulo>
          </Fade>
          <Fade t={t} a={cues.e11} style={{ position: "absolute", width: "100%" }}>
            <Titulo size={tall ? 70 : 90} style={{ textAlign: tall ? "center" : "left", fontStyle: "italic", fontWeight: 700 }}>Sin magia, <span style={{ color: C.gold }}>solo constancia</span></Titulo>
          </Fade>
        </div>
        <div style={{ display: "flex", flexDirection: tall ? "column" : "row", alignItems: "center", gap: tall ? 30 : 60, marginTop: tall ? 20 : 20, justifyContent: "space-between" }}>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${tall ? 4 : 6}, ${celda}px)`, gap: 14 }}>
            {NM.map((m, i) => {
              const on = i < mesesN;
              const a = on ? P(t, m0 + (i * (m1 - m0)) / 12, 0.3) : 0;
              return (
                <div key={m} style={{ height: tall ? 92 : 150, borderRadius: 14, border: `2px solid ${on ? C.gold : C.gold + "44"}`, background: on ? `rgba(201,168,76,${0.25 + 0.55 * a})` : "rgba(244,239,230,.04)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: `scale(${on ? 1 + 0.06 * (1 - a) : 1})` }}>
                  <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: tall ? 24 : 28, letterSpacing: 3, color: on ? C.ink : C.grayL }}>{m}</div>
                  <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: tall ? 26 : 32, color: on ? C.ink : C.gray }}>{on ? "+240" : "·"}</div>
                </div>
              );
            })}
          </div>
          <div style={{ textAlign: "center", minWidth: tall ? 0 : 420 }}>
            <Icono n="hucha" size={tall ? 110 : 190} sw={3.5} />
            <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: tall ? 100 : 140, color: C.gold, lineHeight: 1 }}>{numES(240 * mesesN)} €</div>
            <div style={{ fontFamily: F.mono, fontSize: tall ? 34 : 40, color: C.cream, marginTop: 14, opacity: formula, minHeight: 50 }}>240 € × 12 = 2.880 €</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Adapta({ t, cues, fins }) {
  const { tall } = useL();
  const st = stageOf(tall);
  const largo = !tall;
  const W = tall ? 880 : 1560, H = tall ? 130 : 170;
  const pctSize = tall ? 62 : 86;
  // reparto 50/30/20 -> 60/25/15
  const mover = P(t, cues.a3 + (fins.a3 - cues.a3) * 0.6, 1.4, EIO);
  const pcts = [50 + 10 * mover, 30 - 5 * mover, 20 - 5 * mover];
  const bIn = P(t, cues.a3 + 0.3, 0.6) * (1 - P(t, cues.a5 - 0.5, 0.3));
  // 5-10 %
  const ah = P(t, cues.a5 + 0.2, 0.7);
  const crece = P(t, cues.a6 + 0.8, 1.4, EIO);
  const pAh = 5 + 5 * crece;
  const check = P(t, cues.a6 + 2.4, 0.5, Easing.out(Easing.back(2)));
  const hasta7 = t < cues.a8 - 0.1;
  // truco automático
  const aut = P(t, cues.a8 - 0.1, 0.6) * (1 - P(t, cues.a10 - 0.1, 0.5));
  const flecha = P(t, cues.a8 + 1.2, 1.2, EIO);
  const sube = P(t, cues.a10, 0.7);
  const bs = { position: "absolute", left: st.x, top: st.y, width: st.w, height: st.h };
  return (
    <AbsoluteFill>
      {largo && <Bloque t={t} n="3" texto="Adáptala" />}
      <div style={{ ...bs, opacity: largo ? P(t, 1.3, 0.6) : 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Etq size={tall ? 34 : 44}>{largo ? "3 · Adáptala a tu vida" : "Si no te salen las cuentas"}</Etq>
        </div>
        {/* a1-a2: pregunta */}
        <Fade t={t} a={cues.a1} b={cues.a3 - 0.35} style={{ position: "absolute", left: 0, right: 0, top: tall ? 200 : 180 }}>
          <Titulo size={tall ? 100 : 130}>¿Y si no te salen las cuentas?</Titulo>
          <Fade t={t} a={cues.a2} style={{ marginTop: 20 }}><Titulo size={tall ? 70 : 90} color={C.gold} style={{ fontStyle: "italic", fontWeight: 700 }}>Pasa.</Titulo></Fade>
        </Fade>
        {/* a3-a4: la barra se redistribuye */}
        <div style={{ position: "absolute", left: (st.w - W) / 2, top: tall ? 130 : 130, opacity: bIn, transform: `translateY(${(1 - bIn) * 30}px)` }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, alignItems: "baseline" }}>
            <Etq size={tall ? 28 : 34} color={C.cream}>{mover < 0.5 ? "Lo habitual" : "Ciudad cara"}</Etq>
            <Etq size={tall ? 24 : 28} color={C.grayL} style={{ letterSpacing: 3, border: `2px solid ${C.grayL}`, padding: "6px 14px", borderRadius: 8 }}>Ejemplo</Etq>
          </div>
          <Barra w={W} h={H} pcts={pcts} pctSize={pctSize} tall={tall} />
          <Fade t={t} a={cues.a4} style={{ marginTop: tall ? 60 : 50 }}>
            <Titulo size={tall ? 78 : 96} style={{ fontStyle: "italic", fontWeight: 700 }}>Una guía, <span style={{ color: C.gold }}>no un examen</span></Titulo>
          </Fade>
        </div>
        {/* a5-a7: empezar por donde puedas */}
        <div style={{ position: "absolute", left: 0, right: 0, top: tall ? 120 : 120, opacity: ah * (hasta7 ? 1 : 1 - P(t, cues.a8 - 0.3, 0.4)) }}>
          <Titulo size={tall ? 74 : 92} style={{ marginBottom: 36 }}>Empieza por donde puedas</Titulo>
          <div style={{ width: W, margin: "0 auto", position: "relative" }}>
            <div style={{ height: tall ? 110 : 130, border: `3px solid ${C.gold}55`, borderRadius: 18, overflow: "hidden", background: "rgba(244,239,230,.04)", position: "relative" }}>
              <div style={{ width: `${pAh}%`, height: "100%", background: C.gold, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 16, boxSizing: "border-box" }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 22 }}>
              <Etq size={tall ? 30 : 36} color={C.gold}>Ahorro: {Math.round(pAh)} % de tu sueldo</Etq>
              <div style={{ opacity: check, transform: `scale(${0.6 + 0.4 * check})` }}><Icono n="check" size={tall ? 90 : 100} sw={6} /></div>
            </div>
          </div>
          <Fade t={t} a={cues.a7} style={{ marginTop: tall ? 60 : 50 }}>
            <Titulo size={tall ? 80 : 100} color={C.gold}>Empezar <span style={{ color: C.cream }}>&gt;</span> hacerlo perfecto</Titulo>
          </Fade>
        </div>
        {/* a8-a9: transferencia automática */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 80, opacity: aut }}>
          <Titulo size={tall ? 80 : 100} style={{ marginBottom: 40 }}>Transferencia <span style={{ color: C.gold }}>automática</span></Titulo>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: tall ? 20 : 50 }}>
            <div style={{ textAlign: "center" }}><Icono n="calendario" size={tall ? 150 : 200} sw={3.5} /><Etq size={tall ? 28 : 36} color={C.cream} style={{ marginTop: 12 }}>Día de cobro</Etq></div>
            <svg width={tall ? 140 : 420} height={60} viewBox="0 0 420 60"><line x1="10" y1="30" x2={10 + 380 * flecha} y2="30" stroke={C.gold} strokeWidth="8" strokeLinecap="round" /><polygon points="400,30 372,12 372,48" fill={C.gold} opacity={flecha > 0.95 ? 1 : 0} /></svg>
            <div style={{ textAlign: "center" }}><Icono n="hucha" size={tall ? 150 : 200} sw={3.5} /><Etq size={tall ? 28 : 36} color={C.cream} style={{ marginTop: 12 }}>Tu ahorro</Etq></div>
          </div>
        </div>
        {/* a10: sube el porcentaje */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 120, opacity: sube, transform: `translateY(${(1 - sube) * 30}px)`, textAlign: "center" }}>
          <Titulo size={tall ? 78 : 96}>Te suben el sueldo…</Titulo>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 30, marginTop: 40 }}>
            <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: tall ? 200 : 260, color: C.gold }}>% </div>
            <svg width="150" height="180" viewBox="0 0 20 24"><polygon points="10,1 19,13 13,13 13,23 7,23 7,13 1,13" fill={C.gold} transform={`translate(0,${(1 - sube) * 10})`} /></svg>
          </div>
          <Etq size={tall ? 34 : 44} color={C.cream}>sube un poco ese porcentaje</Etq>
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Resumen({ t, cues }) {
  const st = stageOf(false);
  const items = [
    { c: cues.s2, n: "1", txt: <>Usa tu sueldo <span style={{ color: C.gold }}>neto</span></> },
    { c: cues.s3, n: "2", txt: <><span style={{ color: C.gold }}>50 %</span> necesidades · <span style={{ color: C.gold }}>30 %</span> gustos · <span style={{ color: C.gold }}>20 %</span> ahorro</> },
    { c: cues.s4, n: "3", txt: <>Ahorro <span style={{ color: C.gold }}>primero</span> y adapta los porcentajes</> },
  ];
  const fin = P(t, cues.s5 - 0.1, 0.6);
  const W = 1560;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: st.x, top: st.y, width: st.w, height: st.h }}>
        <Etq size={44}>Resumen</Etq>
        <Fade t={t} a={cues.s1} b={cues.s2 - 0.4} style={{ position: "absolute", left: 0, right: 0, top: 260 }}><Titulo size={150}>Resumiendo</Titulo></Fade>
        <div style={{ marginTop: 60, opacity: 1 - P(t, cues.s5 - 0.45, 0.3), display: "flex", flexDirection: "column", gap: 44 }}>
          {items.map((it, i) => (
            <Fade key={i} t={t} a={it.c - 0.1} style={{ display: "flex", alignItems: "center", gap: 40 }}>
              <div style={{ width: 120, height: 120, borderRadius: 60, background: C.gold, color: C.ink, fontFamily: F.serif, fontWeight: 900, fontSize: 80, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{it.n}</div>
              <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 74, color: C.cream, lineHeight: 1.05 }}>{it.txt}</div>
            </Fade>
          ))}
        </div>
        <div style={{ position: "absolute", left: (st.w - W) / 2, top: 120, opacity: fin }}>
          <Titulo size={80} style={{ marginBottom: 50 }}>Con 1.200 €</Titulo>
          <Barra w={W} h={190} pcts={[50, 30, 20]} pctSize={92} euros={["600 €", "360 €", "240 €"]} eurosSize={120} />
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Cta({ t, cues: cu }) {
  const { tall, video } = useL();
  const cues = { c1: cu.c1 ?? cu.u1, c2: cu.c2 ?? cu.u2, c3: cu.c3 ?? cu.u3, c4: cu.c4 ?? cu.u4 };
  const pregunta = video === "fondo" ? "¿Cuántos meses de colchón tienes hoy?" : "¿Qué porcentaje ahorras ahora?";
  const click = P(t, cues.c1 + 1.6, 0.25, Easing.inOut(Easing.quad)) * (1 - P(t, cues.c1 + 1.85, 0.3));
  const suscrito = t > cues.c1 + 1.9;
  const aparece = P(t, cues.c1 - 0.1, 0.6);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 220, opacity: aparece, transform: `scale(${1 - 0.06 * click})`, display: "flex", alignItems: "center", gap: 24 }}>
        <div style={{ background: suscrito ? C.cream : C.gold, color: C.ink, fontFamily: F.syne, fontWeight: 800, fontSize: 70, letterSpacing: 3, padding: "30px 60px", borderRadius: 20, display: "flex", alignItems: "center", gap: 24 }}>
          {suscrito ? <Icono n="check" size={64} color={C.ink} sw={7} /> : null}
          {suscrito ? "SUSCRITO" : "SUSCRÍBETE"}
        </div>
        <Icono n="campana" size={90} sw={4} style={{ transform: `rotate(${suscrito ? Math.sin(t * 22) * 12 * (1 - P(t, cues.c1 + 2.6, 0.8)) : 0}deg)` }} />
      </div>
      <Fade t={t} a={cues.c2 - 0.1} b={cues.c3 - 0.4} style={{ position: "absolute", top: 480, textAlign: "center" }}>
        <Etq size={38} color={C.cream}>Post completo en Instagram</Etq>
        <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 70, color: C.gold, marginTop: 24 }}>{HANDLE}</div>
      </Fade>
      <Fade t={t} a={cues.c3} style={{ position: "absolute", top: 440, textAlign: "center", width: 1500 }}>
        <Etq size={34} color={C.gold} style={{ marginBottom: 24 }}>Guárdalo y cuéntame</Etq>
        <Titulo size={video === "fondo" ? 104 : 120}>{pregunta}</Titulo>
        <Fade t={t} a={cues.c4} style={{ marginTop: 40 }}><Etq size={40} color={C.grayL}>Te leo en comentarios</Etq></Fade>
      </Fade>
    </AbsoluteFill>
  );
}

function Aviso({ t }) {
  const a = P(t, 0.2, 0.6);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: a }}>
      <div style={{ textAlign: "center", maxWidth: 1500, border: `3px solid ${C.gold}66`, padding: "70px 90px", borderRadius: 24, background: "rgba(10,10,15,.45)" }}>
        <Etq size={34} style={{ marginBottom: 30 }}>Aviso</Etq>
        <Titulo size={84}>Contenido educativo, no es asesoramiento.</Titulo>
        <Titulo size={68} color={C.gold} style={{ marginTop: 34, fontWeight: 700 }}>Los números son un ejemplo ficticio.</Titulo>
      </div>
    </AbsoluteFill>
  );
}

const ESCENAS = { hook: Hook, regla: Regla, ejemplo: Ejemplo, adapta: Adapta, resumen: Resumen, cta: Cta, aviso: Aviso, hook3: Hook3, que3: Que3, cuanto3: Cuanto3, donde3: Donde3, resumen3: Resumen3 };

// ---------- Subtítulos palabra a palabra (shorts) ----------
function SubsPalabra({ palabras, tall }) {
  const f = useCurrentFrame(), { fps } = useVideoConfig();
  const t = f / fps;
  const i = palabras.findIndex((p) => t >= p.t0 && t < p.t1 + 0.12);
  let idx = i;
  if (idx < 0) { // entre palabras: mantén la última dicha si es muy reciente
    const prev = [...palabras].reverse().find((p) => p.t1 <= t);
    if (!prev || t - prev.t1 > 0.35) return null;
    idx = palabras.indexOf(prev);
  }
  // bloque de hasta 4 palabras que acaba en puntuación o a las 4
  let a = idx; while (a > 0 && idx - a < 3 && !/[.,;:!?…]$/.test(palabras[a - 1].w) && palabras[a - 1].id === palabras[idx].id) a--;
  let b = a; while (b + 1 < palabras.length && b - a < 3 && !/[.,;:!?…]$/.test(palabras[b].w) && palabras[b + 1].id === palabras[idx].id) b++;
  const bl = palabras.slice(a, b + 1);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1290, height: 190, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: "0 50px", alignContent: "center" }}>
      {/* Hueco en px (el em del contenedor es el heredado, ~16 px): 50 px; antes 32 px y el contorno de 10 px lo dejaba en ~22 (2026-12-14, «palabras muy juntas») */}
      {bl.map((p, k) => (
        <span key={a + k} style={{ display: "inline-block", margin: 0, fontFamily: F.syne, fontWeight: 800, fontSize: 80, lineHeight: 1.1, color: a + k === idx ? C.gold : C.cream, WebkitTextStroke: `10px ${C.navy}`, paintOrder: "stroke fill", textShadow: "0 4px 20px rgba(0,0,0,.5)", transform: a + k === idx ? "scale(1.06)" : "none" }}>{p.w.replace(/^[¿¡]+/, "").replace(/[.,;:!?…]+$/, "")}</span>
      ))}
    </div>
  );
}

function Outro({ t }) {
  const a = P(t, 0.1, 0.5);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: a }}>
      <div style={{ textAlign: "center", width: 900, marginTop: -80 }}>
        <Icono n="campana" size={150} sw={3.5} />
        <Titulo size={100} style={{ marginTop: 30 }}>Vídeo completo en YouTube</Titulo>
        <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 46, color: C.gold, marginTop: 34, lineHeight: 1.3 }}>· {HANDLE}</div>
        {/* Aviso legal en pantalla (verificador 2026-12-14) */}
        <div style={{ fontFamily: F.syne, fontWeight: 700, fontSize: 36, color: C.cream, opacity: 0.85, marginTop: 70, lineHeight: 1.3 }}>Contenido educativo, no es asesoramiento.</div>
      </div>
    </AbsoluteFill>
  );
}

// ---------- Marco común ----------
const Fondo = ({ tall }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navy}, #141a28)` }}>
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(201,168,76,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(201,168,76,.05) 1px, transparent 1px)", backgroundSize: "60px 60px", backgroundPosition: `${(f * 0.15) % 60}px ${(f * 0.1) % 60}px` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${50 + 20 * Math.sin(f / 120)}% ${40 + 15 * Math.cos(f / 150)}%, rgba(201,168,76,.10), transparent 55%)` }} />
    </AbsoluteFill>
  );
};

export const Yt = ({ tl, etiquetaIA = true }) => {
  const { fps, width } = useVideoConfig();
  const tall = tl.layout === "tall";
  const fr = (s) => Math.round(s * fps);
  return (
    <Lx.Provider value={{ tall, video: tl.video }}>
      <AbsoluteFill style={{ fontFamily: F.mono }}>
        <style>{fontFace}</style>
        <Fondo tall={tall} />
        {/* cabecera y pie */}
        <div style={{ position: "absolute", left: tall ? 100 : 110, top: tall ? 262 : 56, fontFamily: F.syne, fontWeight: 800, fontSize: tall ? 26 : 28, letterSpacing: 5, color: "rgba(201,168,76,.6)" }}>ARQUITECTURA FINANCIERA</div>
        {!tall && <div style={{ position: "absolute", right: 110, bottom: 44, fontFamily: F.mono, fontSize: 28, color: C.grayL }}>{HANDLE}</div>}
        {tl.escenas.map((e, i) => {
          const Comp = ESCENAS[e.tipo];
          return (
            <Sequence key={i} from={fr(e.t0)} durationInFrames={Math.max(1, fr(e.t1) - fr(e.t0))}>
              <EscenaT Comp={Comp} cues={e.cues} fins={e.fins} />
            </Sequence>
          );
        })}
        {tl.outro && (
          <Sequence from={fr(tl.outro.t0)} durationInFrames={fr(tl.outro.t1) - fr(tl.outro.t0)}>
            <OutroT />
          </Sequence>
        )}
        {tall && <SubsPalabra palabras={tl.palabras} tall />}
        {etiquetaIA && (
          <div style={{ position: "absolute", top: tall ? 190 : 44, right: tall ? "auto" : 110, left: tall ? 100 : "auto", display: "flex", alignItems: "center", gap: 12, background: "rgba(10,10,15,.82)", border: `2px solid ${C.gold}`, borderRadius: 40, padding: tall ? "10px 24px" : "10px 26px", fontFamily: F.syne, fontWeight: 700, fontSize: tall ? 28 : 30, color: C.cream }}>
            <span style={{ width: 14, height: 14, borderRadius: 7, background: C.gold, display: "inline-block" }} />Voz generada con IA
          </div>
        )}
      </AbsoluteFill>
    </Lx.Provider>
  );
};

const EscenaT = ({ Comp, cues, fins }) => { const f = useCurrentFrame(), { fps } = useVideoConfig(); return <Comp t={f / fps} cues={cues} fins={fins} />; };
const OutroT = () => { const f = useCurrentFrame(), { fps } = useVideoConfig(); return <Outro t={f / fps} />; };

// ---------- Miniatura 1280x720 (idea 1 del guion: cifra 1.200 € + barra 50/30/20) ----------
export const Miniatura = () => (
  <AbsoluteFill style={{ fontFamily: F.mono }}>
    <style>{fontFace}</style>
    <Fondo tall={false} />
    <div style={{ position: "absolute", left: 60, top: 40, fontFamily: F.syne, fontWeight: 800, fontSize: 26, letterSpacing: 5, color: "rgba(201,168,76,.7)" }}>ARQUITECTURA FINANCIERA</div>
    <div style={{ position: "absolute", left: 60, top: 100, fontFamily: F.syne, fontWeight: 800, fontSize: 34, letterSpacing: 5, color: C.cream }}>MI PRIMERA NÓMINA</div>
    <div style={{ position: "absolute", left: 50, top: 150, fontFamily: F.serif, fontWeight: 900, fontSize: 300, color: C.gold, lineHeight: 1 }}>1.200 €</div>
    <div style={{ position: "absolute", left: 60, top: 480, width: 1160 }}>
      <Barra w={1160} h={110} pcts={[50, 30, 20]} pctSize={62} euros={["600", "360", "240"]} eurosSize={64} nombres={false} tall={false} />
    </div>
    <div style={{ position: "absolute", right: 50, top: 70, background: C.gold, color: C.ink, fontFamily: F.serif, fontWeight: 900, fontSize: 50, padding: "8px 26px", borderRadius: 16, transform: "rotate(3deg)" }}>¿Y ahora qué?</div>
  </AbsoluteFill>
);

// =====================================================================
// Vídeo 3: fondo de emergencia
// =====================================================================
Object.assign(ICONOS, {
  llave: <><path d="M44 8 a13 13 0 0 0 -13 17 L9 47 a5 5 0 0 0 8 8 L39 33 a13 13 0 0 0 17 -13 L47 27 L39 25 L37 17 Z" /></>,
  cruz: <><rect x="8" y="8" width="48" height="48" rx="10" /><path d="M32 18 V46 M18 32 H46" /></>,
  nomina: <><rect x="10" y="10" width="44" height="44" rx="4" /><path d="M18 22 H46 M18 32 H40 M18 42 H30" /></>,
  paracaidas: <><path d="M6 28 a26 22 0 0 1 52 0 Z" /><path d="M6 28 L32 52 M58 28 L32 52 M32 28 L32 52" /><rect x="26" y="52" width="12" height="9" rx="2" /></>,
  reloj: <><circle cx="32" cy="32" r="24" /><path d="M32 15 V32 L44 39" /></>,
  sobre: <><rect x="6" y="14" width="52" height="36" rx="4" /><path d="M6 18 L32 37 L58 18" /></>,
  montana: <path d="M3 48 C12 8 22 8 28 30 C34 52 42 52 48 24 C52 10 58 12 61 22" />,
  factura: <><path d="M14 6 H50 V58 L42 52 L32 58 L22 52 L14 58 Z" /><path d="M22 20 H42 M22 30 H42 M22 40 H34" /></>,
  colchon: <><rect x="6" y="30" width="52" height="20" rx="10" /><path d="M16 30 V50 M48 30 V50 M26 30 V50 M38 30 V50" /></>,
});

const Capa = ({ t, a, b, top = 0, children, style }) => (
  <Fade t={t} a={a} b={b} style={{ position: "absolute", left: 0, right: 0, top, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", ...style }}>{children}</Fade>
);
const Tachado = ({ t, a, w = "100%", top = "50%" }) => (
  <div style={{ position: "absolute", left: 0, top, width: w, height: 8, background: C.gold, borderRadius: 4, transformOrigin: "left", transform: `scaleX(${P(t, a, 0.4)})`, boxShadow: "0 0 12px rgba(0,0,0,.6)" }} />
);
const Etiq2 = ({ children, tall }) => <Etq size={tall ? 28 : 36} color={C.cream} style={{ letterSpacing: 4 }}>{children}</Etq>;
const TagEj = ({ t, a, tall }) => <div style={{ opacity: P(t, a, 0.4) }}><Etq size={tall ? 26 : 30} color={C.grayL} style={{ letterSpacing: 3, border: `2px solid ${C.grayL}`, padding: "6px 14px", borderRadius: 8 }}>Ejemplo ficticio</Etq></div>;

function Hook3({ t, cues }) {
  const st = stageOf(false);
  const crack = P(t, cues.h1 + 0.5, 0.7);
  const title = P(t, cues.h4 - 0.2, 0.7);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: 1 - title, position: "absolute", inset: 0 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center", alignItems: "center", gap: 200 }}>
          <div style={{ opacity: P(t, 0.2, 0.5), transform: `rotate(${-4 * crack}deg)` }}>
            <svg width="230" height="400" viewBox="0 0 120 210" fill="none" stroke={C.gold} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="8" y="4" width="104" height="202" rx="16" /><rect x="16" y="22" width="88" height="160" rx="4" stroke={C.cream} strokeWidth="2" opacity=".5" />
              <path d="M70 22 L60 70 L84 96 L52 130 L70 182" stroke={C.cream} strokeWidth="3" strokeDasharray="400" strokeDashoffset={400 * (1 - crack)} />
              <path d="M60 70 L36 82 M84 96 L100 92 M52 130 L30 140" stroke={C.cream} strokeWidth="2" strokeDasharray="100" strokeDashoffset={100 * (1 - crack)} />
            </svg>
          </div>
          <Fade t={t} a={cues.h2} style={{ position: "relative" }}>
            <Icono n="nomina" size={300} sw={3} />
            <div style={{ position: "absolute", left: -10, top: 140, width: 320, height: 10, background: C.gold, transform: `rotate(-35deg) scaleX(${P(t, cues.h2 + 1.0, 0.4)})`, borderRadius: 5 }} />
          </Fade>
        </div>
        <Fade t={t} a={cues.h3} style={{ position: "absolute", left: 0, right: 0, top: 650, textAlign: "center" }}><Titulo size={120}>¿Con qué lo <span style={{ color: C.gold }}>pagas</span>?</Titulo></Fade>
      </div>
      <div style={{ position: "absolute", opacity: title, transform: `translateY(${(1 - title) * 40}px)`, textAlign: "center" }}>
        <Etq size={40} style={{ marginBottom: 24 }}>Hoy hablamos del</Etq>
        <Titulo size={160}>Fondo de emergencia</Titulo>
        <Titulo size={90} color={C.gold} style={{ fontStyle: "italic", fontWeight: 700, marginTop: 14 }}>cuánto y dónde</Titulo>
        <Fade t={t} a={cues.h6 - 0.2} style={{ marginTop: 34 }}><Etq size={34} color={C.grayL}>Sin nombrar productos</Etq></Fade>
      </div>
    </AbsoluteFill>
  );
}

function Que3({ t, cues }) {
  const st = stageOf(false);
  const ic = [["llave", "Avería"], ["cruz", "Gasto médico"], ["nomina", "Mes sin ingresos"]];
  const flo = Math.sin(t * 2.2) * 10;
  return (
    <AbsoluteFill>
      <Bloque t={t} n="1" texto="Qué es" />
      <div style={{ position: "absolute", left: st.x, top: st.y, width: st.w, height: st.h, opacity: P(t, 1.3, 0.6) }}>
        <Etq size={44}>1 · Qué es</Etq>
        <Capa t={t} a={cues.q1} b={cues.q3 - 0.35} top={120}>
          <Titulo size={86}>Dinero que apartas para <span style={{ color: C.gold }}>imprevistos de verdad</span></Titulo>
          <div style={{ display: "flex", gap: 120, marginTop: 70 }}>
            {ic.map(([n, l], k) => (
              <div key={n} style={{ position: "relative", textAlign: "center", opacity: P(t, cues.q2 + 0.5 * k, 0.4), transform: `translateY(${(1 - P(t, cues.q2 + 0.5 * k, 0.4)) * 30}px)` }}>
                <Icono n={n} size={170} sw={3.5} />
                {n === "nomina" && <div style={{ position: "absolute", left: -8, top: 78, width: 186, height: 8, background: C.cream, transform: "rotate(-35deg)", borderRadius: 4 }} />}
                <div style={{ fontFamily: F.mono, fontSize: 34, color: C.cream, marginTop: 12 }}>{l}</div>
              </div>
            ))}
          </div>
        </Capa>
        <Capa t={t} a={cues.q3} b={cues.q5 - 0.35} top={120}>
          <div style={{ display: "flex", gap: 90 }}>
            {["Vacaciones", "Rebajas"].map((x, k) => (
              <div key={x} style={{ position: "relative", background: "rgba(244,239,230,.08)", border: `3px solid ${C.gold}55`, borderRadius: 20, padding: "34px 60px" }}>
                <Titulo size={96}>{x}</Titulo>
                <Tachado t={t} a={cues.q3 + 0.7 + 0.5 * k} w="100%" top="52%" />
              </div>
            ))}
          </div>
          <Fade t={t} a={cues.q4} style={{ marginTop: 90 }}><Titulo size={110} color={C.gold}>Tampoco es una inversión</Titulo></Fade>
        </Capa>
        <Capa t={t} a={cues.q5} b={cues.q6 - 0.35} top={20}>
          <div style={{ transform: `translateY(${flo}px)` }}><Icono n="paracaidas" size={300} sw={3} /></div>
          <Icono n="hucha" size={150} sw={3.5} style={{ marginTop: 10 }} />
          <Titulo size={72} style={{ marginTop: 26 }}>Ojalá no lo uses, pero <span style={{ color: C.gold }}>tiene que abrirse</span></Titulo>
        </Capa>
        <Capa t={t} a={cues.q6} b={cues.q7 - 0.35} top={150}>
          <Titulo size={96}>Que no tengas que</Titulo>
          <Titulo size={130} color={C.gold} style={{ margin: "10px 0" }}>endeudarte</Titulo>
          <Titulo size={96}>ni vender con prisa</Titulo>
        </Capa>
        <Capa t={t} a={cues.q7} top={60}>
          <Icono n="colchon" size={260} sw={3.5} />
          <Titulo size={190} color={C.gold} style={{ marginTop: 10 }}>Colchón</Titulo>
          <Fade t={t} a={cues.q7 + 0.9}><Etq size={48} color={C.cream} style={{ marginTop: 20 }}>= tiempo para decidir</Etq></Fade>
        </Capa>
      </div>
    </AbsoluteFill>
  );
}

function Cuanto3({ t, cues, fins }) {
  const { tall } = useL();
  const st = stageOf(tall);
  const W = st.w, largo = !tall;
  const bs = { position: "absolute", left: st.x, top: st.y, width: st.w, height: st.h };
  const K = (id) => cues[id], F2 = (id) => fins[id];
  // fase 2: barras de meses
  const row = (k, n, a0, frac) => Array.from({ length: n }, (_, i) => P(t, a0 + (0.15 + frac * i) * 1, 0.35));
  const d6 = F2("k6") - K("k6"), d7 = F2("k7") - K("k7"), d8 = F2("k8") - K("k8");
  const r1 = Array.from({ length: 3 }, (_, i) => P(t, K("k6") + d6 * (0.15 + 0.17 * i), 0.4));
  const r2 = Array.from({ length: 6 }, (_, i) => P(t, K("k7") + d7 * (0.05 + 0.08 * i), 0.3));
  const v1 = P(t, K("k6") + d6 * 0.7, 0.4), v2 = P(t, K("k7") + d7 * 0.5, 0.4);
  const gasta = P(t, K("k8") + d8 * 0.3, 0.8, EIO);
  const queda = P(t, K("k8") + d8 * 0.55, 0.9, EIO);
  const valor1 = queda < 0.5 ? 2400 : 1600; // salto sin cifras intermedias (verificador 2026-12-14: salía «2.399 €»)
  const ch = W / 6, bh = tall ? 96 : 110;
  const rowTop = tall ? 150 : 190, gapY = tall ? 250 : 250;
  const Fila = ({ y, n, vis, label, valor, valColor = C.gold, drop }) => (
    <div style={{ position: "absolute", left: 0, top: y, width: W }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12, opacity: vis[0] }}>
        <Etq size={tall ? 30 : 38} color={C.cream}>{label}</Etq>
        <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: tall ? 78 : 96, color: valColor, lineHeight: 1 }}>{valor}</div>
      </div>
      <div style={{ display: "flex", gap: 8, width: W }}>
        {Array.from({ length: n }, (_, i) => {
          const gone = drop && i === n - 1;
          const o = vis[i], dd = gone ? gasta : 0;
          return (
            <div key={i} style={{ width: ch - 8, height: bh, borderRadius: 12, background: C.gold, opacity: o * (1 - 0.72 * dd), transform: `scale(${0.85 + 0.15 * o}) translateY(${-dd * 40}px)`, border: gone && dd > 0.1 ? `3px dashed ${C.cream}` : "none", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontFamily: F.serif, fontWeight: 900, fontSize: tall ? 34 : 44, color: C.ink }}>{gone && dd > 0.5 ? "−800" : "800"}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
  // fase 3: calendario de 12 meses
  const d10 = F2("k10") - K("k10");
  const mA = K("k10") + 0.3, mB = K("k10") + d10 * 0.42, mC = K("k10") + d10 * 0.52, mD = F2("k10") - 0.3;
  const lit = (i) => (i < 4 ? P(t, mA + ((mB - mA) * i) / 4, 0.25) : P(t, mC + ((mD - mC) * (i - 4)) / 8, 0.25));
  const cols = tall ? 4 : 12, cw = Math.floor((W - 10 * (cols - 1)) / cols);
  return (
    <AbsoluteFill>
      {largo && <Bloque t={t} n="2" texto="Cuánto" />}
      <div style={{ ...bs, opacity: largo ? P(t, 1.3, 0.6) : 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Etq size={tall ? 34 : 44}>{largo ? "2 · Cuánto" : "Fondo de emergencia"}</Etq>
          <TagEj t={t} a={K("k5") - 0.2} tall={tall} />
        </div>
        {/* k1-k2 */}
        <Capa t={t} a={K("k1")} b={K("k3") - 0.35} top={150}>
          <Titulo size={190}>¿Cuánto?</Titulo>
          <Fade t={t} a={K("k2")} style={{ marginTop: 30 }}><Etq size={46} color={C.gold}>Guía orientativa: 3 a 6 meses de gastos esenciales</Etq></Fade>
        </Capa>
        {/* k3-k4: esenciales vs no esenciales */}
        <Capa t={t} a={K("k3")} b={K("k5") - 0.35} top={110}>
          <div style={{ display: "flex", gap: 140, alignItems: "flex-start" }}>
            <div style={{ width: 700, textAlign: "center" }}>
              <Etq size={44} color={C.gold} style={{ marginBottom: 40 }}>Esenciales</Etq>
              <div style={{ display: "flex", justifyContent: "center", gap: 40 }}>
                {[["casa", "Casa"], ["cesta", "Comida"], ["bus", "Transporte"], ["factura", "Facturas"]].map(([n, l], k) => (
                  <div key={n} style={{ opacity: P(t, K("k4") + 0.4 * k, 0.4) }}><Icono n={n} size={130} /><div style={{ fontFamily: F.mono, fontSize: 28, color: C.cream, marginTop: 8 }}>{l}</div></div>
                ))}
              </div>
              <Fade t={t} a={K("k4") + 2.2} style={{ marginTop: 40 }}><Etq size={34} color={C.cream}>Lo que pagas sí o sí</Etq></Fade>
            </div>
            <div style={{ width: 600, textAlign: "center", opacity: P(t, K("k3") + 0.9, 0.5) }}>
              <Etq size={44} color={C.grayL} style={{ marginBottom: 40 }}>No esenciales</Etq>
              <div style={{ position: "relative", display: "flex", justifyContent: "center", gap: 40 }}>
                {[["entradas", "Ocio"], ["mando", "Caprichos"]].map(([n, l]) => (
                  <div key={n}><Icono n={n} size={130} color={C.grayL} /><div style={{ fontFamily: F.mono, fontSize: 28, color: C.grayL, marginTop: 8 }}>{l}</div></div>
                ))}
                <Tachado t={t} a={K("k3") + 1.8} w="100%" top="38%" />
              </div>
            </div>
          </div>
        </Capa>
        {/* k5-k8: 800 € al mes y barras de 3 y 6 meses */}
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: st.h, opacity: Math.min(P(t, K("k5") - 0.1, 0.5), 1 - P(t, K("k9") - 0.35, 0.3)) }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: tall ? 60 : 70, textAlign: "center" }}>
            <span style={{ fontFamily: F.serif, fontWeight: 900, fontSize: tall ? 100 : 130, color: C.gold }}>800 €</span>
            <span style={{ fontFamily: F.serif, fontWeight: 700, fontSize: tall ? 50 : 66, color: C.cream }}> al mes</span>
            <div><Etq size={tall ? 26 : 32} color={C.grayL}>de gastos esenciales</Etq></div>
          </div>
          <Fila y={rowTop + (tall ? 70 : 60)} n={3} vis={r1} label="3 meses" valor={numES(valor1) + " €"} drop />
          <Fila y={rowTop + (tall ? 70 : 60) + gapY} n={6} vis={r2} label="6 meses" valor="4.800 €" />
          <div style={{ position: "absolute", left: 0, width: W, top: rowTop + (tall ? 70 : 60) + 2 * gapY - (tall ? 30 : 10), textAlign: "center", opacity: queda }}>
            <Etq size={tall ? 34 : 42} color={C.cream}>Un mes sin ingresos: −800 € · <span style={{ color: C.gold, whiteSpace: "nowrap" }}>te quedan 1.600 €</span></Etq>
          </div>
        </div>
        {/* k9-k11: empieza por un mes */}
        <Capa t={t} a={K("k9")} top={0} style={{ height: st.h }}>
          <Titulo size={tall ? 78 : 100} color={C.gold} style={{ marginTop: tall ? 70 : 50 }}>Empieza por un mes: 800 €</Titulo>
          <Fade t={t} a={K("k10")} style={{ marginTop: 26 }}><Etq size={tall ? 36 : 46} color={C.cream}>Ahorrando 200 € al mes</Etq></Fade>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: tall ? 1 - P(t, K("k11") - 0.3, 0.3) : 1 }}>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${cw}px)`, gap: 10, marginTop: tall ? 44 : 60, opacity: P(t, K("k10") - 0.1, 0.4) }}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = lit(i);
              return (
                <div key={i} style={{ height: tall ? 104 : 130, borderRadius: 14, border: `2px solid ${a > 0 ? C.gold : C.gold + "44"}`, background: a > 0 ? `rgba(201,168,76,${0.3 + 0.6 * a})` : "rgba(244,239,230,.04)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: tall ? 24 : 24, letterSpacing: 2, color: a > 0 ? C.ink : C.grayL }}>MES {i + 1}</div>
                  <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: tall ? 28 : 30, color: a > 0 ? C.ink : C.gray }}>{a > 0 ? "+200" : "·"}</div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: tall ? 36 : 40, display: "flex", flexDirection: tall ? "column" : "row", gap: tall ? 14 : 100, alignItems: "center" }}>
            <div style={{ opacity: lit(3) }}><Titulo size={tall ? 56 : 64}>4 meses = <span style={{ color: C.gold }}>800 €</span></Titulo></div>
            <div style={{ opacity: lit(11) }}><Titulo size={tall ? 56 : 64}>12 meses = <span style={{ color: C.gold }}>2.400 €</span></Titulo></div>
          </div>
          </div>
          <Fade t={t} a={K("k11")} style={tall ? { position: "absolute", left: 0, right: 0, top: 330 } : { marginTop: 34 }}><Titulo size={tall ? 62 : 70} style={{ fontStyle: "italic", fontWeight: 700 }}>Sin prisa, <span style={{ color: C.gold }}>una guía, no un examen</span></Titulo></Fade>
        </Capa>
      </div>
    </AbsoluteFill>
  );
}

function Donde3({ t, cues }) {
  const { tall } = useL();
  const st = stageOf(tall);
  const largo = !tall, K = (id) => cues[id];
  const ic = tall ? 150 : 200, tS = tall ? 110 : 150;
  const Cond = ({ n, titulo, children }) => (
    <>
      <Etq size={tall ? 34 : 40} color={C.cream}>Condición {n}</Etq>
      <Titulo size={tS} color={C.gold} style={{ marginTop: 6 }}>{titulo}</Titulo>
      {children}
    </>
  );
  const items = [
    ["Comisiones", K("d10") + 0.9],
    ["Si hay permanencia", K("d10") + 1.8],
    ["Depósitos cubiertos por el Fondo de Garantía de Depósitos: hasta 100.000 € por titular y entidad", K("d10") + 2.8],
  ];
  const use = P(t, K("d13") + 0.2, 0.9, EIO), rep = P(t, K("d14") + 0.4, 1.2, EIO);
  const fill = 100 - 65 * use + 65 * rep;
  return (
    <AbsoluteFill>
      {largo && <Bloque t={t} n="3" texto="Dónde" />}
      <div style={{ position: "absolute", left: st.x, top: st.y, width: st.w, height: st.h, opacity: largo ? P(t, 1.3, 0.6) : 1 }}>
        <div style={{ opacity: 1 - P(t, K("d3") - 0.35, 0.3) }}><Etq size={tall ? 34 : 44}>{largo ? "3 · Dónde: 3 condiciones" : "3 condiciones"}</Etq></div>
        <Capa t={t} a={K("d1")} b={K("d3") - 0.35} top={tall ? 160 : 150}>
          <Titulo size={tall ? 100 : 140}>¿Y dónde lo guardas?</Titulo>
          <Fade t={t} a={K("d2")} style={{ marginTop: 40 }}><Etq size={tall ? 36 : 46} color={C.gold}>Sin productos: 3 condiciones</Etq></Fade>
        </Capa>
        <Capa t={t} a={K("d3")} b={K("d5") - 0.35} top={tall ? 90 : 70}>
          <Cond n="1" titulo="Separado">
            <div style={{ display: "flex", alignItems: "center", gap: tall ? 40 : 100, marginTop: tall ? 60 : 50 }}>
              <div style={{ textAlign: "center", opacity: P(t, K("d3") + 0.8, 0.4) }}><Icono n="sobre" size={ic} color={C.cream} /><Etq size={tall ? 28 : 34} color={C.cream} style={{ marginTop: 14 }}>Día a día</Etq></div>
              <div style={{ width: 6, height: ic, background: `${C.gold}88`, borderRadius: 3, opacity: P(t, K("d4"), 0.4) }} />
              <div style={{ textAlign: "center", opacity: P(t, K("d4") + 0.2, 0.4) }}><Icono n="sobre" size={ic} /><Etq size={tall ? 28 : 34} color={C.gold} style={{ marginTop: 14 }}>Imprevistos</Etq></div>
            </div>
          </Cond>
        </Capa>
        <Capa t={t} a={K("d5")} b={K("d7") - 0.35} top={tall ? 90 : 70}>
          <Cond n="2" titulo="Disponible">
            <div style={{ display: "flex", alignItems: "center", gap: tall ? 30 : 60, marginTop: tall ? 60 : 50 }}>
              <Icono n="reloj" size={tall ? 190 : 250} sw={3.5} />
              <Fade t={t} a={K("d6")}><Titulo size={tall ? 100 : 140}>1-2 <span style={{ color: C.gold }}>días</span></Titulo></Fade>
            </div>
          </Cond>
        </Capa>
        <Capa t={t} a={K("d7")} b={K("d10") - 0.35} top={tall ? 60 : 40}>
          <Cond n="3" titulo="Fuera de mercados">
            <div style={{ display: "flex", alignItems: "center", gap: tall ? 50 : 100, marginTop: tall ? 40 : 40 }}>
              <div style={{ position: "relative" }}><Icono n="montana" size={ic} color={C.grayL} /><Tachado t={t} a={K("d7") + 1.2} w="115%" top="46%" /></div>
              <Icono n="escudo" size={ic} />
            </div>
            <Fade t={t} a={K("d8")} style={{ marginTop: 34 }}><Titulo size={tall ? 56 : 64}>No está para crecer, <span style={{ color: C.gold }}>está para estar</span></Titulo></Fade>
            <Fade t={t} a={K("d9")} style={{ marginTop: 20 }}><Etq size={tall ? 36 : 46} color={C.cream}>Por eso no es para invertir</Etq></Fade>
          </Cond>
        </Capa>
        {/* d10-d11: comprobaciones */}
        <Capa t={t} a={K("d10")} b={K("d12") - 0.35} top={20}>
          <Etq size={44} color={C.cream}>Antes de elegir, mira</Etq>
          <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 32, alignItems: "flex-start", width: 1500 }}>
            {items.map(([x, a], k) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 30, opacity: P(t, a, 0.4), textAlign: "left" }}>
                <div style={{ flex: "none", width: 70, height: 70, borderRadius: 35, background: C.gold, display: "flex", alignItems: "center", justifyContent: "center" }}><Icono n="check" size={44} color={C.ink} sw={8} /></div>
                <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: k === 2 ? 52 : 72, color: C.cream, lineHeight: 1.1 }}>{x}</div>
              </div>
            ))}
          </div>
          <Fade t={t} a={K("d11")} style={{ marginTop: 50 }}><div style={{ border: `3px solid ${C.gold}`, borderRadius: 16, padding: "22px 44px" }}><Titulo size={54}>Menores: <span style={{ color: C.gold }}>con tus padres o tutores</span></Titulo></div></Fade>
        </Capa>
        {/* d12-d14: ponle nombre, transferencia, usar y reponer */}
        <Capa t={t} a={K("d12")} top={20}>
          <Etq size={40} color={C.gold}>Un truco</Etq>
          <Titulo size={100} style={{ marginTop: 10 }}>Ponle nombre: <span style={{ color: C.gold }}>Imprevistos</span></Titulo>
          <div style={{ display: "flex", alignItems: "center", gap: 50, marginTop: 40 }}>
            <div style={{ textAlign: "center" }}><Icono n="calendario" size={170} sw={3.5} /><Etq size={30} color={C.cream} style={{ marginTop: 10 }}>Día de cobro</Etq></div>
            <svg width="330" height="50" viewBox="0 0 330 50"><line x1="8" y1="25" x2={8 + 290 * P(t, K("d12") + 1.5, 1.2, EIO)} y2="25" stroke={C.gold} strokeWidth="8" strokeLinecap="round" /><polygon points="322,25 296,8 296,42" fill={C.gold} opacity={P(t, K("d12") + 2.6, 0.2)} /></svg>
            <div style={{ textAlign: "center" }}><Icono n="hucha" size={170} sw={3.5} /><Etq size={30} color={C.cream} style={{ marginTop: 10 }}>Imprevistos</Etq></div>
          </div>
          <Fade t={t} a={K("d13")} style={{ marginTop: 40, width: 1000 }}>
            <div style={{ height: 64, border: `3px solid ${C.gold}55`, borderRadius: 14, overflow: "hidden", background: "rgba(244,239,230,.04)" }}><div style={{ width: `${fill}%`, height: "100%", background: C.gold }} /></div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}><Etq size={32} color={C.cream}>Lo usas</Etq><Etq size={32} color={C.gold}>Lo repones</Etq></div>
          </Fade>
        </Capa>
      </div>
    </AbsoluteFill>
  );
}

function Resumen3({ t, cues }) {
  const st = stageOf(false);
  const it = [
    { c: cues.r2, n: "1", txt: <>Es para <span style={{ color: C.gold }}>imprevistos de verdad</span></> },
    { c: cues.r3, n: "2", txt: <><span style={{ color: C.gold }}>3 a 6 meses</span> de gastos esenciales</>, sub: { c: cues.r4, txt: "Con 800 € al mes: 2.400 € como mínimo" } },
    { c: cues.r5, n: "3", txt: <><span style={{ color: C.gold }}>Separado</span>, <span style={{ color: C.gold }}>disponible</span> y <span style={{ color: C.gold }}>fuera de mercados</span></> },
  ];
  const fin = P(t, cues.r6 - 0.1, 0.6);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: st.x, top: st.y, width: st.w, height: st.h }}>
        <Etq size={44}>Resumen</Etq>
        <Fade t={t} a={cues.r1} b={cues.r2 - 0.4} style={{ position: "absolute", left: 0, right: 0, top: 260 }}><Titulo size={150}>Resumiendo</Titulo></Fade>
        <div style={{ marginTop: 60, opacity: 1 - P(t, cues.r6 - 0.45, 0.3), display: "flex", flexDirection: "column", gap: 40 }}>
          {it.map((x, i) => (
            <Fade key={i} t={t} a={x.c - 0.1}>
              <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
                <div style={{ width: 110, height: 110, borderRadius: 55, background: C.gold, color: C.ink, fontFamily: F.serif, fontWeight: 900, fontSize: 74, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{x.n}</div>
                <div>
                  <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 74, color: C.cream, lineHeight: 1.05 }}>{x.txt}</div>
                  {x.sub && <Fade t={t} a={x.sub.c} style={{ marginTop: 8 }}><div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 40, color: C.grayL }}>{x.sub.txt}</div></Fade>}
                </div>
              </div>
            </Fade>
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", opacity: fin }}>
          <Etq size={40} color={C.cream}>Con 800 € al mes de gastos esenciales</Etq>
          <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 300, color: C.gold, lineHeight: 1.1 }}>2.400 €</div>
          <Titulo size={80} style={{ fontStyle: "italic", fontWeight: 700 }}>Y empieza por un mes</Titulo>
        </div>
      </div>
    </AbsoluteFill>
  );
}

export const Miniatura3 = () => (
  <AbsoluteFill style={{ fontFamily: F.mono }}>
    <style>{fontFace}</style>
    <Fondo tall={false} />
    <div style={{ position: "absolute", left: 60, top: 40, fontFamily: F.syne, fontWeight: 800, fontSize: 26, letterSpacing: 5, color: "rgba(201,168,76,.7)" }}>ARQUITECTURA FINANCIERA</div>
    <div style={{ position: "absolute", left: 60, top: 100, fontFamily: F.syne, fontWeight: 800, fontSize: 38, letterSpacing: 5, color: C.cream }}>FONDO DE EMERGENCIA</div>
    <div style={{ position: "absolute", right: 90, top: 460, opacity: 0.95 }}><Icono n="colchon" size={200} sw={3} /></div>
    <div style={{ position: "absolute", left: 50, top: 150, fontFamily: F.serif, fontWeight: 900, fontSize: 300, color: C.gold, lineHeight: 1 }}>2.400 €</div>
    <div style={{ position: "absolute", left: 60, top: 470, fontFamily: F.serif, fontWeight: 900, fontSize: 130, color: C.cream, lineHeight: 1 }}>3 meses</div>
    <div style={{ position: "absolute", left: 60, top: 620, fontFamily: F.mono, fontWeight: 500, fontSize: 48, color: C.grayL }}>800 €/mes de gastos (ejemplo)</div>
  </AbsoluteFill>
);
