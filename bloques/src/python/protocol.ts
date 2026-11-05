// Mensajes entre la página y el hilo de Python.

/** Versión fija: los resultados de los ejercicios se generan con esta misma versión. */
export const PYODIDE_VERSION = "314.0.7";
export const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export interface PythonRequest {
  codigo: string;
  /** Llamadas de prueba: se ejecutan después del código, pero las reglas solo miran el código. */
  llamadas?: string;
  entradas?: string[];
  archivos?: Record<string, string>;
  prohibir?: string[];
  sinUsar?: string[];
  exige?: string[];
}

export interface PythonResult {
  salida: string;
  error: string | null;
  prohibidas: string[];
  usadas: string[];
  faltan: string[];
  sobran: string[];
}

export type PythonState = "cargando" | "paquetes" | "ejecutando" | "listo";

export type WorkerMessage =
  | { tipo: "estado"; estado: PythonState }
  | { tipo: "resultado"; resultado: PythonResult }
  | { tipo: "fallo"; mensaje: string };
