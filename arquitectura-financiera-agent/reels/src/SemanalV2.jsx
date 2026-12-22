import React from "react";
import { AbsoluteFill, Sequence, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig, spring, interpolate, Easing } from "remotion";
import { calcularV2, bloquesSub, limpiar, FPS } from "./v2-lib.js";

// ---------- Marca (wiki/marca/imagen-renovada-2026-12.md; mismos valores que Semanal.jsx y tema.js) ----------
const C = { navy: "#1c2333", ink: "#0a0a0f", gold: "#c9a84c", cream: "#f4efe6", gray: "#6b7280", grayL: "#9ca3af", verde: "#4caf82", alerta: "#b54a2f", baja: "#d4684a" };
const F = { serif: "'Playfair Display', serif", mono: "'DM Mono', monospace", syne: "'Syne', sans-serif" };
const W = 1080, H = 1920;
// Zona segura: contenido y 300-1250, x 80-960 (hueco a la derecha para los botones); subtítulos 1280-1440; ticker 1488-1548.
const ZX = 80, ZW = 880, ZY = 300, ZH = 950;

const fontFace = `
*{font-variant-numeric:lining-nums;font-feature-settings:'lnum' 1;}
@font-face{font-family:'Playfair Display';font-weight:900;src:url(${staticFile("fonts/playfair-display-latin-900-normal.woff2")}) format('woff2');}
@font-face{font-family:'Playfair Display';font-weight:700;src:url(${staticFile("fonts/playfair-display-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:400;src:url(${staticFile("fonts/dm-mono-latin-400-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:500;src:url(${staticFile("fonts/dm-mono-latin-500-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:700;src:url(${staticFile("fonts/syne-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:800;src:url(${staticFile("fonts/syne-latin-800-normal.woff2")}) format('woff2');}
`;

// ---------- Utilidades ----------
const clampO = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const prog = (f, a, b, easing = Easing.out(Easing.cubic)) => interpolate(f, [a, b], [0, 1], { ...clampO, easing });
const numES = (v, dec = 0) => {
  const [ent, frac] = Math.abs(v).toFixed(dec).split(".");
  return `${v < 0 && Number(Math.abs(v).toFixed(dec)) !== 0 ? "-" : ""}${ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${frac ? "," + frac : ""}`;
};
const pctTxt = (v, dec = 1) => `${v > 0 ? "+" : ""}${numES(v, dec)}\u00a0%`;
const col = (pct) => (pct > 0 ? C.verde : pct < 0 ? C.baja : C.cream);
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function fitSize(texto, { width = ZW, maxH = 760, max = 190, min = 70, charW = 0.66, lh = 1.04 }) {
  const ws = limpiar(texto).split(/\s+/).filter(Boolean);
  for (let s = max; s >= min; s -= 4) {
    const per = Math.max(1, Math.floor(width / (s * charW)));
    let lines = 1, cur = 0;
    for (const w of ws) { if (cur && cur + 1 + w.length > per) { lines++; cur = w.length; } else cur += (cur ? 1 : 0) + w.length; }
    if (lines * s * lh <= maxH && Math.max(...ws.map((w) => w.length)) <= per) return s;
  }
  return min;
}
// Espacio duro antes de € y % (2026-12-22): nunca un «€» o un «%» solo en su línea
const nb = (s) => String(s ?? "").replace(/ (€|%)/g, "\u00a0$1");
const Enf = ({ t, acc = C.gold }) => nb(t).split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p, i) => (p.startsWith("**") ? <span key={i} style={{ color: acc }}>{limpiar(p)}</span> : <span key={i}>{p}</span>));

// Tipografía cinética (2026-12-22): cada palabra sube y se enfoca con 2 fotogramas de desfase
const Palabras = ({ t, acc = C.gold, paso = 2, d = 0 }) => {
  const f = useCurrentFrame();
  // sp = hay espacio antes; así «**BONO**?» queda «BONO?» y no «BONO ?»
  const ws = [];
  let sp = false;
  nb(t).split(/(\*\*[^*]+\*\*)/).filter(Boolean).forEach((seg) => {
    const oro = seg.startsWith("**");
    (oro ? limpiar(seg) : seg).split(/( +)/).forEach((tk) => {
      if (!tk) return;
      if (/^ +$/.test(tk)) { sp = true; return; }
      ws.push({ w: tk, oro, sp: sp && ws.length > 0 });
      sp = false;
    });
  });
  return ws.map((x, i) => {
    const e = prog(f, d + i * paso, d + i * paso + 8, Easing.out(Easing.back(1.6)));
    const o = prog(f, d + i * paso, d + i * paso + 5);
    return (
      <React.Fragment key={i}>
        {x.sp ? " " : ""}
        <span style={{ display: "inline-block", color: x.oro ? acc : undefined, opacity: o, transform: `translateY(${(1 - e) * 60}px) scale(${0.9 + 0.1 * e})`, filter: o < 1 ? `blur(${(1 - o) * 10}px)` : "none" }}>{x.w}</span>
      </React.Fragment>
    );
  });
};

