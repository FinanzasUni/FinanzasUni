// Renovación del token de larga duración de Instagram. Nunca imprime ni registra el token.
// Regla: se renueva si tiene más de 24 h (requisito de Meta) y han pasado más de 7 días desde la última renovación.
// Avisa si quedan menos de 10 días para que caduque o si la renovación falla.
import { createHash } from "crypto";
import { readFileSync, writeFileSync, renameSync } from "fs";
import { join } from "path";
import { AGENTE, esTokenFacebook, IG_VERSION } from "./config.js";
import { registro } from "./cola.js";
import { avisar } from "./avisos.js";
import { guardarEstado, leerEstado, primeraVezHoy } from "./estado.js";

const DIA = 864e5;
const ENV = () => process.env.ENV_FILE || join(AGENTE, ".env");
const huella = (t) => createHash("sha256").update(t).digest("hex").slice(0, 12);

// Reescribe SOLO el valor de la línea IG_ACCESS_TOKEN= (conserva comentarios, saltos de línea y el resto del archivo).
export function reescribirTokenEnv(nuevo, archivo = ENV()) {
  const txt = readFileSync(archivo, "utf8");
  if (!/^IG_ACCESS_TOKEN=/m.test(txt)) throw new Error("No hay línea IG_ACCESS_TOKEN= en el .env");
  const salida = txt.replace(/^(IG_ACCESS_TOKEN=)[^\s#]*/m, (_, pre) => pre + nuevo);
  const tmp = `${archivo}.tmp`;
  writeFileSync(tmp, salida);
  renameSync(tmp, archivo);
}

const sinToken = (msg, t) => (t ? String(msg).split(t).join("***") : String(msg));

// Devuelve {accion, ...} y nunca lanza. Con seco no toca nada: solo dice qué haría.
export async function renovarTokenSiToca({ seco = false } = {}) {
  const token = process.env.IG_ACCESS_TOKEN || "";
  if (!token) return { accion: "omitido", motivo: "sin IG_ACCESS_TOKEN" };
  if (esTokenFacebook()) return await revisarTokenFacebook(token, { seco });
  const ahora = Date.now();
  let e = leerEstado();
  const h = huella(token);
  if (e.token_huella !== h) {
    // Token nuevo (o primera vez): se asume emitido ahora y válido 60 días (conservador).
    const parche = { token_huella: h, token_desde: new Date(ahora).toISOString(), token_ultima_renovacion: null, token_expira: new Date(ahora + 60 * DIA).toISOString() };
    if (!seco) e = guardarEstado(parche);
    else e = { ...e, ...parche };
  }
  const base = e.token_ultima_renovacion || e.token_desde;
  const edadH = (ahora - new Date(base).getTime()) / 36e5;
  const desdeRenovDias = e.token_ultima_renovacion ? (ahora - new Date(e.token_ultima_renovacion).getTime()) / DIA : Infinity;
  const toca = edadH > 24 && desdeRenovDias > 7;
  let resultado;
  if (!toca) {
    resultado = { accion: "no_toca", motivo: edadH <= 24 ? "el token tiene menos de 24 h" : `renovado hace ${desdeRenovDias.toFixed(1)} días` };
  } else if (seco) {
    return { accion: "renovaria", motivo: "seco: no se llama a Instagram" };
  } else {
    try {
      const url = new URL("https://graph.instagram.com/refresh_access_token");
      url.searchParams.set("grant_type", "ig_refresh_token");
      url.searchParams.set("access_token", token);
      const r = await fetch(url);
      const d = await r.json();
      if (d.error || !d.access_token) throw new Error(d.error?.message || `respuesta sin token (HTTP ${r.status})`);
      if (d.access_token !== token) {
        reescribirTokenEnv(d.access_token);
        process.env.IG_ACCESS_TOKEN = d.access_token;
      }
      const dias = (d.expires_in || 60 * 86400) / 86400;
      e = guardarEstado({ token_huella: huella(d.access_token), token_ultima_renovacion: new Date().toISOString(), token_expira: new Date(Date.now() + dias * DIA).toISOString() });
      registro(`token: renovado (caduca en ${Math.round(dias)} días)`);
      resultado = { accion: "renovado", dias: Math.round(dias) };
    } catch (err) {
      const msg = sinToken(err.message, token);
      registro(`token: renovación FALLIDA: ${msg}`);
      if (primeraVezHoy("token-fallo")) await avisar(null, "Token de Instagram: renovación fallida", `${msg}. Si caduca, genera uno nuevo y pégalo en IG_ACCESS_TOKEN del .env.`);
      resultado = { accion: "fallo", error: msg };
    }
  }
  const quedan = (new Date(e.token_expira).getTime() - Date.now()) / DIA;
  if (quedan < 10) {
    registro(`token: quedan ${Math.max(0, quedan).toFixed(1)} días para que caduque`);
    if (primeraVezHoy("token-caduca")) await avisar(null, "El token de Instagram caduca pronto", `Quedan ${Math.max(0, Math.floor(quedan))} días. Genera uno nuevo y pégalo en IG_ACCESS_TOKEN del .env.`);
    resultado.aviso_caducidad = true;
  }
  return { ...resultado, quedan_dias: Math.round(quedan) };
}

// Token de página (EAA…): no hay endpoint de renovación. Si se generó a partir de un token de usuario de larga
// duración, no caduca (expires_at = 0); lo que sí caduca es el acceso a datos (data_access_expires_at, ~90 días,
// se amplía al usar la app). Se consulta debug_token una vez al día y se avisa con 14 días de margen.
async function revisarTokenFacebook(token, { seco }) {
  if (seco) return { accion: "no_toca", motivo: "token de página de Facebook (seco: sin consulta)" };
  if (!primeraVezHoy("token-fb-revision")) return { accion: "no_toca", motivo: "token de página de Facebook, ya revisado hoy" };
  try {
    const url = new URL(`https://graph.facebook.com/${IG_VERSION}/debug_token`);
    url.searchParams.set("input_token", token);
    url.searchParams.set("access_token", token);
    const d = (await (await fetch(url)).json()).data || {};
    if (!d.is_valid) throw new Error("Meta dice que el token no es válido");
    const fechas = [d.expires_at, d.data_access_expires_at].filter((x) => x && x > 0).map((x) => x * 1000);
    const limite = fechas.length ? Math.min(...fechas) : null;
    guardarEstado({ token_tipo: d.type || "PAGE", token_expira: limite ? new Date(limite).toISOString() : null, token_permisos: d.scopes || [] });
    const quedan = limite ? (limite - Date.now()) / DIA : Infinity;
    registro(`token: de página de Facebook, ${limite ? `acceso a datos hasta ${new Date(limite).toISOString().slice(0, 10)}` : "sin caducidad"}`);
    if (quedan < 14) await avisar(null, "El token de Meta caduca pronto", `Quedan ${Math.max(0, Math.floor(quedan))} días. Entra en la app AF Publicador y vuelve a generar el token de la página.`);
    return { accion: "revisado", quedan_dias: limite ? Math.round(quedan) : null };
  } catch (err) {
    const msg = sinToken(err.message, token);
    registro(`token: revisión FALLIDA: ${msg}`);
    await avisar(null, "Token de Meta: revisión fallida", `${msg}. Si no publica, genera un token nuevo en la app AF Publicador.`);
    return { accion: "fallo", error: msg };
  }
}
