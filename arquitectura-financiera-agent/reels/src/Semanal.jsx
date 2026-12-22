import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, spring, interpolate, Easing } from "remotion";
import { calcular, limpiar, FPS } from "./semanal-lib.js";

// ---------- Marca (wiki/marca/imagen-renovada-2026-12.md §5; mismos valores que Reel.jsx y tema.js) ----------
const C = { navy: "#1c2333", ink: "#0a0a0f", gold: "#c9a84c", cream: "#f4efe6", gray: "#6b7280", grayL: "#9ca3af", verde: "#4caf82", alerta: "#b54a2f" };
const F = { serif: "'Playfair Display', serif", mono: "'DM Mono', monospace", syne: "'Syne', sans-serif" };
const HANDLE = "@arquitectura_financieralife";

// Zona segura Instagram: libre ~250 px arriba, ~350 px abajo y ~120 px a la derecha (botones).
const W = 1080, H = 1920, MX = 80, SAFE_RIGHT = 120;
const BOX_W = W - MX - SAFE_RIGHT; // 880
const TOP = 410; // inicio del contenido (bajo la cabecera)
const BOX_H = 870; // contenido: y 410-1280
const SUB_Y = 1295; // subtítulos 1295-1465
const TICKER_Y = 1490;

const fontFace = `
*{font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1;}
@font-face{font-family:'Playfair Display';font-weight:900;src:url(${staticFile("fonts/playfair-display-latin-900-normal.woff2")}) format('woff2');}
@font-face{font-family:'Playfair Display';font-weight:700;src:url(${staticFile("fonts/playfair-display-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:400;src:url(${staticFile("fonts/dm-mono-latin-400-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:500;src:url(${staticFile("fonts/dm-mono-latin-500-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:700;src:url(${staticFile("fonts/syne-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:800;src:url(${staticFile("fonts/syne-latin-800-normal.woff2")}) format('woff2');}
`;

// Tema por escena: ritmo navy / crema / tinta / dorado.
const T = {
  navy: { bg: C.navy, fg: C.cream, acc: C.gold, sec: C.grayL, grid: "rgba(201,168,76,.05)", up: C.verde, down: "#d4684a", card: "rgba(244,239,230,.07)", logo: C.gold },
  cream: { bg: C.cream, fg: C.navy, acc: "#8a6d1f", sec: C.gray, grid: "rgba(28,35,51,.06)", up: "#2f7d57", down: C.alerta, card: "rgba(28,35,51,.07)", logo: C.navy },
  ink: { bg: C.ink, fg: C.cream, acc: C.gold, sec: C.grayL, grid: "rgba(201,168,76,.05)", up: C.verde, down: "#d4684a", card: "rgba(244,239,230,.07)", logo: C.gold },
  gold: { bg: C.gold, fg: C.ink, acc: C.ink, sec: "#3b3114", grid: "rgba(10,10,15,.07)", up: "#1d5c3c", down: "#7d2a14", card: "rgba(10,10,15,.08)", logo: C.ink },
};
const TEMA_ESCENA = { gancho: T.navy, sting: T.gold, n1: T.navy, n2: T.cream, n3: T.navy, bolsa: T.ink, cartera: T.navy, pregunta: T.cream, proxima: T.navy, cierre: T.gold };

