// Cliente del hilo de Python: una cola de ejecuciones con límite de tiempo.
import type { PythonRequest, PythonResult, PythonState, WorkerMessage } from "./protocol";

/** Tiempo máximo de cada ejecución, sin contar la descarga de Python o de sus paquetes. */
export const LIMITE_MS = 10_000;

let worker: Worker | null = null;
let cola: Promise<unknown> = Promise.resolve();

const crear = () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });

export type EstadoCallback = (estado: PythonState) => void;

function ejecutarAhora(peticion: PythonRequest, alCambiar?: EstadoCallback): Promise<PythonResult> {
  worker ??= crear();
  const w = worker;
  return new Promise((resolve) => {
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const terminar = (r: PythonResult) => {
      clearTimeout(reloj);
      w.onmessage = null;
      w.onerror = null;
      resolve(r);
    };
    const fallo = (error: string): PythonResult => ({ salida: "", error, prohibidas: [], usadas: [], faltan: [], sobran: [] });
    w.onmessage = (e: MessageEvent<WorkerMessage>) => {
      const m = e.data;
      if (m.tipo === "estado") {
        alCambiar?.(m.estado);
        if (m.estado === "ejecutando") {
          reloj = setTimeout(() => {
            // Un hilo ocupado no atiende mensajes: hay que cerrarlo. La próxima ejecución crea otro.
            w.terminate();
            if (worker === w) worker = null;
            terminar(fallo(`El programa superó ${LIMITE_MS / 1000} segundos y se detuvo. Revisa si tiene un bucle infinito.`));
          }, LIMITE_MS);
        }
      } else if (m.tipo === "resultado") terminar(m.resultado);
      else terminar(fallo(`No se pudo ejecutar Python: ${m.mensaje}`));
    };
    w.onerror = (e) => terminar(fallo(`No se pudo iniciar Python: ${e.message || "revisa tu conexión a internet"}.`));
    w.postMessage(peticion);
  });
}

export function ejecutarPython(peticion: PythonRequest, alCambiar?: EstadoCallback): Promise<PythonResult> {
  const siguiente = cola.then(() => ejecutarAhora(peticion, alCambiar));
  cola = siguiente.catch(() => undefined);
  return siguiente;
}

/** Descarga Python antes de que haga falta, para que el primer «Ejecutar» sea rápido. */
export function prepararPython() {
  worker ??= crear();
  if (!worker.onmessage) worker.postMessage({ preparar: true });
}

export const TEXTO_ESTADO: Record<PythonState, string> = {
  cargando: "Preparando Python… la primera vez tarda unos segundos",
  paquetes: "Cargando bibliotecas…",
  ejecutando: "Ejecutando…",
  listo: "",
};

/** Separa las líneas de un cuadro de entradas; una línea vacía también es un dato. */
export const leerEntradas = (texto: string) => (texto ? texto.replace(/\n$/, "").split("\n") : []);

export const usaInput = (codigo: string) => /\binput\s*\(/.test(codigo);