// Entrada «de golpe»: escala y desenfoque
const Entra = ({ d = 0, from = 1.38, n = 7, blur = 16, children, style }) => {
  const f = useCurrentFrame();
  const e = d === 0 ? 0.3 + 0.7 * prog(f, 0, n) : prog(f, d, d + n);
  return <div style={{ transform: `scale(${from + (1 - from) * e})`, filter: e < 1 ? `blur(${(1 - e) * blur}px)` : "none", opacity: Math.min(1, e * 2.5), ...style }}>{children}</div>;
};
const Zona = ({ children, justify = "center", gap = 30, style }) => (
  <div style={{ position: "absolute", left: ZX, top: ZY, width: ZW, height: ZH, display: "flex", flexDirection: "column", justifyContent: justify, alignItems: "center", gap, ...style }}>{children}</div>
);
const Etq = ({ children, color = C.gold, size = 34, style }) => (
  <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: size, letterSpacing: 4, color, textTransform: "uppercase", textAlign: "center", ...style }}>{children}</div>
);
const Pie = ({ children, d = 0 }) => <Entra d={d} from={1.1} n={8} blur={4}><div style={{ fontFamily: F.mono, fontSize: 28, color: C.gold, textAlign: "center", textShadow: "0 2px 10px rgba(0,0,0,.7)" }}>{children}</div></Entra>;
const Flecha = ({ up, size = 54, color }) => <svg width={size} height={size} viewBox="0 0 20 20" style={{ flex: "none" }}><polygon points={up ? "10,2 19,18 1,18" : "10,18 19,2 1,2"} fill={color} /></svg>;
const Sombra = { textShadow: "0 6px 32px rgba(0,0,0,.6)" };

// ---------- Fondos ----------
const BaseFondo = ({ children }) => <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navy}, #141a28)` }}>{children}</AbsoluteFill>;

