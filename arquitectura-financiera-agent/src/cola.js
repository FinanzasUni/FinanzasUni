// Cola de piezas: cada una vive en cola/AAAA-MM-DD-slug/ (PNG, caption.txt, meta.json, pieza.json).
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, appendFileSync } from "fs";
import { join } from "path";
import { COLA_DIR, CALENDARIO } from "./config.js";

export const ESTADOS = ["borrador", "esperando-voz", "verificada", "aprobada", "publicada", "rechazada", "descartada"];
const ID_OK = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,80}$/;

export function idValido(id) {
  return ID_OK.test(String(id));
}
export function dirDe(id) {
  if (!idValido(id)) throw new Error("Identificador de pieza no válido");
  return join(COLA_DIR, id);
}

export function slugify(t) {
  return String(t)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "pieza";
}

export const hoy = () => new Date().toISOString().slice(0, 10);

// Días reservados a una pieza de campaña (calendario.json -> "dias_reservados": ["AAAA-MM-DD", ...]; sin la clave no cambia nada).
// Ese día el ciclo no genera ni publica nada automático; solo sale la pieza de la cola con salida_dia = ese día.
export const hoyLocal = () => new Date().toLocaleDateString("sv-SE");
export function diasReservados() {
  try {
    return JSON.parse(readFileSync(CALENDARIO, "utf8")).dias_reservados || [];
  } catch {
    return [];
  }
}

export function crearDir(slug) {
  mkdirSync(COLA_DIR, { recursive: true });
  let id = `${hoy()}-${slugify(slug)}`;
  let n = 2;
  while (existsSync(join(COLA_DIR, id))) id = `${hoy()}-${slugify(slug)}-${n++}`;
  mkdirSync(join(COLA_DIR, id), { recursive: true });
  return id;
}

export function leerMeta(id) {
  return JSON.parse(readFileSync(join(dirDe(id), "meta.json"), "utf8"));
}
export function guardarMeta(id, meta) {
  writeFileSync(join(dirDe(id), "meta.json"), JSON.stringify(meta, null, 2));
}
export function leerPieza(id) {
  return JSON.parse(readFileSync(join(dirDe(id), "pieza.json"), "utf8"));
}
export function leerCaption(id) {
  const f = join(dirDe(id), "caption.txt");
  return existsSync(f) ? readFileSync(f, "utf8") : "";
}
export function guardarCaption(id, texto) {
  writeFileSync(join(dirDe(id), "caption.txt"), texto);
}
export function imagenes(id) {
  return readdirSync(dirDe(id)).filter((f) => /^\d+\.png$/.test(f)).sort();
}

export function cambiarEstado(id, estado, nota = "") {
  if (!ESTADOS.includes(estado)) throw new Error(`Estado desconocido: ${estado}`);
  const meta = leerMeta(id);
  meta.estado = estado;
  meta.historial = [...(meta.historial || []), { estado, fecha: new Date().toISOString(), nota }];
  if (estado === "aprobada") meta.aprobada_en = new Date().toISOString();
  guardarMeta(id, meta);
  return meta;
}

export function listar() {
  if (!existsSync(COLA_DIR)) return [];
  return readdirSync(COLA_DIR)
    .filter((d) => idValido(d) && existsSync(join(COLA_DIR, d, "meta.json")))
    .sort()
    .reverse()
    .map((id) => ({ id, ...leerMeta(id) }));
}

export function registro(linea) {
  mkdirSync(COLA_DIR, { recursive: true });
  appendFileSync(join(COLA_DIR, "registro.log"), `${new Date().toISOString()} ${linea}\n`);
}