// ---------- Utilidades ----------
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
const partes = (iso) => { const [y, m, d] = iso.split("-").map(Number); return { y, m, d, dow: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
const fechaES = (iso) => { const p = partes(iso); return `${p.d} ${MESES[p.m - 1]} ${p.y}`; };
const numES = (v, dec = 0) => {
  const [ent, frac] = Math.abs(v).toFixed(dec).split(".");
  return `${v < 0 ? "-" : ""}${ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${frac ? "," + frac : ""}`;
};
const pctES = (v, dec = 1, p = 1) => { // magnitud animada con el signo del valor final
  const s = v > 0 ? "+" : v < 0 ? "-" : "";
  return `${s}${numES(Math.abs(v) * p, dec)} %`;
};
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const prog = (frame, a, b, easing = Easing.out(Easing.cubic)) => interpolate(frame, [a, b], [0, 1], { ...clamp, easing });
const cue = (s, i, def) => (s.segs[i] ? s.segs[i].inicio : def);

function fit(texto, { width = BOX_W, maxH, max, min, charW = 0.52, lh = 1.2 }) {
  const len = limpiar(texto).length;
  for (let s = max; s >= min; s -= 2) {
    const perLine = Math.max(1, Math.floor(width / (s * charW)));
    if ((Math.ceil(len / perLine) + 0.3) * s * lh <= maxH) return s;
  }
  return min;
}

const Rev = ({ d = 0, dx = 0, dy = 30, children, style }) => {
  const frame = useCurrentFrame();
  const p = spring({ frame: frame - d, fps: FPS, config: { damping: 200 }, durationInFrames: 16 });
  return <div style={{ opacity: p, transform: `translate(${(1 - p) * dx}px,${(1 - p) * dy}px)`, ...style }}>{children}</div>;
};

const Palabras = ({ texto, size, family = F.serif, weight = 900, color, acc, delay = 0, lh = 1.15, italic = false, align = "left" }) => {
  const frame = useCurrentFrame();
  const ws = [];
  texto.split(/(\*\*[^*]+\*\*)/).filter(Boolean).forEach((p) => limpiar(p).split(/\s+/).filter(Boolean).forEach((w) => ws.push({ w, enf: p.startsWith("**") })));
  const paso = Math.min(3, Math.floor(40 / Math.max(1, ws.length)) || 1);
  return (
    <div style={{ fontFamily: family, fontWeight: weight, fontSize: size, lineHeight: lh, color, fontStyle: italic ? "italic" : "normal", textAlign: align }}>
      {ws.map((p, i) => {
        const pr = spring({ frame: frame - delay - i * paso, fps: FPS, config: { damping: 200 }, durationInFrames: 14 });
        return <span key={i} style={{ display: "inline-block", marginRight: "0.28em", opacity: pr, transform: `translateY(${(1 - pr) * 28}px)`, color: p.enf ? acc : color }}>{p.w}</span>;
      })}
    </div>
  );
};

const Etiqueta = ({ children, color, d = 0 }) => (
  <Rev d={d} dx={-30} dy={0}>
    <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 32, letterSpacing: 4, color, borderLeft: `6px solid ${color}`, paddingLeft: 20 }}>{children}</div>
  </Rev>
);

const Flecha = ({ up, size = 30, color }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" style={{ flex: "none" }}>
    <polygon points={up ? "10,2 19,18 1,18" : "10,18 19,2 1,2"} fill={color} />
  </svg>
);

const Barras = ({ w = 62, color, grow = 1 }) => {
  const al = [14, 20, 28, 20, 34, 40, 30];
  const k = w / 62;
  return (
    <svg width={w} height={46 * k} viewBox="0 0 62 46">
      {al.map((h, i) => (
        <g key={i}>
          <rect x={i * 9} y={42 - h * grow} width="6" height={h * grow} fill={color} opacity={0.35} />
          <rect x={i * 9} y={42 - h * grow} width="6" height="4" fill={color} />
        </g>
      ))}
      <rect x="0" y="43" width="60" height="3" fill={color} />
    </svg>
  );
};

