// Estado persistente del ciclo automático: cola/estado.json (fechas de renovación, última lectura, avisos del día).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { COLA_DIR } from "./config.js";

const F = () => join(COLA_DIR, "estado.json");

export function leerEstado() {
  try {
    return existsSync(F()) ? JSON.parse(readFileSync(F(), "utf8")) : {};
  } catch {
    return {};
  }
}
export function guardarEstado(parche) {
  mkdirSync(COLA_DIR, { recursive: true });
  const nuevo = { ...leerEstado(), ...parche };
  writeFileSync(F(), JSON.stringify(nuevo, null, 2));
  return nuevo;
}

export const diaLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// true la primera vez que se pide esa clave en el día (para avisar una sola vez al día).
export function primeraVezHoy(clave) {
  const e = leerEstado();
  const av = e.avisos_dia || {};
  if (av[clave] === diaLocal()) return false;
  guardarEstado({ avisos_dia: { ...av, [clave]: diaLocal() } });
  return true;
}
