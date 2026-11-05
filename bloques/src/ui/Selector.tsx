// Desplegable propio: el menú nativo del sistema no se puede dar estilo.
// Conserva un <select> real, invisible, para que formularios, etiquetas y lectores de pantalla sigan funcionando.
import { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState, type ChangeEventHandler, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";

interface Props {
  value?: string | number;
  onChange?: ChangeEventHandler<HTMLSelectElement>;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
  title?: string;
  "aria-label"?: string;
}

interface Opcion {
  valor: string;
  texto: string;
  inactiva: boolean;
}

function leerOpciones(children: ReactNode): Opcion[] {
  const salida: Opcion[] = [];
  Children.forEach(children, (hijo) => {
    if (!isValidElement(hijo)) return;
    const el = hijo as ReactElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }>;
    if (el.type === "option") {
      const texto = Children.toArray(el.props.children).join("");
      salida.push({ valor: String(el.props.value ?? texto), texto, inactiva: !!el.props.disabled });
    } else if (el.props.children) salida.push(...leerOpciones(el.props.children));
  });
  return salida;
}

export function Selector({ value, onChange, children, disabled, className, title, "aria-label": etiqueta }: Props) {
  const nativo = useRef<HTMLSelectElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [activa, setActiva] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; alto: number } | null>(null);
  const opciones = leerOpciones(children);
  const actual = opciones.find((o) => o.valor === String(value ?? "")) ?? opciones[0];

  const elegir = (o: Opcion) => {
    if (o.inactiva) return;
    setAbierto(false);
    boton.current?.focus();
    const s = nativo.current;
    if (!s || s.value === o.valor) return;
    s.value = o.valor;
    s.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const abrir = () => {
    if (disabled || !opciones.length) return;
    const r = boton.current!.getBoundingClientRect();
    const abajo = innerHeight - r.bottom - 12;
    const arriba = r.top - 12;
    const haciaArriba = abajo < 180 && arriba > abajo;
    const ancho = Math.max(r.width, 170);
    setPos({
      left: Math.max(8, Math.min(r.left, innerWidth - ancho - 8)),
      width: ancho,
      top: haciaArriba ? undefined : r.bottom + 6,
      bottom: haciaArriba ? innerHeight - r.top + 6 : undefined,
      alto: Math.min(300, Math.max(120, haciaArriba ? arriba : abajo)),
    });
    setActiva(Math.max(0, opciones.indexOf(actual)));
    setAbierto(true);
  };

  useLayoutEffect(() => {
    if (abierto) lista.current?.querySelector(".sel-op.activa")?.scrollIntoView({ block: "nearest" });
  }, [abierto, activa]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: Event) => {
      const t = e.target as Node;
      if (!lista.current?.contains(t) && !boton.current?.contains(t)) setAbierto(false);
    };
    const mover = (e: Event) => {
      if (!lista.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("pointerdown", fuera);
    window.addEventListener("scroll", mover, true);
    window.addEventListener("resize", mover);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      window.removeEventListener("scroll", mover, true);
      window.removeEventListener("resize", mover);
    };
  }, [abierto]);

  const teclas = (e: KeyboardEvent) => {
    if (!abierto) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        abrir();
      }
      return;
    }
    if (e.key === "Escape" || e.key === "Tab") {
      setAbierto(false);
      if (e.key === "Escape") e.preventDefault();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiva((i) => Math.min(opciones.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiva((i) => Math.max(0, i - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiva(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiva(opciones.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      elegir(opciones[activa]);
    } else if (e.key.length === 1) {
      const i = opciones.findIndex((o) => o.texto.toLowerCase().startsWith(e.key.toLowerCase()));
      if (i >= 0) setActiva(i);
    }
  };

  return (
    <span className={`sel${className ? ` ${className}` : ""}${abierto ? " abierto" : ""}`}>
      <select ref={nativo} value={value} onChange={onChange ?? (() => {})} disabled={disabled} aria-label={etiqueta} tabIndex={-1} aria-hidden="true" title={title} onFocus={() => boton.current?.focus()}>
        {children}
      </select>
      <button ref={boton} type="button" className="sel-boton" disabled={disabled} aria-haspopup="listbox" aria-expanded={abierto} aria-label={etiqueta} title={title} onClick={() => (abierto ? setAbierto(false) : abrir())} onKeyDown={teclas}>
        <span className="sel-texto">{actual?.texto ?? ""}</span>
        <Icon.chevronDown size={12} />
      </button>
      {abierto &&
        pos &&
        createPortal(
          <div
            ref={lista}
            className="sel-lista"
            role="listbox"
            aria-label={etiqueta}
            style={{ left: pos.left, minWidth: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.alto }}
            onClick={(e) => e.stopPropagation()}
          >
            {opciones.map((o, i) => (
              <button
                key={o.valor + i}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={o === actual}
                disabled={o.inactiva}
                className={`sel-op${i === activa ? " activa" : ""}${o === actual ? " elegida" : ""}`}
                onPointerEnter={() => setActiva(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => elegir(o)}
              >
                <span>{o.texto}</span>
                {o === actual && <Icon.check size={13} />}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </span>
  );
}