// ---------- Iconos y banderas dibujados en SVG (los emoji de bandera no se pintan en Windows) ----------
const Icono = ({ tipo, size = 130, color = C.gold }) => {
  const w = size * 1.45, h = size;
  const marco = { stroke: color, strokeWidth: 5, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  if (tipo === "es") return (<svg width={w} height={h} viewBox="0 0 160 110"><clipPath id="c"><rect width="160" height="110" rx="12" /></clipPath><g clipPath="url(#c)"><rect width="160" height="110" fill="#aa151b" /><rect y="27" width="160" height="56" fill="#f1bf00" /></g><rect width="160" height="110" rx="12" fill="none" stroke={color} strokeWidth="4" /></svg>);
  if (tipo === "us") return (<svg width={w} height={h} viewBox="0 0 160 110"><clipPath id="c"><rect width="160" height="110" rx="12" /></clipPath><g clipPath="url(#c)"><rect width="160" height="110" fill="#fff" />{[0, 2, 4, 6, 8, 10, 12].map((i) => <rect key={i} y={i * 8.46} width="160" height="8.46" fill="#b22234" />)}<rect width="72" height="59" fill="#3c3b6e" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={10 + (i % 4) * 17} cy={11 + Math.floor(i / 4) * 18} r="3.2" fill="#fff" />)}</g><rect width="160" height="110" rx="12" fill="none" stroke={color} strokeWidth="4" /></svg>);
  if (tipo === "ue") return (<svg width={w} height={h} viewBox="0 0 160 110"><rect width="160" height="110" rx="12" fill="#003399" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={80 + 34 * Math.sin((i / 12) * 2 * Math.PI)} cy={55 - 34 * Math.cos((i / 12) * 2 * Math.PI)} r="5" fill="#ffcc00" />)}<rect width="160" height="110" rx="12" fill="none" stroke={color} strokeWidth="4" /></svg>);
  const glifos = {
    euro: <text x="50" y="68" textAnchor="middle" fontFamily={F.serif} fontWeight="900" fontSize="58" fill={color}>€</text>,
    tipos: <text x="50" y="66" textAnchor="middle" fontFamily={F.serif} fontWeight="900" fontSize="52" fill={color}>%</text>,
    casa: <g {...marco}><path d="M22 52 L50 26 L78 52" /><path d="M30 46 V74 H70 V46" /><path d="M44 74 V58 H56 V74" /></g>,
    cesta: <g {...marco}><path d="M20 30 H32 L40 62 H72 L80 38 H35" /><circle cx="44" cy="72" r="4" /><circle cx="68" cy="72" r="4" /></g>,
    empleo: <g {...marco}><rect x="22" y="38" width="56" height="36" rx="5" /><path d="M40 38 V30 H60 V38" /><path d="M22 54 H78" /></g>,
    energia: <g {...marco}><path d="M50 22 C50 22 30 46 30 58 A20 20 0 0 0 70 58 C70 46 50 22 50 22 Z" /></g>,
    grafico: <g {...marco}><path d="M22 74 L40 52 L54 62 L78 30" /><path d="M64 30 H78 V44" /></g>,
    "grafico-baja": <g {...marco}><path d="M22 30 L40 52 L54 42 L78 74" /><path d="M64 74 H78 V60" /></g>,
  };
  return (<svg width={h} height={h} viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke={color} strokeWidth="4" opacity="0.9" />{glifos[tipo] || glifos.grafico}</svg>);
};

// ---------- Estructura de cada escena ----------
const Barrido = ({ color }) => {
  const frame = useCurrentFrame();
  if (frame > 10) return null;
  const x = interpolate(frame, [0, 10], [-W, W], { easing: Easing.inOut(Easing.cubic) });
  return <div style={{ position: "absolute", top: 0, left: 0, width: W, height: H, background: color, transform: `translateX(${x}px)` }} />;
};

const Escena = ({ t, children, caja = true, barrido }) => (
  <AbsoluteFill style={{ background: t.bg }}>
    <AbsoluteFill style={{ backgroundImage: `linear-gradient(${t.grid} 1px, transparent 1px), linear-gradient(90deg, ${t.grid} 1px, transparent 1px)`, backgroundSize: "60px 60px" }} />
    {caja ? <div style={{ position: "absolute", left: MX, top: TOP, width: BOX_W, height: BOX_H, display: "flex", flexDirection: "column" }}>{children}</div> : children}
    <Barrido color={barrido || t.acc} />
  </AbsoluteFill>
);

// 1 · Gancho «adivina» con cuenta atrás 3-2-1 al final
const Gancho = ({ sem, s, t }) => {
  const frame = useCurrentFrame();
  const a = sem.adivina;
  const size = fit(a.pregunta, { maxH: 290, max: 84, min: 60, lh: 1.14, charW: 0.54 });
  const fin = s.frames;
  const n = frame >= fin - 19 ? 1 : frame >= fin - 38 ? 2 : frame >= fin - 57 ? 3 : 0;
  const ini = n ? fin - 19 * (4 - n) : 0;
  const pulso = n ? spring({ frame: frame - ini, fps: FPS, config: { damping: 9 } }) : 0;
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 150 }}>
        <Etiqueta color={t.acc}>ADIVINA</Etiqueta>
        <div style={{ width: 140, height: 140, borderRadius: 70, border: `6px solid ${t.acc}`, display: "flex", alignItems: "center", justifyContent: "center", opacity: n ? 1 : 0.25, transform: `scale(${n ? 0.8 + 0.2 * pulso : 1})` }}>
          <span style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 96, color: t.acc, lineHeight: 1 }}>{n || "?"}</span>
        </div>
      </div>
      <div style={{ marginTop: 20 }}><Palabras texto={a.pregunta} size={size} color={t.fg} acc={t.acc} delay={6} lh={1.14} /></div>
      <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 20 }}>
        {a.opciones.map((o, i) => (
          <Rev key={i} d={22 + i * 14} dx={-60} dy={0}>
            <div style={{ display: "flex", alignItems: "center", gap: 28, background: t.card, borderLeft: `8px solid ${t.acc}`, padding: "0 30px", height: 112 }}>
              <span style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 56, color: t.acc, width: 50 }}>{"ABC"[i]}</span>
              <span style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 62, color: t.fg, whiteSpace: "nowrap" }}>{o}</span>
            </div>
          </Rev>
        ))}
      </div>
    </>
  );
};