const FondoGradiente = ({ f, s }) => (
  <BaseFondo>
    <AbsoluteFill style={{ background: `radial-gradient(circle at ${50 + 32 * Math.sin(f / 38 + s)}% ${38 + 22 * Math.cos(f / 51 + s)}%, rgba(201,168,76,.26), transparent 52%), radial-gradient(circle at ${30 + 30 * Math.cos(f / 44 + s)}% ${72 + 14 * Math.sin(f / 33)}%, rgba(76,175,130,.16), transparent 55%)` }} />
  </BaseFondo>
);
const FondoParticulas = ({ f, s }) => {
  const r = rng(s + 11);
  const ps = Array.from({ length: 70 }, () => ({ x: r() * W, y0: r() * 2200, v: 1.2 + r() * 3.6, r: 2 + r() * 6, a: 0.2 + r() * 0.5 }));
  return (
    <BaseFondo>
      <svg width={W} height={H} style={{ position: "absolute" }}>
        {ps.map((p, i) => <circle key={i} cx={p.x + 18 * Math.sin(f / 30 + i)} cy={H + 100 - ((p.y0 + f * p.v * 2.2) % (H + 200))} r={p.r} fill={C.gold} opacity={p.a} />)}
      </svg>
    </BaseFondo>
  );
};
const FondoCuadricula = ({ f }) => {
  const off = (f * 5) % 90;
  return (
    <BaseFondo>
      <div style={{ position: "absolute", left: -600, top: 760, width: W + 1200, height: 1700, transform: "perspective(900px) rotateX(62deg)", transformOrigin: "50% 0", backgroundImage: "linear-gradient(rgba(201,168,76,.45) 2px, transparent 2px), linear-gradient(90deg, rgba(201,168,76,.45) 2px, transparent 2px)", backgroundSize: "90px 90px", backgroundPosition: `0 ${off}px` }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent 38%, ${C.navy} 48%, transparent 70%)` }} />
    </BaseFondo>
  );
};
const FondoVelas = ({ f, s, tendencia = "baja" }) => {
  const r = rng(s + 5);
  const N = 60, cw = 56;
  let v = 0;
  const velas = Array.from({ length: N }, (_, i) => { const o = v; v += (r() - (tendencia === "baja" ? 0.58 : 0.46)) * 80; return { o, c: v, hi: Math.max(o, v) + r() * 40, lo: Math.min(o, v) - r() * 40 }; });
  const desp = (f * 1.6) % cw;
  const ini = Math.floor(f / (cw / 1.6)) % 8;
  const vis = velas.slice(ini, ini + 22);
  const mn = Math.min(...vis.map((c) => c.lo)), mx = Math.max(...vis.map((c) => c.hi));
  const Y = (x) => 1550 - ((x - mn) / (mx - mn || 1)) * 1000;
  return (
    <BaseFondo>
      <svg width={W} height={H} style={{ position: "absolute", opacity: 0.55 }}>
        {vis.map((c, i) => {
          const x = i * cw - desp + 10, up = c.c >= c.o, k = up ? C.verde : C.baja;
          return <g key={i}><line x1={x + 20} x2={x + 20} y1={Y(c.hi)} y2={Y(c.lo)} stroke={k} strokeWidth={4} /><rect x={x} y={Math.min(Y(c.o), Y(c.c))} width={40} height={Math.max(6, Math.abs(Y(c.o) - Y(c.c)))} fill={k} /></g>;
        })}
      </svg>
    </BaseFondo>
  );
};

const Fondo = ({ p, asset, frames }) => {
  const f = useCurrentFrame();
  const s = hash(p.id);
  const t = f / Math.max(1, frames);
  const push = 1 + 0.12 * t; // empuje lento 100 -> 112 %
  const dx = (s % 2 ? -1 : 1) * 24 * t;
  if (asset?.tipo === "clip" && asset.public) {
    return (
      <AbsoluteFill style={{ overflow: "hidden", background: C.navy }}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${push}) translateX(${dx}px)` }}>
          {/* Etalonado de marca (2026-12-22): cualquier clip de archivo pasa a navy y oro, sin colores ajenos */}
          <OffthreadVideo src={staticFile(asset.public)} muted style={{ width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(1) contrast(1.15) brightness(.9)" }} />
        </div>
        <AbsoluteFill style={{ background: C.navy, mixBlendMode: "multiply", opacity: 0.6 }} />
        <AbsoluteFill style={{ background: `linear-gradient(160deg, rgba(201,168,76,.42), transparent 55%)`, mixBlendMode: "soft-light" }} />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 38% at 50% 42%, rgba(10,10,15,.55), transparent 75%)" }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,10,15,.55) 0%, transparent 24%, transparent 58%, rgba(10,10,15,.72) 100%)" }} />
      </AbsoluteFill>
    );
  }
  const tipo = asset?.fondo || p.clip?.fondo || "gradiente";
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${1 + 0.06 * t})` }}>
        {tipo === "particulas" ? <FondoParticulas f={f} s={s} /> : tipo === "cuadricula" ? <FondoCuadricula f={f} s={s} /> : tipo === "velas" ? <FondoVelas f={f} s={s} tendencia={p.clip?.tendencia} /> : <FondoGradiente f={f} s={s} />}
      </div>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,10,15,.55) 0%, transparent 24%, transparent 58%, rgba(10,10,15,.6) 100%)" }} />
      {tipo === "velas" && <div style={{ position: "absolute", left: 80, top: 1456, fontFamily: F.mono, fontSize: 20, color: C.grayL, opacity: 0.85 }}>Gráfico decorativo: no son datos</div>}
    </AbsoluteFill>
  );
};

// ---------- Contenidos por tipo ----------
const Slam = ({ p }) => {
  const size = fitSize(p.texto, { max: p.size || 190 });
  return (
    <Zona>
      <Entra from={1.12} n={10} blur={0}><div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: size, lineHeight: 1.04, color: C.cream, textAlign: "center", ...Sombra }}><Palabras t={p.texto} /></div></Entra>
      {p.sub && <Entra d={8} from={1.05} n={8} blur={6}><Etq color={C.gold} size={40} style={{ ...Sombra, borderTop: `3px solid ${C.gold}`, paddingTop: 18 }}>{p.sub}</Etq></Entra>}
    </Zona>
  );
};

const Numero = ({ p }) => {
  const f = useCurrentFrame();
  const e = spring({ frame: f, fps: FPS, config: { damping: 11, stiffness: 160 }, durationInFrames: 22 });
  return (
    <Zona gap={10}>
      <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 560, lineHeight: 0.9, color: C.gold, transform: `translateY(${(1 - e) * -700}px)`, WebkitTextStroke: `4px ${C.navy}`, textShadow: "0 12px 50px rgba(0,0,0,.6), 0 0 90px rgba(201,168,76,.35)" }}>{p.n}</div>
      <div style={{ width: 360 * prog(f, 6, 18), height: 5, background: C.gold, borderRadius: 3, boxShadow: `0 0 24px ${C.gold}` }} />
      <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: p.texto.length > 24 ? 64 : 76, letterSpacing: 3, color: C.cream, textAlign: "center", lineHeight: 1.1, marginTop: 12, ...Sombra }}><Palabras t={p.texto} d={9} paso={2} /></div>
    </Zona>
  );
};

const Contador = ({ p }) => {
  const f = useCurrentFrame();
  const dec = p.dec ?? 1;
  const desde = p.desdeValor ?? 0; // 2026-12-22: p.desde es el fotograma de inicio del plano (lo pone calcularV2); el valor inicial del contador va en desdeValor
  const v = desde + (p.valor - desde) * prog(f, 3, 26);
  const tono = p.tono === "oro" ? C.gold : p.tono === "sube" ? C.verde : p.tono === "baja" ? C.baja : C.cream;
  const tics = f > 3 && f < 26;
  // Tamaño según la cifra final (2026-12-20): mono ≈ 0,6 em por carácter; nunca partir la cifra
  // 2026-12-22: con flecha se muestra el valor absoluto (la flecha ya da el signo) y el sufijo va pegado y más pequeño
  const fl = !!p.flecha;
  const suf = (p.sufijo || "").trim();
  const largo = ((p.prefijo || "") + numES(fl ? Math.abs(p.valor) : p.valor, dec)).length + suf.length * 0.7;
  const tam = Math.min(p.size || 240, Math.floor((fl ? 760 : 880) / (0.6 * largo)));
  const cifra = (p.prefijo || "") + numES(fl ? Math.abs(v) : v, dec);
  return (
    <Zona gap={18}>
      {p.titulo && <Entra><Etq>{p.titulo}</Etq></Entra>}
      <Entra from={1.25} n={5}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {p.flecha && <Flecha up={p.flecha === "up"} color={tono} size={92} />}
          <div style={{ fontFamily: F.serif, fontWeight: 900, fontVariantNumeric: "tabular-nums lining-nums", fontSize: tam, whiteSpace: "nowrap", color: tono, lineHeight: 1, ...Sombra, transform: tics ? `scale(${1 + 0.012 * Math.sin(f * 3)})` : "none" }}>{cifra}{suf && <span style={{ fontSize: "0.62em", marginLeft: "0.06em" }}>{suf}</span>}</div>
        </div>
      </Entra>
      <Entra d={10}><div style={{ fontFamily: F.syne, fontWeight: 700, fontSize: 46, lineHeight: 1.2, color: C.cream, textAlign: "center", maxWidth: 820, ...Sombra }}>{nb(p.etiqueta)}</div></Entra>
      {p.fuente && <Pie d={14}>{nb(p.fuente)}</Pie>}
    </Zona>
  );
};

const Texto = ({ p }) => {
  const size = fitSize(p.texto, { max: 104, min: 60, maxH: 560, charW: 0.55 });
  return (
    <Zona>
      <Entra from={1.08} n={10} blur={0}><div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: size, lineHeight: 1.1, color: C.cream, textAlign: "center", ...Sombra }}><Palabras t={p.texto} paso={1.5} /></div></Entra>
      {p.fuente && <Pie d={12}>{nb(p.fuente)}</Pie>}
    </Zona>
  );
};

const Opciones = ({ p }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const idx = Math.floor((t - 0.5) / 0.5);
  const n = 3 - idx;
  return (
    <Zona gap={26} justify="flex-start" style={{ paddingTop: 20 }}>
      <Entra><div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 130, color: C.cream, textAlign: "center", ...Sombra }}><Enf t={p.pregunta} /></div></Entra>
      {p.opciones.map((o, i) => (
        <Entra key={o} d={3 + i * 5}>
          <div style={{ width: 760, padding: "20px 0", textAlign: "center", border: `4px solid ${C.gold}`, borderRadius: 18, background: "rgba(10,10,15,.55)", fontFamily: F.syne, fontWeight: 800, fontSize: 70, color: C.cream, letterSpacing: 2 }}>{o}</div>
        </Entra>
      ))}
      {n >= 1 && n <= 3 && t >= 0.5 && (
        <div key={n} style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 220, lineHeight: 1, color: C.gold, transform: `scale(${1 + 0.35 * (1 - prog(f, Math.round((0.5 + idx * 0.5) * FPS), Math.round((0.5 + idx * 0.5) * FPS) + 8))})`, ...Sombra }}>{n}</div>
      )}
    </Zona>
  );
};

const Sting = ({ p }) => {
  const f = useCurrentFrame();
  const a = spring({ frame: f, fps: FPS, config: { damping: 16 }, durationInFrames: 14 });
  const b = spring({ frame: f - 6, fps: FPS, config: { damping: 16 }, durationInFrames: 14 });
  const size = fitSize(p.texto, { max: 130, min: 80, maxH: 520 });
  return (
    <>
      <AbsoluteFill style={{ background: C.gold }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(10,10,15,.09) 2px, transparent 2px), linear-gradient(90deg, rgba(10,10,15,.09) 2px, transparent 2px)", backgroundSize: "90px 90px", backgroundPosition: `${f * 6}px 0` }} />
      </AbsoluteFill>
      <Zona>
        <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: size, lineHeight: 1.02, color: C.ink, textAlign: "center", transform: `translateX(${(1 - a) * -900}px)` }}>{p.texto}</div>
        <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 56, letterSpacing: 4, color: C.ink, transform: `translateX(${(1 - b) * 900}px)` }}>{p.sub}</div>
      </Zona>
    </>
  );
};

const Linea = ({ p }) => {
  const f = useCurrentFrame();
  const [a, b] = p.puntos;
  const CW = 880, CH = 520, lo = Math.min(a.v, b.v) - 1.6, hi = Math.max(a.v, b.v) + 1.6;
  const X = (i) => 70 + i * 740, Y = (v) => 40 + (1 - (v - lo) / (hi - lo)) * (CH - 80);
  const k = prog(f, 8, 26, Easing.in(Easing.cubic));
  const x1 = X(0) + (X(1) - X(0)) * k, y1 = Y(a.v) + (Y(b.v) - Y(a.v)) * k;
  const pct = p.pct * k;
  return (
    <Zona gap={16}>
      <Entra><Etq>{p.etiqueta}</Etq></Entra>
      <div style={{ fontFamily: F.serif, fontWeight: 900, fontVariantNumeric: "tabular-nums lining-nums", fontSize: 190, lineHeight: 1, color: C.baja, ...Sombra }}>{pctTxt(pct, 1)}</div>
      <svg width={CW} height={CH} style={{ background: "rgba(10,10,15,.5)", borderRadius: 20 }}>
        {[0, 1, 2, 3].map((i) => <line key={i} x1={30} x2={CW - 30} y1={50 + i * 140} y2={50 + i * 140} stroke="rgba(244,239,230,.14)" strokeWidth={2} />)}
        <line x1={X(0)} y1={Y(a.v)} x2={x1} y2={y1} stroke={C.baja} strokeWidth={14} strokeLinecap="round" />
        <circle cx={X(0)} cy={Y(a.v)} r={16} fill={C.cream} />
        <circle cx={x1} cy={y1} r={16} fill={k >= 1 ? C.baja : C.cream} />
        <text x={30} y={CH - 14} textAnchor="start" fontFamily={F.mono} fontSize={26} fill={C.cream}>{a.x}</text>
        <text x={CW - 30} y={CH - 14} textAnchor="end" fontFamily={F.mono} fontSize={26} fill={C.cream}>{b.x}</text>
      </svg>
      {p.fuente && <Pie d={12}>{p.fuente}</Pie>}
    </Zona>
  );
};

// Barras horizontales desde el eje cero (bajan a la izquierda, suben a la derecha)
const BarrasFilas = ({ items, rowH, cascada = 0.15, top = 0, especial }) => {
  const f = useCurrentFrame();
  const lo = Math.min(0, ...items.map((i) => i.pct)), hi = Math.max(0, ...items.map((i) => i.pct));
  const AW = 560, LX = 300, RL = lo < 0 ? 175 : 0, RR = hi > 0 ? 150 : 0, S = (AW - RL - RR) / (hi - lo || 1), zero = RL + (0 - lo) * S;
  return (
    <div style={{ position: "absolute", left: 0, top, width: ZW }}>
      {items.map((it, i) => {
        const d = Math.round(i * cascada * FPS) + 2;
        const esp = especial && it.n === especial.nombre;
        const oculto = esp && especial.fase === "oculto";
        const e = esp && especial.fase === "revela" ? prog(f, especial.t0, especial.t0 + 14) : prog(f, d, d + 10);
        const wbar = Math.abs(it.pct) * S * e;
        const xb = it.pct < 0 ? LX + zero - wbar : LX + zero;
        const pulso = oculto ? 0.55 + 0.45 * Math.sin(f / 4) : 1;
        return (
          <div key={it.n} style={{ position: "absolute", top: i * rowH, height: rowH - 14, width: ZW, display: "flex", alignItems: "center", opacity: oculto ? 1 : Math.min(1, e * 3) }}>
            <div style={{ width: LX - 16, fontFamily: F.syne, fontWeight: 800, fontSize: it.n.length > 12 ? 30 : 36, color: oculto ? C.gold : C.cream, ...Sombra }}>{oculto ? "????" : it.n}</div>
            <div style={{ position: "relative", height: "100%", width: AW + 140 }}>
              {oculto ? (
                <div style={{ position: "absolute", left: zero + 20, top: 6, height: rowH - 26, width: 200, border: `4px dashed ${C.gold}`, borderRadius: 10, opacity: pulso, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.mono, fontSize: 48, color: C.gold }}>?</div>
              ) : (
                <>
                  <div style={{ position: "absolute", left: xb - LX, top: 6, height: rowH - 26, width: Math.max(2, wbar), background: col(it.pct), borderRadius: 8, boxShadow: esp && e > 0.6 ? `0 0 40px ${C.verde}` : "none" }} />
                  <div style={{ position: "absolute", left: it.pct < 0 ? Math.max(0, xb - LX - 165) : xb - LX + wbar + 14, top: 0, height: rowH - 14, display: "flex", alignItems: "center", fontFamily: F.mono, fontWeight: 500, fontSize: 36, color: col(it.pct), whiteSpace: "nowrap", opacity: e > 0.5 ? 1 : 0, ...Sombra }}>{(it.pct < 0 ? "▼" : "▲") + " " + numES(it.pct, 1)}</div>
                </>
              )}
              <div style={{ position: "absolute", left: zero, top: 0, width: 3, height: rowH - 14, background: "rgba(244,239,230,.35)" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Barras = ({ p }) => {
  const n = p.items.length;
  const rowH = p.rowH || (n <= 2 ? 190 : n <= 3 ? 170 : n <= 5 ? 140 : 100);
  return (
    <Zona justify="flex-start" gap={0}>
      {p.titulo && <Entra><Etq style={{ marginBottom: 26, marginTop: 20 }} size={40}>{p.titulo}</Etq></Entra>}
      <div style={{ position: "relative", width: ZW, flex: 1 }}><BarrasFilas items={p.items} rowH={rowH} cascada={p.cascada ?? 0.15} top={p.titulo ? 20 : 90} /></div>
      {p.pie && <div style={{ position: "absolute", bottom: 10 }}><Pie d={14}>{p.pie}</Pie></div>}
    </Zona>
  );
};

const Foco = ({ p }) => {
  const f = useCurrentFrame();
  const v = p.pct * prog(f, 3, 22);
  const k = col(p.pct);
  const w = (Math.abs(p.pct) / (p.escala || 8)) * ZW * prog(f, 3, 22);
  return (
    <Zona gap={22}>
      <Entra><div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 96, letterSpacing: 4, color: C.gold, textTransform: "uppercase", ...Sombra }}>{p.nombre}</div></Entra>
      <Entra from={1.3} n={6}><div style={{ fontFamily: F.serif, fontWeight: 900, fontVariantNumeric: "tabular-nums lining-nums", fontSize: 230, lineHeight: 1, color: k, ...Sombra }}>{pctTxt(v, 1)}</div></Entra>
      <div style={{ width: ZW, height: 70, background: "rgba(10,10,15,.5)", borderRadius: 10, position: "relative", display: "flex", justifyContent: p.pct < 0 ? "flex-end" : "flex-start" }}>
        <div style={{ width: w, height: "100%", background: k, borderRadius: 10 }} />
      </div>
      {p.etiqueta && <Pie d={10}>{p.etiqueta}</Pie>}
    </Zona>
  );
};

const Tablero = ({ p, frames }) => {
  const f = useCurrentFrame();
  const rev = p.items.find((i) => i.n === p.revelar);
  const t0 = 8;
  const oculto = p.fase === "oculto";
  const e = prog(f, t0, t0 + 14);
  return (
    <Zona justify="flex-start" gap={0}>
      <div style={{ height: 250, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
        {oculto ? (
          <Entra><div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 130, color: C.gold, transform: `scale(${1 + 0.05 * Math.sin(f / 3)})`, ...Sombra }}>¿EL ÚNICO?</div></Entra>
        ) : (
          <>
            <Entra d={t0} from={1.6}><div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 138, color: C.gold, ...Sombra }}>¡{p.revelar.toUpperCase()}!</div></Entra>
            <Entra d={t0 + 3}><div style={{ fontFamily: F.serif, fontWeight: 900, fontVariantNumeric: "tabular-nums lining-nums", fontSize: 90, color: C.verde, ...Sombra }}>▲ {pctTxt(rev.pct * e, 1)}</div></Entra>
          </>
        )}
      </div>
      <div style={{ position: "relative", width: ZW, height: 700 }}>
        <BarrasFilas items={p.items} rowH={84} cascada={0.04} top={0} especial={{ nombre: p.revelar, fase: p.fase, t0 }} />
      </div>
      <div style={{ position: "absolute", bottom: 0 }}><Pie>{p.pie}</Pie></div>
    </Zona>
  );
};

const Cartera = ({ p }) => {
  const f = useCurrentFrame();
  const e = prog(f, 4, 24);
  const k = col(p.pct);
  const w = (Math.abs(p.pct) / 3) * ZW * e;
  return (
    <Zona gap={24}>
      <Entra><Etq size={50} color={C.cream} style={{ lineHeight: 1.1 }}>{p.nombre}</Etq></Entra>
      <Entra from={1.3} n={6}><div style={{ fontFamily: F.serif, fontWeight: 900, fontVariantNumeric: "tabular-nums lining-nums", fontSize: 230, lineHeight: 1, color: k, ...Sombra }}>{pctTxt(p.pct * e, 1)}</div></Entra>
      <Entra d={10}><div style={{ fontFamily: F.mono, fontSize: 54, color: C.gold, ...Sombra }}>≈ {p.euros < 0 ? "−" : "+"}{numES(Math.abs(p.euros))} € sobre {numES(p.base || 10000)} €</div></Entra>
      <div style={{ width: ZW, height: 64, background: "rgba(10,10,15,.5)", borderRadius: 10, display: "flex", justifyContent: "flex-end" }}><div style={{ width: w, height: "100%", background: k, borderRadius: 10 }} /></div>
      <Pie d={12}>ejemplo educativo, sin comisiones ni rebalanceo</Pie>
    </Zona>
  );
};

const COL_ANILLO = { acciones: C.cream, "renta fija": C.grayL, oro: C.gold, bitcoin: C.verde };
const Anillo = ({ p }) => {
  const f = useCurrentFrame();
  const e = prog(f, 0, 22);
  const R = 190, SW = 84, CIR = 2 * Math.PI * R;
  let acc = 0;
  return (
    <Zona gap={14}>
      <Entra><Etq size={44} color={C.cream}>{p.nombre}</Etq></Entra>
      <div style={{ position: "relative", width: 520, height: 520 }}>
        <svg width={520} height={520} viewBox="-260 -260 520 520" style={{ transform: `rotate(${-90 - (1 - e) * 200}deg)` }}>
          {p.composicion.map((c) => {
            const len = (c.p / 100) * CIR * e, off = (acc / 100) * CIR;
            acc += c.p;
            return <circle key={c.n} r={R} fill="none" stroke={COL_ANILLO[c.n] || C.gold} strokeWidth={SW} strokeDasharray={`${Math.max(0, len - 4)} ${CIR}`} strokeDashoffset={-off} />;
          })}
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.serif, fontWeight: 900, fontVariantNumeric: "tabular-nums lining-nums", fontSize: 78, color: col(p.pct), ...Sombra }}>{pctTxt(p.pct * e, 1)}</div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px 36px", justifyContent: "center", width: ZW }}>
        {p.composicion.map((c, i) => (
          <Entra key={c.n} d={8 + i * 3} from={1.2} n={5}><div style={{ fontFamily: F.syne, fontWeight: 700, fontSize: 36, color: C.cream, display: "flex", alignItems: "center", gap: 12, ...Sombra }}><span style={{ width: 24, height: 24, borderRadius: 12, background: COL_ANILLO[c.n] || C.gold, display: "inline-block" }} />{c.p} % {c.n}</div></Entra>
        ))}
      </div>
      <Entra d={16}><div style={{ fontFamily: F.mono, fontSize: 50, color: C.gold, ...Sombra }}>≈ {p.euros < 0 ? "−" : "+"}{numES(Math.abs(p.euros))} € sobre {numES(p.base || 10000)} €</div></Entra>
    </Zona>
  );
};

const Botones = ({ p }) => {
  const f = useCurrentFrame();
  const press = f > 24 && f < 34 ? 1 - 0.1 * Math.sin(((f - 24) / 10) * Math.PI) : 1;
  return (
    <Zona gap={50}>
      <div style={{ display: "flex", gap: 36 }}>
        {p.opciones.map((o, i) => {
          const e = spring({ frame: f - i * 5, fps: FPS, config: { damping: 9, stiffness: 190 }, durationInFrames: 16 });
          return <div key={o} style={{ width: 240, height: 240, borderRadius: 120, border: `8px solid ${C.gold}`, background: "rgba(10,10,15,.6)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.serif, fontWeight: 900, fontSize: 150, color: C.gold, transform: `scale(${e * press})`, boxShadow: f > 24 && f < 34 ? `0 0 60px ${C.gold}` : "none" }}>{o}</div>;
        })}
      </div>
      <Entra d={12}><div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 80, color: C.cream, letterSpacing: 3, textAlign: "center", ...Sombra }}>{p.texto}</div></Entra>
    </Zona>
  );
};

const Avion = ({ p }) => {
  const f = useCurrentFrame();
  const e = prog(f, 8, 44, Easing.inOut(Easing.cubic));
  const size = fitSize(p.texto, { max: 130, min: 80, maxH: 480 });
  return (
    <>
      <Zona><Entra><div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: size, lineHeight: 1.04, color: C.cream, textAlign: "center", ...Sombra }}>{p.texto}</div></Entra></Zona>
      <div style={{ position: "absolute", left: -160 + e * 1300, top: 1180 - e * 760 + 40 * Math.sin(f / 4), transform: `rotate(-24deg)` }}>
        <svg width={170} height={140} viewBox="0 0 120 100"><polygon points="4,46 116,4 74,96 54,62" fill={C.cream} /><polygon points="54,62 116,4 40,52" fill={C.gold} /></svg>
      </div>
    </>
  );
};

const Calendario = ({ p }) => {
  const f = useCurrentFrame();
  const e = prog(f, 0, 12, Easing.inOut(Easing.cubic));
  const idx = (d) => p.dias.findIndex((x) => x.n === d);
  const pos = idx(p.desdeValor ?? p.foco) + (idx(p.foco) - idx(p.desdeValor ?? p.foco)) * e;
  const BW = 160, G = 20;
  return (
    <Zona gap={36} justify="flex-start" style={{ paddingTop: 40 }}>
      <Entra><Etq size={44}>{p.titulo || "La semana que viene"}</Etq></Entra>
      <div style={{ position: "relative", width: ZW, height: 190 }}>
        <div style={{ position: "absolute", left: pos * (BW + G), top: 0, width: BW, height: 190, background: C.gold, borderRadius: 18, boxShadow: `0 0 50px rgba(201,168,76,.5)` }} />
        {p.dias.map((d, i) => {
          const act = Math.abs(pos - i) < 0.5;
          return (
            <div key={d.n} style={{ position: "absolute", left: i * (BW + G), top: 0, width: BW, height: 190, borderRadius: 18, border: `3px solid ${act ? C.gold : "rgba(244,239,230,.3)"}`, background: act ? "transparent" : "rgba(10,10,15,.55)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: act ? C.ink : C.cream }}>
              <div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 34, letterSpacing: 3 }}>{d.dia}</div>
              <div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 86, lineHeight: 1 }}>{d.n}</div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20, width: ZW }}>
        {p.citas.map((c, i) => (
          <Entra key={c} d={8 + i * 6}><div style={{ fontFamily: F.syne, fontWeight: 800, fontSize: 62, color: C.cream, display: "flex", gap: 20, alignItems: "center", ...Sombra }}><span style={{ color: C.gold }}>▪</span>{c}</div></Entra>
        ))}
      </div>
    </Zona>
  );
};

const Cierre = ({ p }) => (
  <Zona gap={28}>
    <Entra><div style={{ fontFamily: F.serif, fontWeight: 900, fontSize: 104, lineHeight: 1.02, color: C.cream, textAlign: "center", ...Sombra }}>Arquitectura<br /><span style={{ color: C.gold }}>Financiera</span></div></Entra>
    <Entra d={4}><div style={{ fontFamily: F.mono, fontSize: 34, color: C.gold }}>@arquitectura_financieralife</div></Entra>
    <Entra d={8}><div style={{ background: C.gold, color: C.ink, borderRadius: 60, padding: "18px 64px", fontFamily: F.syne, fontWeight: 800, fontSize: 70, letterSpacing: 4 }}>{p.cta.toUpperCase()}</div></Entra>
    <Entra d={11}><Etq size={44} color={C.cream}>{p.cita}</Etq></Entra>
    <Entra d={14} from={1.1} n={8} blur={3}><div style={{ fontFamily: F.mono, fontSize: 24, lineHeight: 1.35, color: C.cream, textAlign: "center", opacity: 0.92, width: 820, textShadow: "0 2px 8px rgba(0,0,0,.8)" }}>{p.aviso}</div></Entra>
  </Zona>
);

const CONT = { sting: Sting, slam: Slam, opciones: Opciones, numero: Numero, contador: Contador, texto: Texto, linea: Linea, barras: Barras, foco: Foco, tablero: Tablero, cartera: Cartera, anillo: Anillo, botones: Botones, avion: Avion, calendario: Calendario, cierre: Cierre };

// ---------- Efectos de plano ----------
const Efectos = ({ fx }) => {
  const f = useCurrentFrame();
  return (
    <>
      {fx.filter((x) => x.n === "destello").map((x, i) => {
        const k = f - Math.round(x.t * FPS);
        if (k < 0 || k > 9) return null;
        const c = x.arg === "oro" ? C.gold : x.arg === "blanco" ? "#fff" : C.alerta;
        return <AbsoluteFill key={i} style={{ background: c, opacity: 0.8 * (1 - k / 9), mixBlendMode: "screen" }} />;
      })}
      {fx.filter((x) => x.n === "glitch").map((x, i) => {
        const k = f - Math.round(x.t * FPS);
        if (k < 0 || k > 8) return null;
        const r = rng(k * 97 + 3);
        return <AbsoluteFill key={i}>{Array.from({ length: 7 }, (_, j) => <div key={j} style={{ position: "absolute", left: (r() - 0.5) * 160, top: r() * H, width: W + 200, height: 30 + r() * 110, background: j % 2 ? C.alerta : C.gold, opacity: 0.55, mixBlendMode: "screen" }} />)}</AbsoluteFill>;
      })}
    </>
  );
};

const Plano = ({ p, assets, plan, frames }) => {
  const f = useCurrentFrame();
  let asset = assets?.planos?.[p.clip?.igual || p.id];
  if (!asset && p.clip) asset = { tipo: "generado", fondo: p.clip.fondo };
  const sh = p.fxP.find((x) => x.n === "sacudida");
  let tx = 0, ty = 0;
  if (sh) { const k = f - Math.round(sh.t * FPS); if (k >= 0 && k < 8) { const a = (1 - k / 8) * 30; tx = Math.sin(k * 2.9) * a; ty = Math.cos(k * 3.7) * a * 0.8; } }
  const desl = p.fxP.find((x) => x.n === "deslizar");
  const dx = desl ? (1 - prog(f, Math.round(desl.t * FPS), Math.round(desl.t * FPS) + 8)) * 160 : 0;
  const C_ = CONT[p.tipo];
  // Entrada con empuje (2026-12-22): el plano llega un 6 % más grande y se asienta en 9 fotogramas
  const ent = prog(f, 0, 9, Easing.out(Easing.exp));
  const zoom = (sh ? 1.04 : 1) * (1.06 - 0.06 * ent);
  return (
    <AbsoluteFill style={{ transform: `translate(${tx}px,${ty}px) scale(${zoom})` }}>
      {p.tipo !== "sting" && <Fondo p={p} asset={asset} frames={frames} />}
      <AbsoluteFill style={{ transform: `translateX(${dx}px)` }}><C_ p={p} frames={frames} /></AbsoluteFill>
      <Efectos fx={p.fxP} />
      {asset?.tipo === "clip" && <div style={{ position: "absolute", left: 80, top: 1456, fontFamily: F.mono, fontSize: 20, color: C.cream, opacity: 0.8 }}>Imágenes de archivo ilustrativas</div>}
    </AbsoluteFill>
  );
};

// ---------- Capa de cine (2026-12-22): grano vivo, viñeta y un destello dorado que deriva ----------
const Cine = () => {
  const f = useCurrentFrame();
  const sx = 50 + 40 * Math.sin(f / 70), sy = 20 + 15 * Math.cos(f / 90);
  return (
    <>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${sx}% ${sy}%, rgba(201,168,76,.16), transparent 45%)`, mixBlendMode: "screen", pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 45%, transparent 55%, rgba(5,6,10,.62) 100%)", pointerEvents: "none" }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.09, mixBlendMode: "overlay", pointerEvents: "none" }}>
        <filter id="grano"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 12} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width={W} height={H} filter="url(#grano)" />
      </svg>
    </>
  );
};

