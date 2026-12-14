// Plantillas HTML de las slides (1080x1350). Todo lo visual sale de tema.js; aquí solo hay estructura.
// Estilo v2 «cinematográfico» (Diego, 2026-12-14): todo oscuro con brillo dorado, portada con imagen de fondo
// (slide.imagen, archivo de la carpeta de la pieza) y palabras resaltadas en dorado con *asteriscos*.
// Tipos de slide: portada | texto | lista | dato | comparar | tabla | cierre
// Campos opcionales de la pieza/slide: serie (etiqueta de serie arriba, p. ej. «EL MAPA DEL DINERO»), parte («PARTE 1»).
import { tema, variablesCSS } from "./tema.js";

export const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// *texto* → dorado. Se aplica después de escapar.
const oro = (s) => esc(s).replace(/\*([^*]+)\*/g, '<b class="oro">$1</b>').replace(/\n/g, "<br>");
const plano = (s) => String(s ?? "").replace(/\*/g, "");
// Las etiquetas van limpias, sin emojis (estilo v2).
const sinEmoji = (s) => String(s ?? "").replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").trim();

// Reduce el tamaño de letra cuando el texto es largo, para que nunca se salga de la slide.
export function ajustar(base, texto, umbral) {
  const n = plano(texto).length;
  return n <= umbral ? base : Math.max(Math.round(base * Math.sqrt(umbral / n)), Math.round(base * 0.55));
}

// Si el título no trae *resaltado*, la última línea (o la última palabra) va en dorado.
function resaltarPorDefecto(t) {
  if (!t || t.includes("*")) return t;
  if (t.includes("\n")) {
    const l = t.split("\n");
    l[l.length - 1] = `*${l[l.length - 1]}*`;
    return l.join("\n");
  }
  const p = t.trim().split(/\s+/);
  if (p.length < 3) return t;
  const n = p.length >= 6 ? 2 : 1;
  return `${p.slice(0, -n).join(" ")} *${p.slice(-n).join(" ")}*`;
}

function cuerpoSlide(s, i) {
  const t = tema.tamanos;
  const etiqueta = s.etiqueta ? `<div class="tag">${esc(sinEmoji(s.etiqueta))}</div>` : "";
  const titulo = (base, umbral, extra = "") =>
    s.titulo ? `<div class="h ${extra}" style="font-size:${ajustar(base, s.titulo, umbral)}px">${oro(resaltarPorDefecto(s.titulo))}</div>` : "";
  const sub = s.subtexto ? `<div class="sub" style="font-size:${ajustar(t.subtexto, s.subtexto, 130)}px">${oro(s.subtexto)}</div>` : "";

  switch (s.tipo) {
    case "portada":
      // La parte en dorado se agranda solo si es corta (≤ 7 letras), para que no salte de línea.
      return `${etiqueta}<div class="h portada" style="font-size:${ajustar(t.portada, s.titulo, 30)}px">${oro(resaltarPorDefecto(s.titulo)).replace(/<b class="oro">([^<]+)<\/b>/g, (m, x) => (x.length <= 7 ? `<b class="oro grande">${x}</b>` : m))}</div>${sub}`;
    case "lista": {
      const puntos = (s.puntos || []).slice(0, 6);
      const tp = ajustar(t.punto, puntos.join(" "), 170);
      return `${etiqueta}${titulo(t.titulo, 50)}<div class="cards">${puntos
        .map((p, k) => `<div class="card"><span class="num">${String(k + 1).padStart(2, "0")}</span><span style="font-size:${tp}px">${oro(p)}</span></div>`)
        .join("")}</div>${sub}`;
    }
    case "dato":
      return `${etiqueta}<div class="cifra" style="font-size:${ajustar(t.cifra, s.cifra, 5)}px">${esc(s.cifra)}</div>${titulo(t.titulo * 0.66, 70)}${sub}`;
    case "comparar": {
      const col = (c = {}, cls) =>
        `<div class="col ${cls}"><div class="col-t">${esc(c.titulo)}</div>${(c.puntos || [])
          .slice(0, 5)
          .map((p) => `<div class="col-p"><i>${cls === "si" ? "✓" : "✕"}</i>${oro(p)}</div>`)
          .join("")}</div>`;
      return `${etiqueta}${titulo(t.titulo * 0.9, 50)}<div class="dos">${col(s.izquierda, "si")}${col(s.derecha, "no")}</div>${sub}`;
    }
    case "tabla": {
      const filas = (s.filas || []).slice(0, 6);
      return `${etiqueta}${titulo(t.titulo * 0.85, 50)}<div class="tabla">${filas
        .map(
          (f) =>
            `<div class="fila"><div class="c">${oro(f.concepto)}${f.fecha ? `<small>${esc(f.fecha)}</small>` : ""}</div><div class="n">${esc(f.valor)}</div></div>`
        )
        .join("")}</div>${sub}`;
    }
    case "cierre":
      return `${etiqueta}${titulo(t.titulo * 1.05, 45)}${sub}${s.cta ? `<div class="cta">${esc(s.cta)} →</div>` : ""}`;
    default: // texto
      return `${etiqueta}${titulo(t.titulo, 50)}${sub}`;
  }
}