// 2 · Sting de 2 s
const Sting = ({ sem, t }) => {
  const frame = useCurrentFrame();
  const g = prog(frame, 0, 24);
  const p = sem.semana;
  const d1 = partes(p.desde), d2 = partes(p.hasta);
  const rango = `${d1.d} ${d1.m !== d2.m ? MESES[d1.m - 1] + " " : ""}- ${d2.d} ${MESES[d2.m - 1]} ${d2.y}`;
  return (
    <div style={{ position: "absolute", left: MX, top: TOP, width: BOX_W, height: BOX_H, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", gap: 30 }}>
      <Barras w={300} color={t.fg} grow={g} />
      <Rev d={6}><div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 104, lineHeight: 1.05, color: t.fg }}>La semana,<br />en 60 segundos</div></Rev>
      <Rev d={16}><div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 64, letterSpacing: 6, color: t.fg, borderLeft: `8px solid ${t.fg}`, paddingLeft: 22 }}>EPISODIO {sem.episodio}</div></Rev>
      <Rev d={26}><div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 40, color: t.sec }}>Semana del {rango}</div></Rev>
    </div>
  );
};

// 3 · Noticia
const Noticia = ({ sem, s, t, i }) => {
  const frame = useCurrentFrame();
  const n = sem.noticias[i];
  const c = n.cifra;
  const dec = c.decimales ?? 0;
  const pref = c.prefijo || "", suf = c.sufijo || "";
  const desde = c.antes ?? 0;
  const ini = 34;
  const p = prog(frame, ini, ini + 42);
  const val = desde + (c.valor - desde) * p;
  const txtCifra = `${pref}${numES(val, dec)}${suf}`;
  const csize = fit(`${pref}${numES(c.valor, dec)}${suf}`, { maxH: 190, max: 180, min: 100, charW: 0.6, lh: 1 });
  const pop = spring({ frame: frame - ini, fps: FPS, config: { damping: 14 } });
  const cs = cue(s, 1, 120);
  const tsize = fit(n.titular, { maxH: 190, max: 70, min: 52, lh: 1.15, charW: 0.54 });
  const ssize = fit(n.significa, { maxH: 130, max: 48, min: 38, lh: 1.2 });
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 150 }}>
        <Rev d={0} dx={-40} dy={0}><span style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 190, lineHeight: 1, color: t.acc, opacity: 0.9 }}>{i + 1}</span></Rev>
        <Rev d={4} dx={40} dy={0}><Icono tipo={n.icono} size={120} color={t.acc} /></Rev>
      </div>
      <div style={{ marginTop: 28 }}><Palabras texto={n.titular} size={tsize} color={t.fg} acc={t.acc} delay={8} lh={1.15} /></div>
      <div style={{ marginTop: 30, opacity: prog(frame, ini - 6, ini) }}>
        <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: csize, lineHeight: 1, color: t.acc, transform: `scale(${0.92 + 0.08 * pop})`, transformOrigin: "left center", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{txtCifra}</div>
        <div style={{ fontFamily: F.mono, fontSize: 36, color: t.sec, marginTop: 10 }}>{c.etiqueta}</div>
        {c.antes !== undefined && (
          <Rev d={ini + 44}><div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 38, color: t.fg, marginTop: 8 }}>antes {pref}{numES(c.antes, dec)}{suf} → ahora {pref}{numES(c.valor, dec)}{suf}</div></Rev>
        )}
      </div>
      <Rev d={cs} style={{ marginTop: 28 }}>
        <div style={{ fontFamily: F.serif, fontStyle: "italic", fontWeight: 700, fontSize: ssize, lineHeight: 1.2, color: t.fg, borderLeft: `6px solid ${t.acc}`, paddingLeft: 22 }}>{n.significa}</div>
      </Rev>
      <div style={{ marginTop: "auto", opacity: prog(frame, cs + 10, cs + 22), fontFamily: F.mono, fontSize: 28, lineHeight: 1.4, color: t.sec, borderTop: `2px solid rgba(201,168,76,.35)`, paddingTop: 14 }}>
        Fuente: {n.fuente}<br />Fecha del dato: {fechaES(n.fecha)}
      </div>
    </>
  );
};

