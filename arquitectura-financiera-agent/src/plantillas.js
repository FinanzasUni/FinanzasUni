// Plantillas HTML de las slides (1080x1350). Todo lo visual sale de tema.js; aquí solo hay estructura.
// Tipos de slide: portada | texto | lista | dato | comparar | tabla | cierre
import { tema, variablesCSS } from "./tema.js";

export const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Reduce el tamaño de letra cuando el texto es largo, para que nunca se salga de la slide.
export function ajustar(base, texto, umbral) {
  const n = String(texto ?? "").length;
  return n <= umbral ? base : Math.max(Math.round(base * Math.sqrt(umbral / n)), Math.round(base * 0.55));
}

function esClaro(fondo) {
  return fondo === "cream" || fondo === "gold";
}

function fondoDe(slide, i, total) {
  if (slide.fondo) return slide.fondo;
  if (slide.tipo === "portada" || slide.tipo === "cierre" || i === 0 || i === total - 1) return "navy";
  return tema.fondos[(i - 1) % tema.fondos.length];
}

function cuerpoSlide(s, claro) {
  const t = tema.tamanos;
  const cTitulo = claro ? "var(--navy)" : "var(--cream)";
  const cSub = claro ? "rgba(0,0,0,.62)" : "var(--gris-claro)";
  const acento = claro ? "var(--navy)" : "var(--gold)";
  const etiqueta = s.etiqueta ? `<div class="tag" style="color:${acento};border-color:${acento}">${esc(s.etiqueta)}</div>` : "";
  const titulo = (base, umbral) =>
    s.titulo ? `<div class="h" style="color:${cTitulo};font-size:${ajustar(base, s.titulo, umbral)}px">${esc(s.titulo).replace(/\n/g, "<br>")}</div>` : "";
  const sub = s.subtexto
    ? `<div class="sub" style="color:${cSub};font-size:${ajustar(t.subtexto, s.subtexto, 120)}px">${esc(s.subtexto)}</div>`
    : "";

  switch (s.tipo) {
    case "portada":
      return `${etiqueta}${titulo(t.portada, 55)}${sub}`;
    case "lista": {
      const puntos = (s.puntos || []).slice(0, 6);
      const tp = ajustar(t.punto, puntos.join(" "), 180);
      return `${etiqueta}${titulo(t.titulo, 60)}<ul class="lista">${puntos
        .map((p) => `<li style="color:${cSub};font-size:${tp}px"><i style="color:${acento}">◆</i>${esc(p)}</li>`)
        .join("")}</ul>${sub}`;
    }
    case "dato":
      return `${etiqueta}<div class="cifra" style="color:${claro ? "var(--oxido)" : "var(--gold)"};font-size:${ajustar(t.cifra, s.cifra, 6)}px">${esc(s.cifra)}</div>${titulo(t.titulo * 0.62, 70)}${sub}`;
    case "comparar": {
      const col = (c = {}, color) =>
        `<div class="col"><div class="col-t" style="color:${color}">${esc(c.titulo)}</div>${(c.puntos || [])
          .slice(0, 4)
          .map((p) => `<div class="col-p" style="color:${cSub}">${esc(p)}</div>`)
          .join("")}</div>`;
      return `${etiqueta}${titulo(t.titulo * 0.85, 60)}<div class="dos">${col(s.izquierda, claro ? "var(--navy)" : "var(--gold)")}<div class="raya"></div>${col(s.derecha, claro ? "var(--oxido)" : "var(--cream)")}</div>${sub}`;
    }
    case "tabla": {
      const filas = (s.filas || []).slice(0, 6);
      return `${etiqueta}${titulo(t.titulo * 0.8, 60)}<table>${filas
        .map(
          (f) =>
            `<tr><td style="color:${cTitulo}">${esc(f.concepto)}${f.fecha ? `<small style="color:${cSub}">${esc(f.fecha)}</small>` : ""}</td><td class="n" style="color:${claro ? "var(--oxido)" : "var(--gold)"}">${esc(f.valor)}</td></tr>`
        )
        .join("")}</table>${sub}`;
    }
    case "cierre":
      return `${etiqueta}${titulo(t.titulo, 55)}${sub}${s.cta ? `<div class="cta">${esc(s.cta)}</div>` : ""}`;
    default: // texto
      return `${etiqueta}${titulo(t.titulo, 60)}${sub}`;
  }
}

