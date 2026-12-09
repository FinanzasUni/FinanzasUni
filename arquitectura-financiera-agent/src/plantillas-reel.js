// Escenas de reel (1080x1920). Cada escena es una página HTML con window.setT(t): estado de la animación en el segundo t.
// Los colores y tipos salen de tema.js. Plantillas: dato-animado | noticia-30s | mito-vs-realidad.
import { tema, variablesCSS } from "./tema.js";
import { esc, ajustar } from "./plantillas.js";

export const PLANTILLAS_REEL = {
  "dato-animado": { etiqueta: "El dato", escenas: "gancho, cifra, texto, cierre" },
  "noticia-30s": { etiqueta: "La noticia y tu bolsillo", escenas: "gancho, puntos, texto, cierre" },
  "mito-vs-realidad": { etiqueta: "Mito vs realidad", escenas: "mito, realidad, texto, cierre" },
};

// Separa "1.630 €" en prefijo / número / decimales / sufijo para animar el contador.
export function partirCifra(c) {
  const m = String(c ?? "").match(/^(\D*?)(\d[\d.,]*)(.*)$/);
  if (!m) return null;
  let n = m[2];
  let dec = 0;
  if (/,\d+$/.test(n)) {
    dec = n.split(",")[1].length;
    n = n.replace(/\./g, "").replace(",", ".");
  } else if (/\.\d{3}(\.\d{3})*$/.test(n)) {
    n = n.replace(/\./g, "");
  }
  const v = Number(n);
  return Number.isFinite(v) ? { pre: m[1], v, dec, post: m[3] } : null;
}

// Trocea la locución en subtítulos de pocas palabras con tiempos proporcionales a su longitud.
export function cuesDe(locucion, duracion) {
  const palabras = String(locucion || "").split(/\s+/).filter(Boolean);
  const trozos = [];
  let actual = [];
  for (const p of palabras) {
    actual.push(p);
    if (actual.length >= 5 || /[.,;:!?]$/.test(p) && actual.length >= 2) {
      trozos.push(actual.join(" "));
      actual = [];
    }
  }
  if (actual.length) trozos.push(actual.join(" "));
  const total = trozos.reduce((a, t) => a + t.length, 0) || 1;
  let t0 = 0;
  return trozos.map((texto) => {
    const d = (texto.length / total) * duracion;
    const c = { t0, t1: t0 + d, texto };
    t0 += d;
    return c;
  });
}

function cuerpo(e, pieza, etiquetaPlantilla, duracion) {
  const T = tema.tamanos;
  const anim = [];
  const A = (html, d = 0, k = "up") => `<div class="a" data-d="${d}" data-k="${k}">${html}</div>`;
  const pantalla = esc(e.pantalla || "").replace(/\n/g, "<br>");
  const etiqueta = (txt, color = "var(--gold)", d = 0.1) => A(`<div class="tag" style="color:${color};border-color:${color}">${esc(txt)}</div>`, d);
  const fuente = pieza.fuente
    ? A(`<div class="fuente">Fuente: ${esc(pieza.fuente)}${pieza.fecha_dato ? ` · dato a ${esc(pieza.fecha_dato)}` : ""}</div>`, 0.9, "fade")
    : "";
  switch (e.tipo) {
    case "cifra": {
      const c = partirCifra(e.cifra);
      const fs = ajustar(240, e.cifra, 5); // la tipografía del título es ancha: con 7+ caracteres (1.630 €) se salía del borde
      const num = c
        ? `<span>${esc(c.pre)}</span><span class="cnt" data-v="${c.v}" data-dec="${c.dec}">0</span><span>${esc(c.post)}</span>`
        : esc(e.cifra);
      return `${etiqueta(etiquetaPlantilla)}${A(`<div class="cifra" style="font-size:${fs}px">${num}</div>`, 0.3, "pop")}${A(`<div class="txt" style="font-size:${ajustar(64, e.pantalla, 70)}px">${pantalla}</div>`, 1.3)}${fuente}`;
    }
    case "puntos": {
      const pts = (e.puntos || []).slice(0, 4);
      const paso = Math.max(0.9, (duracion - 1.6) / Math.max(pts.length, 1) * 0.85);
      return `${etiqueta(etiquetaPlantilla)}${A(`<div class="h" style="font-size:${ajustar(92, e.pantalla, 40)}px">${pantalla}</div>`, 0.2)}<div class="pts">${pts
        .map((p, i) => A(`<div class="pt"><b>${i + 1}</b><span style="font-size:${ajustar(52, p, 55)}px">${esc(p)}</span></div>`, 1.0 + i * paso))
        .join("")}</div>`;
    }
    case "mito":
      return `${etiqueta("Mito", "var(--alerta)")}${A(`<div class="h tach-w" style="font-size:${ajustar(96, e.pantalla, 45)}px"><span class="tx">${pantalla}</span><i class="tach" data-d="1.4"></i></div>`, 0.3)}`;
    case "realidad":
      return `${etiqueta("Realidad", "var(--verde)")}${A(`<div class="h" style="font-size:${ajustar(96, e.pantalla, 45)}px;color:var(--cream)">${pantalla}</div>`, 0.3, "pop")}`;
    case "cierre":
      return `${A(`<div class="h" style="font-size:${ajustar(88, e.pantalla, 45)}px">${pantalla}</div>`, 0.2)}${A(`<div class="cta">${esc(e.cta || "Guárdalo")}</div>`, 0.9, "pop")}${fuente}`;
    case "gancho":
      return `${etiqueta(etiquetaPlantilla)}${A(`<div class="h" style="font-size:${ajustar(104, e.pantalla, 40)}px">${pantalla}</div>`, 0.25)}`;
    default: // texto
      return `${etiqueta(e.etiqueta || etiquetaPlantilla)}${A(`<div class="h" style="font-size:${ajustar(80, e.pantalla, 60)}px;font-weight:700">${pantalla}</div>`, 0.2)}`;
  }
}

