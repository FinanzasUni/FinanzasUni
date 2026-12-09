// Rutas y variables de entorno del flujo automático de contenido.
import { fileURLToPath } from "url";
import { dirname, join, resolve } from "path";
import "dotenv/config";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const AGENTE = join(__dirname, "..");
export const REPO = join(AGENTE, "..");

export const COLA_DIR = resolve(process.env.COLA_DIR || join(AGENTE, "cola"));
export const CALENDARIO = resolve(process.env.CALENDARIO || join(AGENTE, "contenido", "calendario.json"));
export const CONTENIDO_WIKI = join(REPO, "wiki", "contenido");

// aprobacion (por defecto): solo publica lo aprobado. veto: publica lo verificado si nadie lo rechaza en VENTANA_VETO_HORAS (auto = alias).
export const PUBLICACION = (process.env.PUBLICACION || "aprobacion").toLowerCase().replace(/^auto$/, "veto");

export const IG_TOKEN = process.env.IG_ACCESS_TOKEN || "";
export const IG_USER_ID = process.env.IG_USER_ID || "";
export const IG_VERSION = process.env.IG_API_VERSION || "v23.0";
// Token de página de Facebook (empieza por EAA, "API de Instagram con inicio de sesión de Facebook") → graph.facebook.com;
// token de Instagram (IG…, "con inicio de sesión de Instagram") → graph.instagram.com. Las rutas /{IG_USER_ID}/… son iguales.
export const esTokenFacebook = () => (process.env.IG_ACCESS_TOKEN || "").startsWith("EAA");
export const igBase = () => `https://graph.${esTokenFacebook() ? "facebook" : "instagram"}.com/${IG_VERSION}`;

export const CONTACTO_EMAIL = process.env.CONTACTO_EMAIL || "";
export const HOSTING = (process.env.HOSTING || "ninguno").toLowerCase();

// Opcional: precio por millón de tokens para estimar el coste en meta.json. Sin ellos solo se guardan tokens.
export const PRECIO_IN = Number(process.env.PRECIO_IN_MTOK || 0);
export const PRECIO_OUT = Number(process.env.PRECIO_OUT_MTOK || 0);

// Búsqueda web de Anthropic para las piezas "informe" (cifras con fuente y fecha). 0 = desactivada.
export const INFORME_WEB = process.env.INFORME_WEB !== "0";

// ── Fase 2 ─────────────────────────────────────────────────────────────────
// veto: la pieza verificada sale a la hora prevista si Diego no la rechaza antes (ventana contada desde que se genera).
// "auto" se mantiene como alias de "veto".
export const VENTANA_VETO_HORAS = Number(process.env.VENTANA_VETO_HORAS || 12);
export const ROTACION = (process.env.ROTACION || "noticia,post,reel,post,informe,reel").split(",").map((s) => s.trim()).filter(Boolean);
export const FUENTES_NOTICIAS = resolve(process.env.FUENTES_NOTICIAS || join(AGENTE, "contenido", "fuentes-noticias.json"));
export const MUSICA_DIR = join(AGENTE, "musica");
export const PYTHON_VOZ = process.env.PYTHON_VOZ || join(process.env.USERPROFILE || "", ".claude", "video-env", "Scripts", "python.exe");
export const VOZ = process.env.VOZ || "es-ES-AlvaroNeural";
export const BASE_URL_UI = `http://localhost:${process.env.PORT || 8513}`;

// ── Reels sin voz (plantilla Remotion de reels/) ─────────────────────────────
// REELS_ACTIVOS=1 en .env activa en el ciclo: una pieza al día alternando reel / post, reels de «finanzas de cada día» (explicadores),
// como mucho 1 noticia por semana y hueco para el reel de Diego. Con 0 (o sin la variable) el ciclo es exactamente el de antes.
export const reelsActivos = () => process.env.REELS_ACTIVOS === "1";
export const REELS_DIR = join(AGENTE, "reels");
export const EXPLICADORES = resolve(process.env.EXPLICADORES || join(AGENTE, "contenido", "explicadores.json"));
