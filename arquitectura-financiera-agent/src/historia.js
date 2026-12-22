// Historia de aviso (1080x1920) que acompaña a cada publicación: la portada del post sobre el fondo de la marca.
// La API de Instagram no permite stickers (ni el de enlace), así que la historia invita a ir al perfil.
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { tema, variablesCSS } from "./tema.js";
import { esc } from "./plantillas.js";
import { lanzarNavegador } from "./render.js";

const ANCHO = 1080;
const ALTO = 1920;

// Imagen de portada de la pieza: 01.png en carruseles, portada.png en reels.
export function portadaDe(dir, meta) {
  const candidatas = meta.tipo === "reel" ? ["portada.png", "portada.jpg", "01.png"] : ["01.png", "portada.png", "portada.jpg"];
  return candidatas.map((f) => join(dir, f)).find(existsSync) || null;
}

function html(imagenB64, esReel, mime = "image/png") {
  const c = tema.colores;
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<link href="${tema.fuentes.googleFonts}" rel="stylesheet">
<style>${variablesCSS()}
*{margin:0;padding:0;box-sizing:border-box}
body{width:${ANCHO}px;height:${ALTO}px;background:radial-gradient(circle at 50% 30%, #26304a 0%, ${c.navy} 55%, ${c.ink} 100%);
display:flex;flex-direction:column;align-items:center;justify-content:center;gap:56px;font-family:var(--f-acento);overflow:hidden}
.tag{font-family:var(--f-acento);font-weight:800;letter-spacing:.32em;font-size:40px;color:${c.ink};background:${c.gold};padding:18px 40px;border-radius:999px}
.marco{width:820px;height:1025px;border-radius:28px;overflow:hidden;border:4px solid ${c.gold};box-shadow:0 40px 90px rgba(0,0,0,.55)}
.marco img{width:100%;height:100%;object-fit:cover;display:block}
.cta{font-family:var(--f-titulo);font-weight:900;font-size:68px;color:${c.cream};text-align:center;line-height:1.1}
.handle{font-family:var(--f-cuerpo);font-size:32px;color:${c.grisClaro};letter-spacing:.04em}
</style></head><body>
<div class="tag">${esReel ? "NUEVO REEL" : "NUEVO POST"}</div>
<div class="marco"><img src="data:${mime};base64,${imagenB64}"></div>
<div class="cta">Míralo en el perfil 👆</div>
<div class="handle">${esc(tema.handle)}</div>
</body></html>`;
}

// Crea historia.png en la carpeta de la pieza y devuelve su ruta (o null si no hay portada).
export async function renderHistoria(dir, meta) {
  const portada = portadaDe(dir, meta);
  if (!portada) return null;
  const destino = join(dir, "historia.png");
  const navegador = await lanzarNavegador();
  try {
    const page = await (await navegador.newContext({ viewport: { width: ANCHO, height: ALTO }, deviceScaleFactor: 1 })).newPage();
    await page.setContent(html(readFileSync(portada).toString("base64"), meta.tipo === "reel", portada.endsWith(".jpg") ? "image/jpeg" : "image/png"), { waitUntil: "load" });
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 6000))]));
    await page.screenshot({ path: destino, clip: { x: 0, y: 0, width: ANCHO, height: ALTO } });
  } finally {
    await navegador.close();
  }
  return destino;
}
