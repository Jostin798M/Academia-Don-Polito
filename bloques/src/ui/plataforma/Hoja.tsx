// Ventana de cristal para crear y editar. En escritorio se centra; en el teléfono sube desde abajo y se cierra deslizando.
import { useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../icons";

const DURACION_CIERRE_MS = 180;
const ENFOCABLES = "input:not([type=hidden]):not([tabindex='-1']), textarea, button:not([disabled]):not([tabindex='-1']), a[href], summary, [tabindex='0']";

interface Props {
  titulo: string;
  subtitulo?: string;
  cerrar: () => void;
  /** Botones del pie. Reciben la función de cerrar con animación. */
  pie: (cerrarAnimado: () => void) => ReactNode;
  children: ReactNode;
  alEnviar?: () => void;
  ancha?: boolean;
  etiquetaClase?: string;
}

export function Hoja({ titulo, subtitulo, cerrar, pie, children, alEnviar, ancha, etiquetaClase = "" }: Props) {
  const hoja = useRef<HTMLElement & HTMLFormElement>(null);
  const cuerpo = useRef<HTMLDivElement>(null);
  const devolverFoco = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  // Se lee antes de montar los campos: al cerrar, el foco vuelve al botón que abrió la ventana.
  const focoAnterior = useRef(document.activeElement as HTMLElement | null);
  const arrastre = useRef<{ y: number; d: number } | null>(null);
  const cerrarAnimado = () => {
    setSaliendo(true);
    setTimeout(cerrar, DURACION_CIERRE_MS);
  };
  const cerrarRef = useRef(cerrarAnimado);
  cerrarRef.current = cerrarAnimado;

  // Al abrir entra el foco y al cerrar vuelve a donde estaba. Tab no sale de la ventana.
  useEffect(() => {
    // En desarrollo React monta dos veces: cancelar la devolución evita quitarle el foco a la ventana recién abierta.
    if (devolverFoco.current) clearTimeout(devolverFoco.current);
    const anterior = focoAnterior.current;
    // En el teléfono no se abre el teclado sin que la persona toque un campo.
    if (matchMedia("(max-width: 640px)").matches) hoja.current?.focus();
    // React ya enfocó el campo con autoFocus; si no hay ninguno, va el primero.
    else if (!cuerpo.current?.contains(document.activeElement)) cuerpo.current?.querySelector<HTMLElement>("input:not([tabindex='-1']), textarea, .sel-boton")?.focus();
    const teclas = (e: KeyboardEvent) => {
      if (document.querySelector(".sel-lista, .popover")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cerrarRef.current();
      } else if (e.key === "Tab" && hoja.current) {
        const lista = [...hoja.current.querySelectorAll<HTMLElement>(ENFOCABLES)].filter((x) => x.offsetParent !== null);
        const [primero, ultimo] = [lista[0], lista[lista.length - 1]];
        if (e.shiftKey && (document.activeElement === primero || document.activeElement === hoja.current)) {
          e.preventDefault();
          ultimo?.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault();
          primero?.focus();
        }
      }
    };
    document.addEventListener("keydown", teclas, true);
    return () => {
      document.removeEventListener("keydown", teclas, true);
      devolverFoco.current = setTimeout(() => anterior?.focus?.());
    };
  }, []);

  const empezarArrastre = (e: PointerEvent) => {
    arrastre.current = { y: e.clientY, d: 0 };
    (e.target as Element).setPointerCapture(e.pointerId);
    if (hoja.current) hoja.current.style.transition = "none";
  };
  const moverArrastre = (e: PointerEvent) => {
    if (!arrastre.current || !hoja.current) return;
    arrastre.current.d = Math.max(0, e.clientY - arrastre.current.y);
    hoja.current.style.transform = `translateY(${arrastre.current.d}px)`;
  };
  const soltarArrastre = () => {
    if (!arrastre.current || !hoja.current) return;
    const { d } = arrastre.current;
    arrastre.current = null;
    hoja.current.style.transition = "";
    hoja.current.style.transform = "";
    if (d > 90) cerrarAnimado();
  };

  const contenido = (
    <>
      <div className="hoja-asa" onPointerDown={empezarArrastre} onPointerMove={moverArrastre} onPointerUp={soltarArrastre} onPointerCancel={soltarArrastre} aria-hidden="true">
        <span />
      </div>
      <header className="hoja-cab">
        <div>
          <h2 id="hoja-titulo">{titulo}</h2>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
        <button type="button" className="hoja-cerrar" onClick={cerrarAnimado} aria-label="Cerrar">
          <Icon.close size={16} />
        </button>
      </header>
      <div ref={cuerpo} className="hoja-cuerpo">
        {children}
      </div>
      <footer className="hoja-pie">{pie(cerrarAnimado)}</footer>
    </>
  );
  const clases = `hoja pf-form${ancha ? " ancha" : ""}${etiquetaClase ? ` ${etiquetaClase}` : ""}`;
  const comunes = { ref: hoja, className: clases, role: "dialog", "aria-modal": true, "aria-labelledby": "hoja-titulo", tabIndex: -1 } as const;
  return createPortal(
    <div
      className={`hoja-fondo${saliendo ? " saliendo" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cerrarAnimado();
      }}
    >
      {alEnviar ? (
        <form
          {...comunes}
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            alEnviar();
          }}
        >
          {contenido}
        </form>
      ) : (
        <section {...comunes}>{contenido}</section>
      )}
    </div>,
    document.body,
  );
}
