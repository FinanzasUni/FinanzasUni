// Render de slides a PNG 1080x1350 con Playwright (playwright-core, usa el Chrome o Edge del equipo).
import { chromium } from "playwright-core";
import { writeFileSync, existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { tema } from "./tema.js";
import { htmlSlide } from "./plantillas.js";

function buscarChromiumLocal() {
  const base = join(process.env.PLAYWRIGHT_BROWSERS_PATH || join(homedir(), "AppData", "Local", "ms-playwright"));
  if (!existsSync(base)) return null;
  const carpetas = readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
  for (const c of carpetas) {
    for (const sub of ["chrome-win64", "chrome-win"]) {
      const exe = join(base, c, sub, "chrome.exe");
      if (existsSync(exe)) return exe;
    }
  }
  return null;
}

export async function lanzarNavegador() {
  const intentos = [];
  if (process.env.BROWSER_PATH) intentos.push({ executablePath: process.env.BROWSER_PATH });
  intentos.push({ channel: "msedge" }, { channel: "chrome" }, {});
  const local = buscarChromiumLocal();
  if (local) intentos.push({ executablePath: local });
  let ultimo;
  for (const opts of intentos) {
    try {
      return await chromium.launch({ headless: true, ...opts });
    } catch (e) {
      ultimo = e;
    }
  }
  throw new Error(
    `No se pudo abrir un navegador para renderizar (${ultimo?.message?.split("\n")[0]}). ` +
      "Instala Edge/Chrome o define BROWSER_PATH en .env con la ruta de un chrome.exe."
  );
}

// slides: array de objetos de slide. Devuelve las rutas de los PNG creados (01.png, 02.png...).
// Imagen de fondo de una slide (slide.imagen = archivo de la carpeta de la pieza) como data URI.
function imagenDe(dir, slide) {
  if (!slide.imagen) return "";
  const f = join(dir, slide.imagen);
  if (!existsSync(f)) return "";
  const ext = slide.imagen.toLowerCase().endsWith(".png") ? "png" : "jpeg";
  return `data:image/${ext};base64,${readFileSync(f).toString("base64")}`;
}
// Serie y parte de la pieza (pieza.json: serie, parte) para la etiqueta de arriba.
function datosPieza(dir) {
  try {
    const p = JSON.parse(readFileSync(join(dir, "pieza.json"), "utf8"));
    return { serie: p.serie || "", parte: p.parte || "" };
  } catch {
    return {};
  }
}

export async function renderizar(dir, slides, { informe = false, simulado = false } = {}) {
  const extra = datosPieza(dir);
  const navegador = await lanzarNavegador();
  const archivos = [];
  try {
    const ctx = await navegador.newContext({ viewport: { width: tema.ancho, height: tema.alto }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (let i = 0; i < slides.length; i++) {
      await page.setContent(htmlSlide(slides[i], i, slides.length, { informe, simulado, ...extra, imagen: imagenDe(dir, slides[i]) }), { waitUntil: "load" });
      // Espera a las tipografías, pero sin colgarse si no hay internet.
      await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 6000))]));
      const archivo = join(dir, `${String(i + 1).padStart(2, "0")}.png`);
      await page.screenshot({ path: archivo, clip: { x: 0, y: 0, width: tema.ancho, height: tema.alto } });
      archivos.push(archivo);
    }
  } finally {
    await navegador.close();
  }
  return archivos;
}

export function guardarHtmlDeDepuracion(dir, slides, opts = {}) {
  slides.forEach((s, i) =>
    writeFileSync(join(dir, `slide-${String(i + 1).padStart(2, "0")}.html`), htmlSlide(s, i, slides.length, opts))
  );
}