// ---------- Elementos fijos ----------
const Ticker = ({ items, total }) => {
  const f = useCurrentFrame();
  const unit = items.map((i) => `${i.n.toUpperCase()} ${i.pct >= 0 ? "▲" : "▼"} ${pctTxt(i.pct, 1)}`).join("   ·   ") + "   ·   ";
  const cw = 26 * 0.6;
  const loop = unit.length * cw;
  const x = -((f * 3.2) % loop);
  return (
    <div style={{ position: "absolute", left: 0, top: 1490, width: W, height: 58, background: "rgba(10,10,15,.92)", borderTop: `3px solid ${C.gold}`, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: x, top: 0, height: 55, lineHeight: "55px", fontFamily: F.mono, fontSize: 26, color: C.cream, whiteSpace: "pre" }}>
        {[0, 1, 2].map((k) => <span key={k}>{items.map((i, j) => <span key={j}><span style={{ color: C.grayL }}>{i.n.toUpperCase()} </span><span style={{ color: i.pct >= 0 ? C.verde : C.baja }}>{i.pct >= 0 ? "▲" : "▼"} {pctTxt(i.pct, 1)}</span>{"   ·   "}</span>)}</span>)}
      </div>
      <div style={{ position: "absolute", left: 0, top: -3, height: 3, width: (f / total) * W, background: C.cream }} />
    </div>
  );
};

