// Hosting de imágenes: la API de Instagram solo acepta URLs públicas, así que antes de publicar hay que subirlas a algún sitio.
// Adaptadores (variable HOSTING en .env):
//   ninguno  → no sube nada; el publicador solo puede hacer pruebas en seco.
//   carpeta  → copia los PNG a HOSTING_DIR (p. ej. la carpeta public/ de El Plano) y los sirve HOSTING_URL_BASE.
//              Opcional: HOSTING_DEPLOY_CMD (+ HOSTING_DEPLOY_CWD) para desplegar tras copiar.
//   supabase → Supabase Storage por fetch (sin SDK): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_BUCKET (af-media). Crea el bucket público
//              si falta y, tras publicar, borra los objetos (borrarArchivos).
//   s3       → bucket compatible con S3 (Cloudflare R2, AWS S3...). Requiere `npm i @aws-sdk/client-s3`.
import { copyFileSync, mkdirSync, readFileSync } from "fs";
import { join } from "path";
import { execSync } from "child_process";
import { HOSTING } from "../config.js";

const env = process.env;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function comprobarUrls(urls) {
  for (const u of urls) {
    let ok = false;
    for (let i = 0; i < 8 && !ok; i++) {
      try {
        const r = await fetch(u, { method: "HEAD" });
        const ct = r.headers.get("content-type") || "";
        ok = r.ok && (ct.startsWith("image/") || ct.startsWith("video/"));
      } catch {}
      if (!ok) await esperar(5000);
    }
    if (!ok) throw new Error(`La URL pública aún no responde como imagen: ${u}`);
  }
}

// ── Supabase Storage ───────────────────────────────────────────────────────
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".mp4": "video/mp4" };
const mime = (n) => MIME[n.slice(n.lastIndexOf(".")).toLowerCase()] || "application/octet-stream";

function supa() {
  const base = (env.SUPABASE_URL || "").replace(/\/$/, "");
  const key = env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!base || !key) throw new Error("Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY en .env");
  const bucket = env.SUPABASE_BUCKET || "af-media";
  const cab = { Authorization: `Bearer ${key}`, apikey: key };
  const enc = (id, n) => `${encodeURIComponent(id)}/${encodeURIComponent(n)}`;
  return { base, bucket, cab, enc, publica: (id, n) => `${base}/storage/v1/object/public/${bucket}/${enc(id, n)}` };
}

async function asegurarBucket({ base, bucket, cab }) {
  const r = await fetch(`${base}/storage/v1/bucket/${bucket}`, { headers: cab });
  if (r.ok) return;
  const c = await fetch(`${base}/storage/v1/bucket`, { method: "POST", headers: { ...cab, "Content-Type": "application/json" }, body: JSON.stringify({ id: bucket, name: bucket, public: true }) });
  if (!c.ok && c.status !== 409) throw new Error(`Supabase: no se pudo crear el bucket ${bucket} (HTTP ${c.status})`);
}

const adaptadores = {
  async supabase(id, archivos, nombres) {
    const s = supa();
    await asegurarBucket(s);
    for (let i = 0; i < archivos.length; i++) {
      const r = await fetch(`${s.base}/storage/v1/object/${s.bucket}/${s.enc(id, nombres[i])}`, {
        method: "POST",
        headers: { ...s.cab, "Content-Type": mime(nombres[i]), "x-upsert": "true" },
        body: readFileSync(archivos[i]),
      });
      if (!r.ok) throw new Error(`Supabase: fallo al subir ${nombres[i]} (HTTP ${r.status})`);
    }
    return nombres.map((n) => s.publica(id, n));
  },

  async carpeta(id, archivos, nombres) {
    if (!env.HOSTING_DIR || !env.HOSTING_URL_BASE) throw new Error("Faltan HOSTING_DIR y HOSTING_URL_BASE en .env");
    const destino = join(env.HOSTING_DIR, id);
    mkdirSync(destino, { recursive: true });
    archivos.forEach((f, i) => copyFileSync(f, join(destino, nombres[i])));
    if (env.HOSTING_DEPLOY_CMD) execSync(env.HOSTING_DEPLOY_CMD, { cwd: env.HOSTING_DEPLOY_CWD || env.HOSTING_DIR, stdio: "inherit" });
    return nombres.map((n) => `${env.HOSTING_URL_BASE.replace(/\/$/, "")}/${id}/${n}`);
  },

  async s3(id, archivos, nombres) {
    let sdk;
    try {
      sdk = await import("@aws-sdk/client-s3");
    } catch {
      throw new Error("Para HOSTING=s3 instala el SDK: npm i @aws-sdk/client-s3");
    }
    for (const k of ["S3_BUCKET", "S3_PUBLIC_BASE"]) if (!env[k]) throw new Error(`Falta ${k} en .env`);
    const s3 = new sdk.S3Client({ region: env.S3_REGION || "auto", endpoint: env.S3_ENDPOINT || undefined });
    for (let i = 0; i < archivos.length; i++) {
      await s3.send(new sdk.PutObjectCommand({ Bucket: env.S3_BUCKET, Key: `${id}/${nombres[i]}`, Body: readFileSync(archivos[i]), ContentType: nombres[i].endsWith(".mp4") ? "video/mp4" : "image/png" }));
    }
    return nombres.map((n) => `${env.S3_PUBLIC_BASE.replace(/\/$/, "")}/${id}/${n}`);
  },
};

// Borra del hosting los archivos de una pieza ya publicada (Instagram guarda su copia). Solo supabase; nunca lanza: devuelve {ok, detalle}.
export async function borrarArchivos(id, archivos) {
  if (HOSTING !== "supabase") return { ok: true, detalle: "sin borrado en este hosting" };
  try {
    const s = supa();
    const nombres = archivos.map((f) => f.split(/[\\/]/).pop());
    const r = await fetch(`${s.base}/storage/v1/object/${s.bucket}`, {
      method: "DELETE",
      headers: { ...s.cab, "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: nombres.map((n) => `${id}/${n}`) }),
    });
    if (!r.ok) return { ok: false, detalle: `HTTP ${r.status}` };
    return { ok: true, detalle: `${nombres.length} objetos borrados` };
  } catch (e) {
    return { ok: false, detalle: e.message };
  }
}

// Devuelve las URLs públicas. Con seco=true no sube nada y devuelve direcciones de ejemplo.
export async function subirArchivos(id, archivos, { seco = false } = {}) {
  const nombres = archivos.map((f) => f.split(/[\\/]/).pop());
  if (seco || HOSTING === "ninguno") {
    if (!seco) throw new Error("HOSTING=ninguno: configura un hosting de imágenes en .env (ver el runbook)");
    const base = HOSTING === "carpeta" && env.HOSTING_URL_BASE ? env.HOSTING_URL_BASE.replace(/\/$/, "") : HOSTING === "supabase" && env.SUPABASE_URL ? `${env.SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${env.SUPABASE_BUCKET || "af-media"}` : "https://hosting.ejemplo.invalid";
    return nombres.map((n) => `${base}/${id}/${n}`);
  }
  const fn = adaptadores[HOSTING];
  if (!fn) throw new Error(`HOSTING desconocido: ${HOSTING} (usa ninguno, carpeta, supabase o s3)`);
  const urls = await fn(id, archivos, nombres);
  await comprobarUrls(urls);
  return urls;
}

export { subirArchivos as subirImagenes };
