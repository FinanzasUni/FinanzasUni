// Noticias: lee los RSS de contenido/fuentes-noticias.json (sin API de pago) y devuelve candidatas recientes.
import { readFileSync, existsSync } from "fs";
import { FUENTES_NOTICIAS } from "./config.js";

const limpiar = (s) =>
  String(s ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();

const etiqueta = (bloque, tag) => {
  const m = bloque.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? limpiar(m[1]) : "";
};

export function parsearRSS(xml, fuente) {
  const items = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi)) {
    const b = m[0];
    const link = etiqueta(b, "link") || (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || etiqueta(b, "guid");
    const fecha = etiqueta(b, "pubDate") || etiqueta(b, "dc:date") || etiqueta(b, "published") || etiqueta(b, "updated");
    const d = fecha ? new Date(fecha) : null;
    items.push({
      fuente: fuente.nombre,
      tipo_fuente: fuente.tipo,
      titulo: etiqueta(b, "title"),
      resumen: (etiqueta(b, "description") || etiqueta(b, "summary")).slice(0, 400),
      url: /^https?:\/\//.test(link) ? link : "",
      fecha: d && !isNaN(d) ? d.toISOString() : null,
    });
  }
  return items.filter((i) => i.titulo && i.url);
}

async function descargar(url) {
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (lector RSS local)" }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  // Respeta la codificación declarada (el BOE usa ISO-8859-1).
  const cab = buf.subarray(0, 200).toString("latin1");
  const cs = ((r.headers.get("content-type") || "").match(/charset=([\w-]+)/i) || cab.match(/encoding="([\w-]+)"/i) || [])[1] || "utf-8";
  try {
    return new TextDecoder(cs).decode(buf);
  } catch {
    return buf.toString("utf8");
  }
}

export function leerFuentes() {
  if (!existsSync(FUENTES_NOTICIAS)) return { horas_maximas: 48, fuentes: [] };
  return JSON.parse(readFileSync(FUENTES_NOTICIAS, "utf8"));
}

// Devuelve { items, errores }. Descarta lo ya usado (urlsUsadas) y lo más viejo de horas_maximas.
export async function candidatas({ urlsUsadas = [], max = 40, horas } = {}) {
  const cfg = leerFuentes();
  const limite = Date.now() - (horas || cfg.horas_maximas || 48) * 36e5;
  const errores = [];
  const todas = await Promise.all(
    cfg.fuentes
      .filter((f) => f.activa && f.url)
      .map(async (f) => {
        try {
          return parsearRSS(await descargar(f.url), f).slice(0, 25);
        } catch (e) {
          errores.push(`${f.nombre}: ${e.message}`);
          return [];
        }
      })
  );
  const vistos = new Set(urlsUsadas);
  const items = todas
    .flat()
    .filter((i) => !vistos.has(i.url) && (!i.fecha || new Date(i.fecha).getTime() >= limite))
    .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  // Reparto entre fuentes para que el BOE (cientos de entradas) no tape al resto.
  const porFuente = {};
  const mezcla = [];
  for (const i of items) {
    porFuente[i.fuente] = (porFuente[i.fuente] || 0) + 1;
    if (porFuente[i.fuente] <= 8) mezcla.push(i);
  }
  return { items: mezcla.slice(0, max), errores };
}