export function htmlSlide(slide, i, total, { informe = false, simulado = false } = {}) {
  const fondo = fondoDe(slide, i, total);
  const claro = esClaro(fondo);
  const colorMarca = claro ? "rgba(0,0,0,.42)" : "rgba(201,168,76,.6)";
  const colorIdx = claro ? "rgba(0,0,0,.12)" : "rgba(201,168,76,.14)";
  const fuente = slide.fuente
    ? `<div class="fuente" style="color:${claro ? "rgba(0,0,0,.5)" : "var(--gris)"};font-size:${tema.tamanos.fuente}px">Fuente: ${esc(slide.fuente)}${slide.fecha_dato ? ` · dato a ${esc(slide.fecha_dato)}` : ""}</div>`
    : "";
  const marcaTop = informe ? tema.etiquetaInforme : tema.marca;
  const ultima = i === total - 1;
  const aviso = simulado ? `<div class="sim">SIMULADO · NO PUBLICAR</div>` : "";
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
<link href="${tema.fuentes.googleFonts}" rel="stylesheet">
<style>
${variablesCSS()}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${tema.ancho}px;height:${tema.alto}px;overflow:hidden}
body{font-family:var(--f-cuerpo)}
.wrap{width:${tema.ancho}px;height:${tema.alto}px;position:relative;overflow:hidden;background:var(--${fondo})}
.grid{position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 60px,${claro ? "rgba(0,0,0,.04)" : "rgba(201,168,76,.05)"} 60px,${claro ? "rgba(0,0,0,.04)" : "rgba(201,168,76,.05)"} 61px),repeating-linear-gradient(90deg,transparent,transparent 60px,${claro ? "rgba(0,0,0,.04)" : "rgba(201,168,76,.05)"} 60px,${claro ? "rgba(0,0,0,.04)" : "rgba(201,168,76,.05)"} 61px)}
.s{position:relative;z-index:1;width:100%;height:100%;padding:72px 76px 62px;display:flex;flex-direction:column;justify-content:space-between}
.top{display:flex;justify-content:space-between;align-items:center}
.marca{font-size:22px;letter-spacing:4px;text-transform:uppercase;color:${colorMarca}}
.idx{font-family:var(--f-titulo);font-size:110px;font-weight:900;line-height:1;color:${colorIdx}}
.body{flex:1;display:flex;flex-direction:column;justify-content:center;padding:40px 0}
.tag{font-size:${tema.tamanos.etiqueta}px;letter-spacing:5px;text-transform:uppercase;margin-bottom:30px;border-left:5px solid;padding-left:18px}
.h{font-family:var(--f-titulo);font-weight:900;line-height:1.15}
.sub{margin-top:28px;line-height:1.55}
.cifra{font-family:var(--f-titulo);font-weight:900;line-height:1;margin-bottom:26px}
.lista{list-style:none;margin-top:34px}
.lista li{position:relative;padding-left:52px;line-height:1.6;margin-bottom:10px}
.lista i{position:absolute;left:0;top:.5em;font-style:normal;font-size:18px}
.dos{display:grid;grid-template-columns:1fr 2px 1fr;gap:34px;margin-top:34px}
.raya{background:rgba(201,168,76,.3)}
.col-t{font-family:var(--f-acento);font-size:36px;font-weight:700;margin-bottom:20px}
.col-p{font-size:32px;line-height:1.55;margin-bottom:12px}
table{width:100%;border-collapse:collapse;margin-top:34px}
td{padding:22px 0;border-top:1px solid rgba(201,168,76,.3);font-size:32px;vertical-align:baseline}
td small{display:block;font-size:20px;margin-top:6px}
td.n{font-family:var(--f-titulo);font-weight:900;font-size:50px;text-align:right}
.cta{display:inline-block;align-self:flex-start;margin-top:36px;padding:14px 28px;background:var(--gold);color:var(--ink);font-family:var(--f-acento);font-weight:700;font-size:40px}
.fuente{margin-top:30px;letter-spacing:1px;line-height:1.4}
.bot{border-top:1px solid ${claro ? "rgba(0,0,0,.15)" : "rgba(201,168,76,.2)"};padding-top:22px;display:flex;justify-content:space-between;align-items:center}
.handle{font-size:24px;letter-spacing:2px;color:${claro ? "rgba(0,0,0,.45)" : "rgba(201,168,76,.55)"}}
.flecha{font-size:42px;color:${claro ? "var(--ink)" : "var(--gold)"}}
.sim{position:absolute;top:0;left:0;right:0;z-index:5;background:#b54a2f;color:#fff;text-align:center;font-size:20px;letter-spacing:4px;padding:6px}
</style></head><body><div class="wrap"><div class="grid"></div>${aviso}<div class="s">
<div class="top"><span class="marca">${esc(marcaTop)}</span><span class="idx">${String(i + 1).padStart(2, "0")}</span></div>
<div class="body">${cuerpoSlide(slide, claro)}${fuente}</div>
<div class="bot"><span class="handle">${esc(tema.handle)}</span><span class="flecha">${ultima ? "" : "→"}</span></div>
</div></div></body></html>`;
}