// opts.imagen: data URI de la imagen de fondo de la slide (la prepara render.js a partir de slide.imagen).
export function htmlSlide(slide, i, total, { informe = false, simulado = false, serie = "", parte = "", imagen = "" } = {}) {
  const c = tema.colores;
  const fuente = slide.fuente
    ? `<div class="fuente">Fuente: ${esc(slide.fuente)}${slide.fecha_dato ? ` · dato a ${esc(slide.fecha_dato)}` : ""}</div>`
    : "";
  const etiquetaSerie = slide.serie || serie || (informe ? tema.etiquetaInforme : tema.marca);
  const ultima = i === total - 1;
  const esPortada = slide.tipo === "portada" || i === 0;
  const conImagen = esPortada && imagen;
  const badge = esPortada && (slide.parte || parte) ? `<span class="parte">${esc(slide.parte || parte)}</span>` : `<span class="idx">${String(i + 1).padStart(2, "0")}</span>`;
  const aviso = simulado ? `<div class="sim">SIMULADO · NO PUBLICAR</div>` : "";
  const fondo = conImagen
    ? `<div class="foto" style="background-image:url('${imagen}')"></div><div class="velo"></div>`
    : `<div class="glow"></div><div class="grid"></div>`;
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
<link href="${tema.fuentes.googleFonts}" rel="stylesheet">
<style>
${variablesCSS()}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${tema.ancho}px;height:${tema.alto}px;overflow:hidden}
body{font-family:var(--f-cuerpo);color:var(--cream)}
.wrap{width:${tema.ancho}px;height:${tema.alto}px;position:relative;overflow:hidden;background:linear-gradient(180deg,${c.navy} 0%,${c.fondoProfundo} 100%)}
.glow{position:absolute;inset:0;background:radial-gradient(ellipse 70% 45% at 88% 4%,rgba(201,168,76,.22),transparent 70%),radial-gradient(ellipse 60% 40% at 0% 100%,rgba(201,168,76,.12),transparent 70%)}
.grid{position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 60px,rgba(201,168,76,.045) 60px,rgba(201,168,76,.045) 61px),repeating-linear-gradient(90deg,transparent,transparent 60px,rgba(201,168,76,.045) 60px,rgba(201,168,76,.045) 61px)}
.foto{position:absolute;left:0;right:0;top:${slide.imagen_top ?? tema.portadaImagenTop}px;height:${tema.ancho * 1.25}px;background-size:${tema.ancho}px auto;background-position:center top;background-repeat:no-repeat;-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 240px);mask-image:linear-gradient(180deg,transparent 0,#000 240px)}
.velo{position:absolute;inset:0;background:linear-gradient(180deg,${c.fondoProfundo} 0%,${c.fondoProfundo} 30%,rgba(14,18,28,.75) 42%,rgba(14,18,28,0) 54%,rgba(14,18,28,0) 80%,rgba(14,18,28,.95) 100%)}
.s{position:relative;z-index:1;width:100%;height:100%;padding:80px 76px 62px;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center;gap:24px}
.serie{display:flex;align-items:center;gap:18px;font-family:var(--f-acento);font-weight:800;font-size:23px;letter-spacing:.24em;text-transform:uppercase;color:var(--gold);white-space:nowrap}
.serie:before{content:"";width:56px;height:3px;background:var(--gold);flex:none}
.parte{font-family:var(--f-cuerpo);font-weight:500;font-size:22px;letter-spacing:.18em;text-transform:uppercase;color:var(--cream);border:2px solid var(--gold);padding:8px 16px;white-space:nowrap}
.idx{font-family:var(--f-titulo);font-size:96px;font-weight:900;line-height:1;color:transparent;-webkit-text-stroke:2px rgba(201,168,76,.35)}
.body{flex:1;display:flex;flex-direction:column;justify-content:${conImagen ? "flex-start" : "center"};padding:${conImagen ? "56px" : "40px"} 0 40px}
.tag{font-family:var(--f-acento);font-weight:700;font-size:${tema.tamanos.etiqueta}px;letter-spacing:.28em;text-transform:uppercase;color:var(--gold);margin-bottom:30px;border-left:5px solid var(--gold);padding-left:18px}
.h{font-family:var(--f-titulo);font-weight:900;line-height:1.08;color:var(--cream);text-shadow:0 6px 30px rgba(0,0,0,.55)}
.h.portada{text-transform:uppercase;line-height:.93;letter-spacing:-.01em}
.h.portada .oro.grande{font-size:1.18em;display:inline-block}
.oro{color:${c.oroBrillo};font-weight:inherit;text-shadow:0 0 36px rgba(201,168,76,.35)}
.sub .oro,.card .oro,.col-p .oro,.c .oro{text-shadow:none;font-weight:500}
.sub{margin-top:28px;line-height:1.45;color:var(--cream);opacity:.92;text-shadow:0 2px 12px rgba(0,0,0,.9);max-width:900px}
.cifra{font-family:var(--f-titulo);font-weight:900;line-height:1;margin-bottom:30px;color:${c.oroBrillo};text-shadow:0 0 60px rgba(201,168,76,.45)}
.cards{display:flex;flex-direction:column;gap:18px;margin-top:40px}
.card{display:flex;align-items:center;gap:28px;padding:26px 30px;background:rgba(255,255,255,.035);border:1px solid rgba(201,168,76,.28);border-left:5px solid var(--gold);line-height:1.35}
.num{font-family:var(--f-titulo);font-weight:900;font-size:44px;color:var(--gold);min-width:62px}
.dos{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:40px}
.col{padding:32px 30px;background:rgba(255,255,255,.035);border:1px solid rgba(201,168,76,.28)}
.col.si{border-top:6px solid var(--gold)}
.col.no{border-top:6px solid var(--alerta)}
.col-t{font-family:var(--f-acento);font-size:36px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;margin-bottom:22px}
.col.si .col-t{color:var(--gold)} .col.no .col-t{color:#e07a5f}
.col-p{font-size:30px;line-height:1.4;margin-bottom:16px;display:flex;gap:14px}
.col-p i{font-style:normal;font-weight:700} .col.si i{color:var(--gold)} .col.no i{color:#e07a5f}
.tabla{margin-top:40px;display:flex;flex-direction:column;gap:16px}
.fila{display:flex;justify-content:space-between;align-items:center;gap:24px;padding:26px 32px;background:rgba(255,255,255,.035);border:1px solid rgba(201,168,76,.28);border-left:5px solid var(--gold)}
.c{font-size:32px;line-height:1.3} .c small{display:block;font-size:19px;margin-top:6px;color:var(--gris-claro)}
.n{font-family:var(--f-titulo);font-weight:900;font-size:52px;color:${c.oroBrillo};text-align:right;white-space:nowrap}
.cta{display:inline-block;align-self:flex-start;margin-top:40px;padding:18px 34px;background:linear-gradient(180deg,${c.oroBrillo},var(--gold));color:var(--ink);font-family:var(--f-acento);font-weight:800;font-size:36px;letter-spacing:.04em;box-shadow:0 10px 40px rgba(201,168,76,.3)}
.fuente{margin-top:30px;letter-spacing:1px;line-height:1.4;font-size:${tema.tamanos.fuente}px;color:var(--gris-claro)}
.bot{border-top:1px solid rgba(201,168,76,.45);padding-top:24px;display:flex;justify-content:space-between;align-items:center}
.handle{font-size:22px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
.desliza{font-family:var(--f-acento);font-weight:800;font-size:22px;letter-spacing:.2em;color:var(--cream)}
.sim{position:absolute;top:0;left:0;right:0;z-index:5;background:#b54a2f;color:#fff;text-align:center;font-size:20px;letter-spacing:4px;padding:6px}
</style></head><body><div class="wrap">${fondo}${aviso}<div class="s">
<div class="top"><span class="serie">${esc(sinEmoji(etiquetaSerie))}</span>${badge}</div>
<div class="body">${cuerpoSlide(slide, i)}${fuente}</div>
<div class="bot"><span class="handle">${esc(tema.handle)}</span><span class="desliza">${ultima ? "GUÁRDALO" : "DESLIZA →"}</span></div>
</div></div></body></html>`;
}