// 4 · Bolsa: barras divergentes + resolución del «adivina»
const Bolsa = ({ sem, s, t }) => {
  const frame = useCurrentFrame();
  const b = sem.bolsa, a = sem.adivina;
  const acts = b.activos;
  const vals = acts.map((x) => x.pct);
  const minV = Math.min(0, ...vals), maxV = Math.max(0, ...vals);
  const ZW = 400, esc = ZW / (maxV - minV || 1), eje = -minV * esc;
  const rowH = Math.min(78, Math.floor(560 / acts.length));
  const cr = cue(s, 1, 200);
  const ganador = acts.find((x) => x.nombre.toLowerCase() === a.respuesta.toLowerCase());
  const resP = spring({ frame: frame - cr, fps: FPS, config: { damping: 14 } });
  return (
    <>
      <Etiqueta color={t.acc}>CÓMO SE MOVIÓ LA BOLSA</Etiqueta>
      <div style={{ fontFamily: F.mono, fontSize: 28, color: t.sec, marginTop: 10 }}>Variación semanal, cierre del viernes</div>
      <div style={{ marginTop: 22 }}>
        {acts.map((x, i) => {
          const d = 12 + i * 7;
          const up = x.pct >= 0;
          const esG = ganador && x.nombre === ganador.nombre && frame >= cr;
          const col = esG ? t.acc : up ? t.up : t.down;
          const g = prog(frame, d, d + 24);
          const wBar = Math.abs(x.pct) * esc * g;
          return (
            <Rev key={i} d={d} dx={-30} dy={0}>
              <div style={{ height: rowH, display: "flex", alignItems: "center", background: esG ? "rgba(201,168,76,.16)" : "transparent", outline: esG ? `3px solid ${t.acc}` : "none" }}>
                <div style={{ width: 232, fontFamily: F.mono, fontWeight: 500, fontSize: 31, color: t.fg, paddingLeft: 8, whiteSpace: "nowrap" }}>{x.nombre}</div>
                <div style={{ position: "relative", width: ZW, height: rowH * 0.56 }}>
                  <div style={{ position: "absolute", left: eje - 1, top: -6, bottom: -6, width: 2, background: t.sec, opacity: 0.6 }} />
                  <div style={{ position: "absolute", top: 0, height: "100%", left: up ? eje : eje - wBar, width: wBar, background: col }} />
                </div>
                <div style={{ width: 248, display: "flex", alignItems: "center", gap: 10, justifyContent: "flex-end", opacity: g }}>
                  <Flecha up={up} size={28} color={col} />
                  <span style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 38, color: col, whiteSpace: "nowrap" }}>{pctES(x.pct, 1, g)}</span>
                </div>
              </div>
            </Rev>
          );
        })}
      </div>
      <div style={{ marginTop: "auto", opacity: frame >= cr ? Math.min(1, resP) : 0, transform: `scale(${0.9 + 0.1 * Math.min(1.1, resP)})`, transformOrigin: "left center" }}>
        <div style={{ background: t.acc, color: C.ink, padding: "18px 28px" }}>
          <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 28, letterSpacing: 4 }}>RESPUESTA AL «ADIVINA»</div>
          <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 58, lineHeight: 1.1 }}>{ganador ? `${ganador.nombre} ${pctES(ganador.pct, 1)}` : a.respuesta}</div>
        </div>
      </div>
      <div style={{ marginTop: 14, fontFamily: F.mono, fontSize: 24, color: t.sec, lineHeight: 1.35 }}>{b.fuente}</div>
    </>
  );
};

