// Clips de archivo para el reel semanal v2. Proveedor por defecto: PIXABAY (API de vídeos). Pexels queda como opción.
// Uso: node scripts/clips.mjs <plan-v2.json> [--proveedor=pixabay|pexels] [--salida=assets.json] [--cache=<carpeta>] [--sin-red]
// Con clave (PIXABAY_API_KEY o PEXELS_API_KEY en el entorno o en arquitectura-financiera-agent/.env):
//   busca por plano (clip.q = lista de consultas), elige 3-8 s y >= 1080 p (vertical u horizontal recortable), DESCARGA a la caché local
//   (nunca se enlaza el vídeo en remoto), y registra URL, autor, id, licencia y fecha en assets.json + creditos.txt.
// Sin clave: cada plano usa un fondo generado (gradiente, partículas, cuadrícula, velas sintéticas marcadas como decorativas).
// plano.clip.excluir = [ids] descarta clips ya vistos y rechazados a mano.
// Reglas: plano.politico = true -> consultas sin personas y clips con personas siempre a revisión manual (Pexels y Pixabay
// no admiten personas en contexto político); sin logos ni marcas reconocibles (Pixabay prohíbe el uso comercial con marcas
// reconocibles o que parezca un respaldo); nunca usar el contenido para entrenar o evaluar modelos de IA.
// Límites: Pixabay 100 peticiones/60 s y caché de las búsquedas 24 h; Pexels 200/hora. Las búsquedas se cachean en disco.
import { readFileSync, writeFileSync, existsSync, mkdirSync, createWriteStream, statSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";
import { createHash } from "crypto";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
// Lista negra global (2026-12-20): ../clips-vetados.json
const VETADOS = (() => { try { return new Set(JSON.parse(readFileSync(new URL("../clips-vetados.json", import.meta.url), "utf8")).ids); } catch { return new Set(); } })();

const AQUI = dirname(fileURLToPath(import.meta.url));
export const REELS = resolve(AQUI, "..");
const CACHE_H = 24; // horas de vigencia de una búsqueda en caché (condición de Pixabay)

export const PROVEEDORES = {
  pixabay: {
    nombre: "Pixabay", env: "PIXABAY_API_KEY", licencia: "Pixabay Content License", licencia_url: "https://pixabay.com/service/license-summary/",
    licencia_resumen: "uso comercial libre, sin atribución obligatoria; sin revender sin cambios, sin sugerir respaldo de personas o marcas, sin uso comercial con marcas reconocibles",
    pausa_ms: 700, // 100 peticiones por minuto
  },
  pexels: {
    nombre: "Pexels", env: "PEXELS_API_KEY", licencia: "Pexels License", licencia_url: "https://www.pexels.com/license/",
    licencia_resumen: "uso comercial libre, sin atribución obligatoria; sin sugerir apoyo, sin contexto político con personas, sin entrenar modelos de IA",
    pausa_ms: 400,
  },
};

// Señales de contenido (etiquetas de Pixabay y título de la URL): no hay detección visual, así que ante la duda va a revisión manual.
const RECHAZAR = /\b(logo|logos|brand|branding|trademark|selfie|portrait|face|faces|headshot|smiling|atm|broker|trading app|app interface)\b/;
const PERSONAS = /\b(man|men|woman|women|people|person|persons|crowd|girl|boy|businessman|businesswoman|team|family|child|children|kids|worker|workers|driver|couple|lady|guy|human|customer|shopper|student|doctor|police|protest|protesters|demonstration|rally|politician|speaker|audience|portrait|male|female|young|adult|beard|glasses)\b/;
const MANOS = /\b(hands|hand|fingers|typing)\b/; // manos: se acepta con revisión manual
const FUERA_DE_TEMA = /\b(christmas|xmas|food|meat|grill|grilled|cooking|recipe|kitchen|heart|like|likes|instagram|facebook|social|emoji|icon|flower|flowers|wedding|baby|pet|dog|cat)\b/;
const MARCAS = /\b(sign|signage|screen|screens|laptop|monitor|tv|store|shop|supermarket|billboard|advertisement|text|poster|neon|storefront|bank|apple|google|amazon|coca|nike|mcdonalds|visa|mastercard|paypal|bitcoin logo)\b/;
const POLITICA = /\b(politic|politics|election|vote|voting|government|parliament|assembly|congress|capitol|senate|president|palace|white house|protest|flag|campaign)\b/;
const SIN_PERSONAS = ["abstract", "skyline", "chart"]; // consultas de refuerzo en planos políticos (nada de personas)

export function leerClave(prov) {
  const v = PROVEEDORES[prov].env;
  if (process.env[v]) return process.env[v].trim();
  const env = join(REELS, "..", ".env");
  if (!existsSync(env)) return "";
  const l = readFileSync(env, "utf8").split(/\r?\n/).find((x) => new RegExp(`^\\s*${v}\\s*=`).test(x));
  return l ? l.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "") : "";
}

