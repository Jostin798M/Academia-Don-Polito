// Corrección automática de un ejercicio. La usan el estudiante al comprobar y el profesor al recalcular.
import { ejecutarPython, type EstadoCallback } from "../../python/client";
import { api } from "./api";
import type { PythonResult } from "../../python/protocol";
import { MENSAJE_REGLA, normalizar, type Ejercicio } from "../practica/modelo";

export interface Revision {
  aprobado: boolean;
  avisos: string[];
  casos: { entradas: string[]; esperada: string; obtenida: string; error: string | null; bien: boolean }[];
}

/** Lo que hay que cambiar por las reglas del ejercicio, además de la salida. */
export function avisosDeReglas(r: PythonResult): string[] {
  return [
    ...r.prohibidas.map((x) => MENSAJE_REGLA[x] ?? `No se permite: ${x}.`),
    ...r.usadas.map((x) => `Este ejercicio pide resolverlo sin ${x}.`),
    ...r.faltan.map((x) => (x === "comprehension" ? "Este ejercicio pide usar una list comprehension." : `Este ejercicio pide usar ${x}.`)),
  ];
}

async function comprobarEnServidor(id: string, salidas: string[]) {
  const r = await api<{ casos: { bien: boolean }[] }>("/api/comprobar", { id, salidas });
  return r.casos.map((c) => c.bien);
}

export async function revisarEjercicio(e: Ejercicio, codigo: string, alCambiar?: EstadoCallback): Promise<Revision> {
  // Numérica u opción: solo el servidor conoce la respuesta.
  if (e.tipo === "numerica" || e.tipo === "opcion") {
    let respuestas: string[] = [];
    try {
      const v = JSON.parse(codigo);
      if (Array.isArray(v)) respuestas = v.map((x) => String(x ?? ""));
    } catch {
      respuestas = [];
    }
    const r = await api<{ casos: { bien: boolean }[] }>("/api/comprobar", { id: e.id, respuestas });
    const casos = e.casos.map((c, i) => ({ entradas: [], esperada: "", obtenida: respuestas[i] ?? "", error: null, bien: !!r.casos[i]?.bien, etiqueta: c.etiqueta }));
    return { aprobado: casos.length > 0 && casos.every((c) => c.bien), avisos: [], casos };
  }
  if (e.tipo === "traza") {
    const esperada = e.casos[0].esperada;
    const bien = esperada === undefined ? (await comprobarEnServidor(e.id, [codigo]))[0] : normalizar(codigo) === normalizar(esperada);
    return { aprobado: bien, avisos: [], casos: [{ entradas: [], esperada: esperada ?? "", obtenida: codigo, error: null, bien }] };
  }
  const casos: Revision["casos"] = [];
  let avisos: string[] = [];
  for (const c of e.casos) {
    const r = await ejecutarPython({ codigo, llamadas: e.llamadas, entradas: c.entradas, archivos: e.archivos, prohibir: e.prohibir, sinUsar: e.sinUsar, exige: e.exige }, alCambiar);
    avisos = avisosDeReglas(r);
    casos.push({ ...c, esperada: c.esperada ?? "", obtenida: r.salida, error: r.error, bien: !r.error && c.esperada !== undefined && normalizar(r.salida) === normalizar(c.esperada) });
  }
  // Un estudiante no recibe las salidas esperadas: las compara el servidor.
  if (e.casos.some((c) => c.esperada === undefined)) {
    const veredicto = await comprobarEnServidor(e.id, casos.map((c) => c.obtenida));
    casos.forEach((c, i) => {
      c.bien = !c.error && !!veredicto[i];
    });
  }
  return { aprobado: casos.every((c) => c.bien) && avisos.length === 0, avisos, casos };
}

export function resumenRevision(r: Revision): string {
  const bien = r.casos.filter((c) => c.bien).length;
  return [`${bien} de ${r.casos.length} casos correctos`, ...r.avisos].join(". ");
}