// 5 · Cartera modelo
const PALETA = [C.gold, C.cream, C.grayL, "#d98b3a"];
const Cartera = ({ sem, s, t }) => {
  const frame = useCurrentFrame();
  const c = sem.cartera;
  const fmtEur = new Intl.NumberFormat("es-ES").format(c.base_eur);
  return (
    <>
      <Etiqueta color={t.acc}>CARTERA MODELO</Etiqueta>
      <div style={{ fontFamily: F.mono, fontSize: 28, color: t.sec, marginTop: 10 }}>Ejemplo educativo con {fmtEur} €, % de la semana</div>
      <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 14 }}>
        {c.carteras.map((k, i) => {
          const d = cue(s, i, 20 + i * 70);
          const g = prog(frame, d + 4, d + 40);
          const up = k.pct >= 0;
          const col = up ? t.up : t.down;
          return (
            <Rev key={i} d={d} dx={0} dy={50}>
              <div style={{ background: t.card, borderLeft: `8px solid ${col}`, padding: "14px 24px", height: 206, overflow: "hidden" }}>
                <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 27, color: t.fg, whiteSpace: "nowrap" }}>{i + 1} · {k.nombre}</div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8, height: 100 }}>
                  <div style={{ width: 440 }}>
                    <div style={{ display: "flex", height: 16, gap: 3 }}>
                      {k.composicion.map((x, j) => <div key={j} style={{ width: `${x.p * prog(frame, d, d + 20)}%`, background: PALETA[j % 4] }} />)}
                    </div>
                    <div style={{ fontFamily: F.mono, fontSize: 22, color: t.sec, marginTop: 8, lineHeight: 1.25 }}>{k.composicion.map((x) => `${numES(x.p, 0)} % ${x.n}`).join(" · ")}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Flecha up={up} size={36} color={col} />
                    <span style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 76, color: col, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{pctES(k.pct, c.decimales ?? 1, g)}</span>
                  </div>
                </div>
                {k.acumulado !== undefined && <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 24, color: t.fg, marginTop: 6, opacity: g }}>Desde el Ep. 1: {pctES(k.acumulado, c.decimales ?? 1)}</div>}
              </div>
            </Rev>
          );
        })}
      </div>
      <Rev d={cue(s, 2, 150) + 20} style={{ marginTop: "auto" }}>
        <div style={{ border: `3px solid ${t.acc}`, padding: "9px 16px", fontFamily: F.syne, fontWeight: 800, fontSize: 25, letterSpacing: 0, color: t.acc, textAlign: "center", lineHeight: 1.25 }}>{c.rotulo || "Cartera modelo ficticia, no es una recomendación"}</div>
      </Rev>
    </>
  );
};

// 6 · Pregunta interactiva
const Pregunta = ({ sem, t }) => {
  const q = sem.interaccion;
  return (
    <>
      <Etiqueta color={t.acc}>{q.pregunta.toUpperCase()}</Etiqueta>
      <div style={{ marginTop: 26 }}><Palabras texto="Comenta **1, 2 o 3**" size={104} color={t.fg} acc={t.acc} delay={4} lh={1.05} /></div>
      <div style={{ marginTop: 36, display: "flex", flexDirection: "column", gap: 16 }}>
        {sem.noticias.map((n, i) => (
          <Rev key={i} d={16 + i * 12} dx={-50} dy={0}>
            <div style={{ display: "flex", alignItems: "center", gap: 26, height: 112, background: t.card, padding: "0 24px" }}>
              <div style={{ width: 76, height: 76, borderRadius: 38, background: t.acc, color: t.bg, fontFamily: F.serif, fontWeight: 900, fontSize: 52, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{i + 1}</div>
              <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: fit(n.titular, { width: 700, maxH: 96, max: 38, min: 28, lh: 1.15 }), lineHeight: 1.15, color: t.fg }}>{n.titular}</div>
            </div>
          </Rev>
        ))}
      </div>
      <Rev d={58} style={{ marginTop: "auto" }}>
        <div style={{ background: C.ink, color: C.cream, padding: "26px 32px", display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="84" height="84" viewBox="0 0 100 100" style={{ flex: "none" }}><path d="M10 48 L92 12 L68 88 L48 60 Z M48 60 L92 12" fill="none" stroke={C.gold} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" /></svg>
          <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: fit(q.envio, { width: 640, maxH: 170, max: 58, min: 40, lh: 1.1 }), lineHeight: 1.1 }}>{q.envio}</div>
        </div>
      </Rev>
    </>
  );
};