// ---- Normalización: ambos proveedores devuelven {id, url, autor, autor_url, dur, w, h, texto, archivos:[{url,w,h}]} ----
function normPixabay(h) {
  const a = Object.values(h.videos || {}).filter((x) => x.url && x.width && x.height);
  const w = Math.max(0, ...a.map((x) => x.width)), hh = Math.max(0, ...a.map((x) => x.height));
  return { id: h.id, url: h.pageURL, autor: h.user || "", autor_url: h.user_id ? `https://pixabay.com/users/${h.user}-${h.user_id}/` : "", dur: h.duration, w, h: hh, texto: `${h.tags || ""} ${slugDe(h.pageURL)}`.toLowerCase(), archivos: a.map((x) => ({ url: x.url, w: x.width, h: x.height })) };
}
function normPexels(v) {
  return { id: v.id, url: v.url, autor: v.user?.name || "", autor_url: v.user?.url || "", dur: v.duration, w: v.width, h: v.height, texto: slugDe(v.url).replace(/-/g, " "), archivos: (v.video_files || []).filter((f) => /mp4/i.test(f.file_type || "")).map((f) => ({ url: f.link, w: f.width, h: f.height })) };
}
const slugDe = (url = "") => (String(url).match(/(?:video|videos)\/([^/]+?)-?\d*\/?$/)?.[1] || "").replace(/-/g, " ").toLowerCase();