const CSS = () => `${variablesCSS()}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${tema.reel.ancho}px;height:${tema.reel.alto}px;overflow:hidden}
body{font-family:var(--f-cuerpo)}
.wrap{width:100%;height:100%;position:relative;overflow:hidden}
.grid{position:absolute;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 60px,rgba(201,168,76,.05) 60px,rgba(201,168,76,.05) 61px),repeating-linear-gradient(90deg,transparent,transparent 60px,rgba(201,168,76,.05) 60px,rgba(201,168,76,.05) 61px)}
.top{position:absolute;top:250px;left:76px;right:76px;display:flex;justify-content:space-between;align-items:center}
.marca{font-size:24px;letter-spacing:4px;text-transform:uppercase;color:rgba(201,168,76,.65)}
.ia{font-size:22px;letter-spacing:2px;color:var(--cream);border:2px solid rgba(244,239,230,.5);padding:8px 16px;border-radius:30px;background:rgba(0,0,0,.35)}
.main{position:absolute;left:76px;right:76px;top:430px;height:900px;display:flex;flex-direction:column;justify-content:center}
.a{opacity:0;will-change:transform,opacity}
.tag{font-size:26px;letter-spacing:5px;text-transform:uppercase;margin-bottom:34px;border-left:6px solid;padding-left:20px}
.h{font-family:var(--f-titulo);font-weight:900;line-height:1.15;color:var(--cream)}
.txt{margin-top:30px;color:var(--gris-claro);line-height:1.4}
.cifra{font-family:var(--f-titulo);font-weight:900;line-height:1;color:var(--gold);white-space:nowrap}
.pts{margin-top:46px}.pt{display:flex;gap:26px;align-items:baseline;margin-bottom:34px;border-top:1px solid rgba(201,168,76,.25);padding-top:26px}
.pt b{font-family:var(--f-titulo);font-size:70px;color:var(--gold);width:60px}.pt span{color:var(--cream);line-height:1.3}
.tach-w{position:relative;display:inline-block}.tach{position:absolute;left:0;top:52%;height:10px;width:0;background:var(--alerta);display:block}
.tach-w .tx{color:rgba(244,239,230,.55)}
.cta{display:inline-block;align-self:flex-start;margin-top:40px;padding:16px 34px;background:var(--gold);color:var(--ink);font-family:var(--f-acento);font-weight:700;font-size:48px}
.fuente{margin-top:34px;font-size:24px;color:var(--gris-claro);letter-spacing:1px;line-height:1.4}
.sub{position:absolute;left:60px;right:60px;top:1330px;height:190px;display:flex;align-items:center;justify-content:center;text-align:center}
.sub span{font-family:var(--f-acento);font-weight:700;font-size:${tema.reel.subtitulos}px;line-height:1.2;color:var(--cream);background:rgba(10,10,15,.72);padding:12px 26px;border-radius:14px;display:none}
.prog{position:absolute;left:0;bottom:0;height:8px;background:var(--gold)}
.handle{position:absolute;left:76px;top:1560px;font-size:24px;letter-spacing:2px;color:rgba(201,168,76,.6)}`;