// 7 · La semana que viene
const Proxima = ({ sem, s, t }) => (
  <>
    <Etiqueta color={t.acc}>LA SEMANA QUE VIENE</Etiqueta>
    <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 28 }}>
      {sem.proxima.citas.map((q, i) => {
        const p = partes(q.fecha);
        return (
          <Rev key={i} d={cue(s, i, 14 + i * 40)} dx={-70} dy={0}>
            <div style={{ display: "flex", alignItems: "center", gap: 30, background: t.card, padding: "22px 26px 22px 22px" }}>
              <div style={{ background: t.acc, color: C.ink, width: 170, height: 170, flex: "none", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 38, letterSpacing: 3 }}>{DIAS[p.dow]}</div>
                <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 76, lineHeight: 1 }}>{p.d}</div>
                <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 28 }}>{MESES[p.m - 1].toUpperCase()}</div>
              </div>
              <div style={{ fontFamily: F.serif, fontWeight: 700, fontSize: fit(q.texto, { width: 600, maxH: 150, max: 52, min: 36, lh: 1.2 }), lineHeight: 1.2, color: t.fg }}>{q.texto}</div>
            </div>
          </Rev>
        );
      })}
    </div>
    <Rev d={120} style={{ marginTop: "auto" }}><div style={{ fontFamily: F.mono, fontSize: 28, color: t.sec, borderTop: "2px solid rgba(201,168,76,.35)", paddingTop: 14 }}>Calendario ya publicado. Sin predicciones.</div></Rev>
  </>
);

// 8 · Cierre
const Cierre = ({ sem, t }) => {
  const frame = useCurrentFrame();
  const c = sem.cierre;
  const o = prog(frame, 30, 44);
  return (
    <>
      <Etiqueta color={t.acc}>{(c.cta || "Guárdalo").toUpperCase()}</Etiqueta>
      <div style={{ marginTop: 50 }}><Palabras texto={c.cita} size={fit(c.cita, { maxH: 400, max: 124, min: 70, lh: 1.05, charW: 0.55 })} color={t.fg} acc={t.fg} delay={4} lh={1.05} /></div>
      <div style={{ opacity: o, marginTop: 60, fontFamily: F.syne, fontWeight: 800, fontSize: 33, color: t.fg, whiteSpace: "nowrap" }}>{HANDLE}</div>
      <div style={{ opacity: o, marginTop: 18, fontFamily: F.mono, fontSize: 28, lineHeight: 1.4, color: t.sec }}>{c.aviso || "Educación, no recomendación. Cartera modelo ficticia."}</div>
      <div style={{ opacity: o, marginTop: 26 }}><Barras w={140} color={t.fg} /></div>
    </>
  );
};

const CONTENIDO = { gancho: Gancho, sting: Sting, bolsa: Bolsa, cartera: Cartera, pregunta: Pregunta, proxima: Proxima, cierre: Cierre };
const Contenido = ({ s, sem }) => {
  const t = TEMA_ESCENA[s.clave];
  const noticia = /^n([123])$/.test(s.clave);
  const Comp = noticia ? Noticia : CONTENIDO[s.clave];
  return (
    <Escena t={t} caja={s.clave !== "sting"}>
      <Comp sem={sem} s={s} t={t} i={noticia ? Number(s.clave[1]) - 1 : undefined} />
    </Escena>
  );
};

// ---------- Capas fijas (encima de todas las escenas) ----------
const Cabecera = ({ sem, t }) => (
  <div style={{ position: "absolute", left: MX, top: 262, width: BOX_W }}>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Barras w={46} color={t.logo} />
        <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 25, letterSpacing: 3, color: t.logo, opacity: 0.85 }}>ARQUITECTURA FINANCIERA</div>
      </div>
      <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 30, letterSpacing: 3, color: t.logo }}>EP. {sem.episodio}</div>
    </div>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 22 }}>
      {sem.voz_ia !== false ? <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 18, letterSpacing: 0.5, whiteSpace: "nowrap", color: t.logo, border: `2px solid ${t.logo}`, padding: "5px 10px", opacity: 0.9 }}>VOZ GENERADA CON IA</div> : <div />}
      {sem.ejemplo && <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 18, letterSpacing: 0.5, whiteSpace: "nowrap", color: "#fff", background: C.alerta, padding: "7px 10px" }}>EJEMPLO, DATOS FICTICIOS</div>}
    </div>
  </div>
);