// Evalúa un candidato. null = descartado; si no, {archivo, revision, motivos, puntos, vertical}
export function evaluar(c, { politico = false } = {}) {
  if (!(c.dur >= 3 && c.dur <= 8)) return null;
  if (RECHAZAR.test(c.texto) || FUERA_DE_TEMA.test(c.texto) || PERSONAS.test(c.texto)) return null; // personas, logos y temas ajenos: descartado
  const vertical = c.h >= c.w;
  const ok = c.archivos.filter((f) => (vertical ? f.h >= f.w && f.w >= 1080 : f.w >= f.h && f.h >= 1080));
  if (!ok.length) return null;
  const sinAmpliar = ok.filter((f) => (vertical ? f.w >= 1080 && f.h >= 1920 : f.h >= 1920));
  const archivo = (sinAmpliar.length ? sinAmpliar : ok).sort((a, b) => a.w * a.h - b.w * b.h)[0]; // la más pequeña que cumple (mejor sin ampliar)
  const motivos = [];
  const gente = MANOS.test(c.texto);
  if (gente) motivos.push(politico ? "personas en plano de contexto político (no admitido): revisar o descartar" : "hay manos: comprobar que no se vea ninguna cara ni marca");
  if (MARCAS.test(c.texto)) motivos.push("posible logo, marca o pantalla legible: comprobar");
  if (POLITICA.test(c.texto)) motivos.push("etiquetas de contenido político: comprobar");
  if (!vertical) motivos.push(archivo.h >= 1920 ? "horizontal: se recorta a 9:16" : "horizontal: se recorta a 9:16 y se amplía");
  return { archivo, vertical, revision: motivos.some((m) => !m.startsWith("horizontal")), motivos, puntos: (vertical ? 2 : 0) + (archivo.h >= 1920 ? 1 : 0) + (gente ? -3 : 0) + (MARCAS.test(c.texto) ? -2 : 0) };
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function buscar(prov, q, key, cacheDir, sinRed, ctx) {
  const h = createHash("sha1").update(`${prov}|${q}`).digest("hex").slice(0, 12);
  const f = join(cacheDir, `busq-${h}.json`);
  if (existsSync(f) && (Date.now() - statSync(f).mtimeMs) / 3.6e6 < CACHE_H) return JSON.parse(readFileSync(f, "utf8"));
  if (sinRed) return [];
  const dt = Date.now() - ctx.ultima;
  if (dt < PROVEEDORES[prov].pausa_ms) await esperar(PROVEEDORES[prov].pausa_ms - dt);
  let r;
  if (prov === "pixabay") r = await fetch(`https://pixabay.com/api/videos/?key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&video_type=film&safesearch=true&per_page=20`);
  else r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&size=large&per_page=20`, { headers: { Authorization: key } });
  ctx.ultima = Date.now(); ctx.n++;
  if (!r.ok) throw new Error(`${prov} ${r.status} (${q})`);
  const j = await r.json();
  const lista = (prov === "pixabay" ? (j.hits || []).map(normPixabay) : (j.videos || []).map(normPexels));
  writeFileSync(f, JSON.stringify(lista));
  return lista;
}

async function descargar(url, destino) {
  if (existsSync(destino)) return;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`descarga ${r.status}`);
  await pipeline(Readable.fromWeb(r.body), createWriteStream(destino));
}

export function fondoGenerado(p, i, motivo) {
  const fondo = p.clip?.fondo || ["gradiente", "particulas", "cuadricula", "velas"][i % 4];
  return { tipo: "generado", fondo, decorativo: true, nota: fondo === "velas" ? "Gráfico de velas sintético, decorativo: no representa datos reales" : "Fondo generado, decorativo", motivo };
}

// plan -> assets { proveedor, con_clave, planos:{ id: asset } }
export async function resolverClips(plan, { proveedor = "pixabay", cacheDir, sinRed = false, log = console.log } = {}) {
  const P = PROVEEDORES[proveedor];
  if (!P) throw new Error(`proveedor desconocido: ${proveedor}`);
  cacheDir = cacheDir || join(REELS, "cache", "clips", proveedor);
  mkdirSync(cacheDir, { recursive: true });
  const key = leerClave(proveedor);
  const fecha = new Date().toISOString().slice(0, 10);
  const assets = { generado: new Date().toISOString(), proveedor: P.nombre, con_clave: !!key && !sinRed, licencia: P.licencia, licencia_url: P.licencia_url, licencia_resumen: P.licencia_resumen, planos: {} };
  const usados = new Set();
  const ctx = { n: 0, ultima: 0 };
  let i = 0;
  for (const p of plan.planos) {
    i++;
    if (!p.clip || p.clip.igual) continue;
    if (!assets.con_clave || !(p.clip.q || []).length) {
      assets.planos[p.id] = fondoGenerado(p, i, key ? "sin red" : `sin ${P.env}`);
      continue;
    }
    let elegido = null;
    try {
      const consultas = p.politico ? [...p.clip.q, ...SIN_PERSONAS] : p.clip.q;
      const cands = [];
      for (const q of consultas) {
        for (const c of await buscar(proveedor, q, key, cacheDir, sinRed, ctx)) {
          if (usados.has(c.id) || VETADOS.has(c.id) || (p.clip.excluir || []).includes(c.id) || cands.some((x) => x.c.id === c.id)) continue;
          const toks = q.toLowerCase().split(/[\s,]+/).filter((t) => t.length > 2 && t !== "no" && t !== "people");
          const rel = toks.filter((t) => c.texto.includes(t)).length;
          if (rel < toks.length) continue; // deben estar TODAS las palabras de la consulta en sus etiquetas
          const e = evaluar(c, { politico: !!p.politico });
          if (e) cands.push({ c, e, q, rel: rel / toks.length });
        }
        if (cands.filter((x) => !x.e.revision).length >= 3) break;
      }
      cands.sort((a, b) => Number(a.e.revision) - Number(b.e.revision) || b.rel - a.rel || b.e.puntos - a.e.puntos);
      elegido = cands[0];
      // Plano político: un clip dudoso (personas, edificio institucional, marca) no se usa; mejor fondo generado.
      if (elegido && p.politico && elegido.e.revision) { log(`  ${p.id}: clip ${elegido.c.id} descartado (plano político, requiere revisión: ${elegido.e.motivos.join('; ')})`); elegido = null; }
      if (elegido) {
        const { c, e, q } = elegido;
        const destino = join(cacheDir, `${c.id}.mp4`);
        await descargar(e.archivo.url, destino);
        usados.add(c.id);
        assets.planos[p.id] = {
          tipo: "clip", proveedor: P.nombre, id: c.id, url: c.url, autor: c.autor, autor_url: c.autor_url, licencia: P.licencia, fecha, consulta: q,
          archivo: destino, duracion: c.dur, ancho: e.archivo.w, alto: e.archivo.h, orientacion: e.vertical ? "vertical" : "horizontal",
          politico: !!p.politico, revision_manual: e.revision, motivos_revision: e.motivos, ia_entrenamiento: false,
        };
      }
    } catch (err) { log(`  ${p.id}: ${err.message}; fondo generado`); }
    if (!elegido) assets.planos[p.id] = fondoGenerado(p, i, "sin clip válido (3-8 s, >=1080 p, sin logos)");
  }
  assets.peticiones_api = ctx.n;
  return assets;
}

export function escribirAssets(assets, ruta) {
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, JSON.stringify(assets, null, 2), "utf8");
  const cl = Object.entries(assets.planos).filter(([, a]) => a.tipo === "clip");
  const autores = [...new Set(cl.map(([, a]) => a.autor).filter(Boolean))];
  const txt = cl.length
    ? `Vídeos: ${assets.proveedor} (${autores.join(", ")}).\n\nDetalle (${assets.licencia}, ${assets.licencia_url}):\n` + cl.map(([id, a]) => `- ${id}: ${a.autor} · ${a.url} · descargado ${a.fecha}${a.revision_manual ? "  [REVISAR A MANO: " + a.motivos_revision.join("; ") + "]" : ""}`).join("\n") + "\n"
    : "Sin clips de archivo en este render (fondos generados, no hay créditos que añadir).\n";
  writeFileSync(join(dirname(ruta), "creditos.txt"), txt, "utf8");
  return { clips: cl.length, revisar: cl.filter(([, a]) => a.revision_manual).map(([id]) => id), autores, proveedor: assets.proveedor };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
  const pos = args.filter((a) => !a.startsWith("--"));
  if (!pos[0]) { console.error("Uso: node scripts/clips.mjs <plan-v2.json> [--proveedor=pixabay|pexels] [--salida=assets.json] [--cache=carpeta] [--sin-red]"); process.exit(1); }
  const plan = JSON.parse(readFileSync(resolve(pos[0]), "utf8"));
  const salida = resolve(flags.salida || join(dirname(resolve(pos[0])), "assets.json"));
  const a = await resolverClips(plan, { proveedor: flags.proveedor || "pixabay", cacheDir: flags.cache ? resolve(flags.cache) : undefined, sinRed: !!flags["sin-red"] });
  const r = escribirAssets(a, salida);
  console.log(`assets: ${salida} · ${r.proveedor} · con clave: ${a.con_clave} · clips: ${r.clips} · peticiones API: ${a.peticiones_api} · a revisar: ${r.revisar.join(", ") || "ninguno"}`);
}
