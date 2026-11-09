import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Materias de la plataforma. Cada curso (paralelo) es de una materia; sin `materiaId`, es de Fundamentos.
// - carpeta: dónde está su material publicado dentro de `publico` ("" = la raíz, como siempre para Fundamentos).
// - temas: cuántos temas tiene; corte: el último tema del primer parcial.
// - privado: carpeta de su banco de preguntas dentro de la carpeta del profesor.
export const MATERIAS = {
  fp: { id: "fp", nombre: "Fundamentos de Programación", carpeta: "", privado: "", temas: 16, corte: 12 },
  estadistica: { id: "estadistica", nombre: "Estadística", carpeta: "materias/estadistica", privado: "estadistica", temas: 12, corte: 8 },
};

export const materiaDe = (p) => MATERIAS[p?.materiaId] ?? MATERIAS.fp;
export const materiaPorId = (id) => MATERIAS[id] ?? null;
export const parcialDeTema = (p, u) => p.parcialTemas?.[u] ?? (u <= materiaDe(p).corte ? "p1" : "p2");

/** Los ejercicios publicados de una materia (con respuestas: solo para el servidor). Vacío si aún no hay. */
export function leerMateriaPublicada(publico, id) {
  const m = MATERIAS[id];
  const archivo = m ? join(publico, m.carpeta, "ejercicios.json") : "";
  return archivo && existsSync(archivo) ? JSON.parse(readFileSync(archivo, "utf8")) : { version: "", temas: [], pdfs: [] };
}