const SCRIPT = (cfg) => `(function(){
const CFG=${JSON.stringify(cfg)};
const els=[...document.querySelectorAll('.a')], cnt=[...document.querySelectorAll('.cnt')], tach=[...document.querySelectorAll('.tach')];
const sub=document.querySelector('.sub span'), prog=document.querySelector('.prog');
const cl=x=>Math.max(0,Math.min(1,x)), ease=x=>1-Math.pow(1-x,3);
window.setT=function(t){
  const k=[];
  for(const e of els){const p=cl((t-Number(e.dataset.d))/0.55),q=ease(p);k.push(Math.floor(p*20));
    e.style.opacity=q; const kind=e.dataset.k; e.style.transform=kind==='pop'?'scale('+(0.85+0.15*q)+')':kind==='fade'?'none':'translateY('+((1-q)*46)+'px)';}
  for(const c of cnt){const d=Number(c.closest('.a').dataset.d)||0;const p=cl((t-d-0.1)/1.4),v=Number(c.dataset.v)*ease(p),dec=Number(c.dataset.dec);k.push(Math.floor(p*30));
    c.textContent=v.toLocaleString('es-ES',{minimumFractionDigits:dec,maximumFractionDigits:dec,useGrouping:'always'});}
  for(const x of tach){const p=cl((t-Number(x.dataset.d))/0.5);k.push(Math.floor(p*20));x.style.width=(ease(p)*100)+'%';}
  let i=-1;CFG.cues.forEach((c,j)=>{if(t>=c.t0&&t<c.t1)i=j;});
  if(i>=0&&CFG.sub){sub.textContent=CFG.cues[i].texto;sub.style.display='inline-block';}else if(sub){sub.style.display='none';}
  k.push('c'+i);
  const g=(CFG.offset+t)/CFG.total;prog.style.width=(cl(g)*100)+'%';k.push(Math.floor(g*540));
  return k.join(',');
};
window.setT(0);
})();`;

export function htmlEscena(e, pieza, { duracion, offset, total, cues, fondo }) {
  const et = PLANTILLAS_REEL[pieza.plantilla]?.etiqueta || "";
  const bg = fondo || (e.tipo === "mito" ? "ink" : "navy");
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><link href="${tema.fuentes.googleFonts}" rel="stylesheet"><style>${CSS()}</style></head>
<body><div class="wrap" style="background:var(--${bg})"><div class="grid"></div>
<div class="top"><span class="marca">${esc(tema.marca)}</span><span class="ia">${esc(tema.reel.etiquetaIA)}</span></div>
<div class="main">${cuerpo(e, pieza, et, duracion)}</div>
<div class="handle">${esc(tema.handle)}</div>
<div class="sub"><span></span></div><div class="prog"></div></div>
<script>${SCRIPT({ cues, offset, total, sub: true })}</script></body></html>`;
}

export function htmlPortadaReel(pieza) {
  const et = PLANTILLAS_REEL[pieza.plantilla]?.etiqueta || "";
  const titulo = pieza.escenas?.[0]?.pantalla || pieza.tema || "";
  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><link href="${tema.fuentes.googleFonts}" rel="stylesheet"><style>${CSS()}
.a{opacity:1!important;transform:none!important}</style></head>
<body><div class="wrap" style="background:var(--navy)"><div class="grid"></div>
<div class="top"><span class="marca">${esc(tema.marca)}</span><span class="ia">${esc(tema.reel.etiquetaIA)}</span></div>
<div class="main"><div class="tag" style="color:var(--gold);border-color:var(--gold)">${esc(et)}</div>
<div class="h" style="font-size:${ajustar(110, titulo, 40)}px">${esc(titulo).replace(/\n/g, "<br>")}</div></div>
<div class="handle">${esc(tema.handle)}</div></div></body></html>`;
}
