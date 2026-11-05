// Hilo de Python: carga Pyodide la primera vez y ejecuta una petición a la vez.
// Va aparte para que un bucle infinito no congele la página; el cliente lo termina si tarda demasiado.
import RUNNER from "./runner.py?raw";
import { PYODIDE_URL, type PythonRequest, type WorkerMessage } from "./protocol";

interface Pyodide {
  runPython(code: string): unknown;
  loadPackagesFromImports(code: string): Promise<unknown>;
  globals: { get(name: string): (json: string) => string };
}

const post = (m: WorkerMessage) => self.postMessage(m);
let py: Pyodide | null = null;

async function cargar(): Promise<Pyodide> {
  if (py) return py;
  post({ tipo: "estado", estado: "cargando" });
  const { loadPyodide } = (await import(/* @vite-ignore */ `${PYODIDE_URL}pyodide.mjs`)) as {
    loadPyodide(o: { indexURL: string }): Promise<Pyodide>;
  };
  const instancia = await loadPyodide({ indexURL: PYODIDE_URL });
  instancia.runPython(RUNNER);
  py = instancia;
  return instancia;
}

self.onmessage = async (e: MessageEvent<PythonRequest | { preparar: true }>) => {
  try {
    const pyodide = await cargar();
    if ("preparar" in e.data) {
      post({ tipo: "estado", estado: "listo" });
      return;
    }
    const fuente = `${e.data.codigo}\n${e.data.llamadas ?? ""}`;
    if (/^\s*(import|from)\s/m.test(fuente)) {
      post({ tipo: "estado", estado: "paquetes" });
      await pyodide.loadPackagesFromImports(fuente);
    }
    post({ tipo: "estado", estado: "ejecutando" });
    const ejecutar = pyodide.globals.get("_ejecutar");
    post({ tipo: "resultado", resultado: JSON.parse(ejecutar(JSON.stringify(e.data))) });
  } catch (err) {
    post({ tipo: "fallo", mensaje: err instanceof Error ? err.message : String(err) });
  }
};
