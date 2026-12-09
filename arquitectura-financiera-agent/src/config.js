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

// aprobacion (por defecto): solo publica lo aprobado. auto: publica lo verificado si nadie lo rechaza en AUTO_HORAS.
export const PUBLICACION = (process.env.PUBLICACION || "aprobacion").toLowerCase();
export const AUTO_HORAS = Number(process.env.AUTO_HORAS || 8);

export const IG_TOKEN = process.env.IG_ACCESS_TOKEN || "";
export const IG_USER_ID = process.env.IG_USER_ID || "";
export const IG_VERSION = process.env.IG_API_VERSION || "v21.0";

export const CONTACTO_EMAIL = process.env.CONTACTO_EMAIL || "";
export const HOSTING = (process.env.HOSTING || "ninguno").toLowerCase();

// Opcional: precio por millón de tokens para estimar el coste en meta.json. Sin ellos solo se guardan tokens.
export const PRECIO_IN = Number(process.env.PRECIO_IN_MTOK || 0);
export const PRECIO_OUT = Number(process.env.PRECIO_OUT_MTOK || 0);

// Búsqueda web de Anthropic para las piezas "informe" (cifras con fuente y fecha). 0 = desactivada.
export const INFORME_WEB = process.env.INFORME_WEB !== "0";
