import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
const CSS = `
@font-face{font-family:'Playfair Display';font-weight:900;src:url(${staticFile("fonts/playfair-display-latin-900-normal.woff2")}) format('woff2');}
@font-face{font-family:'Playfair Display';font-weight:700;src:url(${staticFile("fonts/playfair-display-latin-700-normal.woff2")}) format('woff2');}
@font-face{font-family:'DM Mono';font-weight:400;src:url(${staticFile("fonts/dm-mono-latin-400-normal.woff2")}) format('woff2');}
@font-face{font-family:'Syne';font-weight:800;src:url(${staticFile("fonts/syne-latin-800-normal.woff2")}) format('woff2');}
`;
const NAVY = "#1c2333", GOLD = "#c9a84c", CREAM = "#f4efe6";
const Fondo = ({ children }) => (
  <AbsoluteFill style={{ background: NAVY, backgroundImage: "linear-gradient(rgba(201,168,76,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(201,168,76,.05) 1px,transparent 1px)", backgroundSize: "60px 60px" }}>
    <style>{CSS}</style>{children}
  </AbsoluteFill>
);
const Etiqueta = ({ t, size = 36 }) => (
  <div style={{ fontFamily: "Syne", fontWeight: 800, fontSize: size, letterSpacing: 5, color: GOLD, borderLeft: `5px solid ${GOLD}`, paddingLeft: 24, textTransform: "uppercase" }}>{t}</div>
);
export const TituloFinStreak = () => (
  <Fondo>
    <div style={{ position: "absolute", left: 72, right: 72, top: 520, display: "flex", flexDirection: "column", gap: 56 }}>
      <Etiqueta t="Arquitectura Financiera" />
      <div style={{ fontFamily: "Playfair Display", fontWeight: 900, fontSize: 190, color: GOLD, lineHeight: 1 }}>FinStreak</div>
      <div style={{ fontFamily: "Playfair Display", fontWeight: 700, fontSize: 86, color: CREAM, lineHeight: 1.1 }}>Aprende a manejar<br />tu dinero</div>
      <div style={{ fontFamily: "DM Mono", fontSize: 38, color: "#9ca3af" }}>Curso gratis con retos</div>
    </div>
    <div style={{ position: "absolute", left: 72, bottom: 400, fontFamily: "DM Mono", fontSize: 36, color: CREAM }}>@arquitectura_financieralife</div>
  </Fondo>
);
export const MiniaturaFinStreak = () => (
  <Fondo>
    <div style={{ position: "absolute", left: 72, top: 72 }}><Etiqueta t="Arquitectura Financiera" size={34} /></div>
    <div style={{ position: "absolute", left: 72, top: 150, fontFamily: "Playfair Display", fontWeight: 900, fontSize: 250, color: GOLD, lineHeight: 1 }}>FinStreak</div>
    <div style={{ position: "absolute", left: 72, top: 440, right: 72, whiteSpace: "nowrap", fontFamily: "Playfair Display", fontWeight: 700, fontSize: 72, color: CREAM, lineHeight: 1.1 }}>Aprende a manejar tu dinero</div>
    <div style={{ position: "absolute", left: 72, bottom: 64, fontFamily: "Syne", fontWeight: 800, fontSize: 40, color: NAVY, background: GOLD, padding: "10px 28px", letterSpacing: 3 }}>CURSO GRATIS</div>
  </Fondo>
);
