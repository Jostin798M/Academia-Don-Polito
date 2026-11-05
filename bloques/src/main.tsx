import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github.css";
import "./styles.css";
import "./emoji.css";
import App from "./App";
import { store } from "./core/store";
import { createPersistence, isTauri } from "./persistence";
import { seedWorkspace } from "./seed";
import { readPref, toast } from "./ui/state";

// Errores no capturados: se guardan para diagnóstico (y para las pruebas E2E).
const errors: string[] = [];
(window as unknown as { __errors: string[] }).__errors = errors;
window.addEventListener("error", (e) => errors.push(String(e.message)));
window.addEventListener("unhandledrejection", (e) => errors.push(String(e.reason)));

async function boot() {
  const root = createRoot(document.getElementById("root")!);
  try {
    await store.init(await createPersistence());
  } catch (e) {
    console.error(e);
    // Sin persistencia la app funciona en memoria, pero se avisa claramente.
    await store.init(null);
    setTimeout(() => toast("No se pudo abrir el almacenamiento local: los cambios no se guardarán."), 500);
  }
  seedWorkspace();
  if (import.meta.env.DEV) {
    // Acceso para depuración y pruebas E2E.
    (window as unknown as Record<string, unknown>).__bloques = {
      store,
      actions: await import("./core/actions"),
      cargarDemo: (await import("./ui/plataforma/datosDemo")).cargarDatosDePrueba,
      pdf: { ...(await import("./pdf/client")), ...(await import("./pdf/options")), ...(await import("./pdf/generate")) },
    };
  }
  store.onSaveError = (e) => {
    console.error("Error al guardar", e);
    toast("Error al guardar. Se reintentará automáticamente.");
  };
  // Guarda lo pendiente al cerrar o al pasar a segundo plano.
  window.addEventListener("beforeunload", (e) => {
    void store.flush();
    if (store.hasUnsavedChanges()) e.preventDefault();
  });
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && void store.flush());
  // PWA: instalable y disponible sin conexión (no aplica dentro de la app de escritorio).
  if (import.meta.env.PROD && !isTauri() && "serviceWorker" in navigator && !document.documentElement.hasAttribute("data-marca")) {
    navigator.serviceWorker.register("./sw.js").catch((e) => console.warn("Service worker no registrado", e));
  }
  // Precarga del motor de PDF en segundo plano (no bloquea el arranque).
  // En la plataforma se descarga al exportar: los estudiantes no deben bajar el motor entero por el túnel en cada visita.
  if (readPref("pdfPreload", true) && !document.documentElement.hasAttribute("data-marca")) {
    const start = () => void import("./pdf/client").then((m) => m.preloadPdfEngine()).catch((e) => console.warn("Precarga de PDF", e));
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    setTimeout(() => (ric ? ric(start, { timeout: 4000 }) : start()), 1500);
  }
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void boot();
