// Núcleo de Claude compartido por el servidor y la línea de comandos (generar, verificar).
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import "dotenv/config";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const REPO = join(__dirname, "..", "..");

export const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-6";
export const EFFORT = process.env.CLAUDE_EFFORT || "medium";
// La fallback por defecto del servidor solo existe en estos modelos.
const FALLBACK = /^claude-(opus-5|sonnet-5-[56]|fable-5)/.test(MODEL);

let client;
export function cliente() {
  client ??= new Anthropic();
  return client;
}

// ─── CONTEXTO DE MARCA ────────────────────────────────────────────────────
export function leerRepo(rel) {
  const p = join(REPO, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

const INSTRUCCIONES = `Eres el asistente de contenido de Arquitectura Financiera, la marca personal de Diego. Escribes en español de España y con la voz de Diego.

El perfil de marca de abajo es la fuente única de verdad: identidad, audiencia, voz, palabras prohibidas y límites legales. Fíjate sobre todo en "We sound ___, never ___", "Words we ban", "Guardrails" y en los posts de referencia. Si una petición choca con esos límites (decir qué comprar, prometer rentabilidad, recomendar productos cripto), no la cumplas y explica en una frase por qué.

Formatos por defecto, salvo que te pidan otra cosa:
- Carrusel: 5 slides. Portada con gancho, problema o mito, explicación con pasos, ejemplo con euros reales, cierre con "guárdalo" y una pregunta.
- Reel: 30-40 segundos hablando a cámara, por tramos de tiempo, con el texto en pantalla de cada tramo.
- Caption: gancho en la primera línea, frases cortas, una idea por línea, pregunta al final y como mucho 5 hashtags.

No inventes datos personales de Diego más allá de los del perfil (sus números van siempre en porcentajes, nunca en euros). Si hace falta un dato que no tienes, deja un hueco entre corchetes, por ejemplo [tu cantidad].`;

export function sistema() {
  const perfil = leerRepo("brand-profile.md");
  return [
    {
      type: "text",
      text: `${INSTRUCCIONES}\n\n<perfil_de_marca>\n${perfil}\n</perfil_de_marca>`,
      cache_control: { type: "ephemeral" },
    },
  ];
}

export function parametros(content, maxTokens, effort, extra = {}) {
  return {
    model: MODEL,
    max_tokens: maxTokens,
    system: sistema(),
    output_config: { effort },
    ...(FALLBACK && { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" }),
    ...extra,
    messages: [{ role: "user", content }],
  };
}

export function describirError(e) {
  if (e instanceof Anthropic.AuthenticationError) {
    return "La clave de Anthropic no es válida. Revisa ANTHROPIC_API_KEY en el archivo .env.";
  }
  if (e instanceof Anthropic.RateLimitError) {
    return "Demasiadas peticiones seguidas. Espera un minuto y vuelve a intentarlo.";
  }
  if (e instanceof Anthropic.APIError && e.status) {
    return `Error de la API de Anthropic (${e.status}): ${e.message}`;
  }
  return `No se pudo conectar con Claude: ${e.message}. ¿Está la clave ANTHROPIC_API_KEY en el archivo .env?`;
}

// Llamada sin streaming que devuelve el texto y el consumo de tokens. Admite herramientas del servidor
// (p. ej. búsqueda web) y continúa si la API pausa el turno.
export async function llamar(content, { maxTokens = 4000, effort = EFFORT, extra = {} } = {}) {
  let mensajes = [{ role: "user", content }];
  const uso = { in: 0, out: 0, cache_lectura: 0, cache_escritura: 0 };
  for (let i = 0; i < 4; i++) {
    const p = parametros(content, maxTokens, effort, extra);
    p.messages = mensajes;
    const final = await cliente().beta.messages.create(p);
    uso.in += final.usage?.input_tokens ?? 0;
    uso.out += final.usage?.output_tokens ?? 0;
    uso.cache_lectura += final.usage?.cache_read_input_tokens ?? 0;
    uso.cache_escritura += final.usage?.cache_creation_input_tokens ?? 0;
    if (final.stop_reason === "refusal") throw new Error("Claude ha rechazado esta petición.");
    if (final.stop_reason === "pause_turn") {
      mensajes = [...mensajes, { role: "assistant", content: final.content }];
      continue;
    }
    const texto = final.content.filter((x) => x.type === "text").map((x) => x.text).join("\n");
    return { texto, uso, truncado: final.stop_reason === "max_tokens" };
  }
  throw new Error("Claude no terminó tras varias pausas.");
}

export async function pedirTexto(content, opts = {}) {
  return (await llamar(content, opts)).texto;
}
