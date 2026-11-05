// Pantalla breve de marca al entrar y al salir. La sesión cambia mientras está cubierto,
// así nunca se ve el salto entre la entrada y la app. Sin movimiento, el cambio es inmediato.
import { createAtom, useAtom } from "../state";

type Tipo = "entrar" | "salir";

export const transicionAtom = createAtom<{ tipo: Tipo; nombre: string } | null>(null);

const CAMBIO_MS = 560;
const FIN_MS = 920;
const LIMPIEZA_MS = 1120;

/** Muestra la transición y aplica `cambio` cuando la pantalla ya está cubierta. */
export async function conTransicion(tipo: Tipo, nombre: string, cambio: () => void) {
  if (transicionAtom.get()) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    cambio();
    return;
  }
  const raiz = document.documentElement;
  raiz.dataset.sesion = tipo;
  transicionAtom.set({ tipo, nombre });
  setTimeout(() => transicionAtom.set(null), FIN_MS);
  setTimeout(() => delete raiz.dataset.sesion, LIMPIEZA_MS);
  await new Promise((listo) => setTimeout(listo, CAMBIO_MS));
  cambio();
}

export function TransicionSesion() {
  const t = useAtom(transicionAtom);
  if (!t) return null;
  const primerNombre = t.nombre.trim().split(/\s+/)[0];
  const saludo = t.tipo === "entrar" ? "Hola" : "Hasta pronto";
  return (
    <div className="sesion-transicion" role="status">
      <div className="sesion-contenido">
        <img className="solo-claro" loading="lazy" decoding="async" src="/materia/marca/logo-color.webp" alt="" />
        <img className="solo-oscuro" loading="lazy" decoding="async" src="/materia/marca/logo-blanco.webp" alt="" />
        <p>{primerNombre ? `${saludo}, ${primerNombre}` : saludo}</p>
        <span className="sesion-progreso" aria-hidden="true" />
      </div>
    </div>
  );
}