const Chips = ({ plan, p }) => (
  <>
    {plan.voz_ia !== false && <div style={{ position: "absolute", left: 80, top: 252, display: "flex", alignItems: "center", gap: 12, padding: "9px 22px", borderRadius: 30, background: "rgba(10,10,15,.72)", border: `2px solid ${C.gold}`, fontFamily: F.syne, fontWeight: 700, fontSize: 26, color: C.cream }}>
      <span style={{ width: 12, height: 12, borderRadius: 6, background: C.gold }} />Voz generada con IA
    </div>}
    <div style={{ position: "absolute", right: 120, top: 258, fontFamily: F.mono, fontSize: 26, color: C.gold, textShadow: "0 2px 8px rgba(0,0,0,.8)" }}>{plan.formato === "reel" ? plan.serie : `Ep. ${plan.episodio}`}</div>
    {p?.rotulo && <div style={{ position: "absolute", left: 80, top: 306, fontFamily: F.syne, fontWeight: 700, fontSize: 25, color: C.ink, background: C.gold, padding: "6px 18px", borderRadius: 8 }}>{plan.cartera?.rotulo}</div>}
  </>
);

const Subs = ({ bloques }) => {
  const f = useCurrentFrame();
  const b = bloques.find((x) => f >= x.f0 && f < x.f1);
  if (!b) return null;
  const act = b.ws.reduce((a, w, i) => (w.f0 <= f ? i : a), 0);
  const e = prog(f, b.f0, b.f0 + 3);
  // 2026-12-22: espacios reales entre palabras (antes no había dónde partir y el subtítulo se salía del cuadro) y tamaño según el largo
  const largo = b.ws.reduce((a, w) => a + w.w.length + 1, 0);
  const fs = largo > 24 ? 56 : largo > 18 ? 62 : 72;
  return (
    <div style={{ position: "absolute", left: 80, top: 1276, width: 880, height: 170, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ maxWidth: 880, fontFamily: F.syne, fontWeight: 800, fontSize: fs, lineHeight: 1.08, textAlign: "center", color: C.cream, overflowWrap: "break-word", transform: `scale(${0.86 + 0.14 * e})`, WebkitTextStroke: `11px ${C.navy}`, paintOrder: "stroke fill", textShadow: "0 5px 22px rgba(0,0,0,.65)" }}>
        {b.ws.map((w, i) => (
          <React.Fragment key={i}>
            <span style={{ color: i === act ? C.gold : C.cream, display: "inline-block", transform: i === act ? "translateY(-4px) scale(1.06)" : "none" }}>{w.w}</span>
            {i < b.ws.length - 1 ? " " : ""}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export const SemanalV2 = ({ plan, manifest, assets }) => {
  const tl = calcularV2(plan, manifest);
  const bloques = React.useMemo(() => bloquesSub(tl), [plan, manifest]);
  const f = useCurrentFrame();
  const actual = tl.planos.find((p) => f >= p.desde && f < p.desde + p.frames);
  return (
    <AbsoluteFill style={{ background: C.navy }}>
      <style>{fontFace}</style>
      {tl.planos.map((p) => (
        <Sequence key={p.id} from={p.desde} durationInFrames={p.frames}>
          <Plano p={p} assets={assets} plan={plan} frames={p.frames} />
        </Sequence>
      ))}
      <Cine />
      <Chips plan={plan} p={actual} />
      <Subs bloques={bloques} />
      {plan.ticker?.length > 0 && <Ticker items={plan.ticker} total={tl.totalFrames} />}
      {plan.ejemplo && <div style={{ position: "absolute", left: 0, top: 880, width: W, textAlign: "center", fontFamily: F.syne, fontWeight: 800, fontSize: 60, color: C.alerta, opacity: 0.55, transform: "rotate(-14deg)" }}>EJEMPLO, DATOS FICTICIOS</div>}
    </AbsoluteFill>
  );
};
