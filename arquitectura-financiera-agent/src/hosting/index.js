// Hosting de imágenes: la API de Instagram solo acepta URLs públicas, así que antes de publicar hay que subirlas a algún sitio.
// Adaptadores (variable HOSTING en .env):
//   ninguno  → no sube nada; el publicador solo puede hacer pruebas en seco.
//   carpeta  → copia los PNG a HOSTING_DIR (p. ej. la carpeta public/ de El Plano) y los sirve HOSTING_URL_BASE.
//              Opcional: HOSTING_DEPLOY_CMD (+ HOSTING_DEPLOY_CWD) para desplegar tras copiar.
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

const adaptadores = {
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

// Devuelve las URLs públicas. Con seco=true no sube nada y devuelve direcciones de ejemplo.
export async function subirArchivos(id, archivos, { seco = false } = {}) {
  const nombres = archivos.map((f) => f.split(/[\\/]/).pop());
  if (seco || HOSTING === "ninguno") {
    if (!seco) throw new Error("HOSTING=ninguno: configura un hosting de imágenes en .env (ver el runbook)");
    const base = HOSTING === "carpeta" && env.HOSTING_URL_BASE ? env.HOSTING_URL_BASE.replace(/\/$/, "") : "https://hosting.ejemplo.invalid";
    return nombres.map((n) => `${base}/${id}/${n}`);
  }
  const fn = adaptadores[HOSTING];
  if (!fn) throw new Error(`HOSTING desconocido: ${HOSTING} (usa ninguno, carpeta o s3)`);
  const urls = await fn(id, archivos, nombres);
  await comprobarUrls(urls);
  return urls;
}

export { subirArchivos as subirImagenes };