const Subtitulos = ({ tl }) => {
  const frame = useCurrentFrame();
  if (!tl.hayVoz) return null;
  let activo = null;
  for (const s of tl.escenas) for (const g of s.segs) {
    const ini = s.desde + g.inicio, fin = ini + g.frames + 6;
    if (frame >= ini && frame < fin) activo = { g, rel: frame - s.desde };
  }
  if (!activo) return null;
  const ps = activo.g.palabras;
  let k = 0;
  ps.forEach((p, i) => { if (activo.rel >= p.f0) k = i; });
  const tam = 3, ini = Math.floor(k / tam) * tam;
  const trozo = ps.slice(ini, ini + tam);
  return (
    <div style={{ position: "absolute", left: MX, top: SUB_Y, width: BOX_W, height: 170, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "rgba(10,10,15,.82)", padding: "14px 26px", fontFamily: F.syne, fontWeight: 800, fontSize: 50, lineHeight: 1.15, textAlign: "center", color: C.cream, maxWidth: BOX_W }}>
        {trozo.map((p, i) => <span key={i} style={{ color: ini + i === k ? C.gold : C.cream, display: "inline-block", marginRight: i < trozo.length - 1 ? "0.42em" : 0, transform: ini + i === k ? "scale(1.08)" : "none" }}>{p.w}</span>)}
      </div>
    </div>
  );
};

const Ticker = ({ sem }) => {
  const frame = useCurrentFrame();
  const items = sem.bolsa.activos;
  const unidad = items.map((x) => `${x.nombre.toUpperCase()}  ${x.pct >= 0 ? "▲" : "▼"} ${pctES(x.pct, 1)}`).join("      ") + "      ";
  const ancho = unidad.length * 18;
  const x = -((frame * 4) % ancho);
  const fila = (
    <span style={{ whiteSpace: "pre" }}>
      {items.map((it, i) => (
        <span key={i} style={{ color: it.pct >= 0 ? C.verde : "#d4684a" }}>
          <span style={{ color: C.cream }}>{it.nombre.toUpperCase()}</span>{"  "}{it.pct >= 0 ? "▲" : "▼"} {pctES(it.pct, 1)}{"      "}
        </span>
      ))}
    </span>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: TICKER_Y, width: W, height: 56, background: C.ink, borderTop: `2px solid ${C.gold}`, overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 8, left: 0, transform: `translateX(${x}px)`, fontFamily: F.mono, fontWeight: 500, fontSize: 30, whiteSpace: "pre", display: "flex" }}>{fila}{fila}{fila}</div>
    </div>
  );
};

const Progreso = ({ tl, t }) => {
  const frame = useCurrentFrame();
  const pct = Math.min(1, (frame + 1) / tl.totalFrames);
  return (
    <div style={{ position: "absolute", left: MX, width: BOX_W, top: TICKER_Y + 70, height: 6, background: `${t.logo}33`, borderRadius: 3 }}>
      <div style={{ width: `${pct * 100}%`, height: "100%", background: t.logo, borderRadius: 3 }} />
    </div>
  );
};

export const Semanal = ({ semanal, manifest, voz = true }) => {
  const frame = useCurrentFrame();
  const tl = calcular(semanal, manifest, { voz });
  const actual = tl.escenas.find((s) => frame >= s.desde && frame < s.desde + s.frames) || tl.escenas[tl.escenas.length - 1];
  const t = TEMA_ESCENA[actual.clave];
  return (
    <AbsoluteFill style={{ background: C.navy }}>
      <style>{fontFace}</style>
      {tl.escenas.map((s) => (
        <Sequence key={s.clave} from={s.desde} durationInFrames={s.frames}>
          <Contenido s={s} sem={semanal} />
        </Sequence>
      ))}
      <Cabecera sem={semanal} t={t} />
      <Subtitulos tl={tl} />
      <Ticker sem={semanal} />
      <Progreso tl={tl} t={t} />
    </AbsoluteFill>
  );
};
