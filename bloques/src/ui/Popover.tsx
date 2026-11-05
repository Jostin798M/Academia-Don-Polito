import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./icons";

export type Anchor = DOMRect | { left: number; top: number; bottom: number; right?: number; width?: number };

// Pila de popovers abiertos: Esc y los clics fuera cierran solo el de arriba.
const stack: symbol[] = [];

export function anchorOf(el: Element | null | undefined): Anchor {
  return el ? el.getBoundingClientRect() : { left: 100, top: 100, bottom: 100 };
}

export function Popover({
  anchor,
  onClose,
  children,
  placement = "bottom-start",
  className = "",
  width,
  offset = 4,
}: {
  anchor: Anchor;
  onClose: () => void;
  children: ReactNode;
  placement?: "bottom-start" | "bottom-end" | "right-start" | "top-start" | "center";
  className?: string;
  width?: number;
  offset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const idRef = useRef(Symbol("popover"));
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const a = anchor;
    const aw = a.width ?? (a.right ?? a.left) - a.left;
    let left = a.left;
    let top = a.bottom + offset;
    if (placement === "bottom-end") left = (a.right ?? a.left + aw) - w;
    if (placement === "right-start") {
      left = (a.right ?? a.left + aw) + offset;
      top = a.top;
      if (left + w > vw - 8) left = a.left - w - offset;
    }
    if (placement === "top-start") top = a.top - h - offset;
    if (placement === "center") {
      left = (vw - w) / 2;
      top = Math.max(60, vh * 0.15);
    }
    if (placement !== "center" && top + h > vh - 8) {
      const above = a.top - h - offset;
      top = above > 8 ? above : Math.max(8, vh - h - 8);
    }
    left = Math.max(8, Math.min(left, vw - w - 8));
    setPos({ left, top: Math.max(8, top) });
    // Se recalcula si el contenido cambia de tamaño.
  }, [anchor, placement, offset, children]);

  useEffect(() => {
    const id = idRef.current;
    stack.push(id);
    const onDown = (e: MouseEvent) => {
      if (stack[stack.length - 1] !== id) return;
      // La lista de un desplegable vive fuera del popover, pero le pertenece.
      if ((e.target as Element).closest?.(".sel-lista")) return;
      if (ref.current && !ref.current.contains(e.target as Node)) closeRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && stack[stack.length - 1] === id && !document.querySelector(".sel-lista")) {
        e.preventDefault();
        e.stopPropagation();
        closeRef.current();
      }
    };
    // En el siguiente tick, para no cerrar con el mismo clic que abrió.
    const t = setTimeout(() => document.addEventListener("mousedown", onDown, true));
    document.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown, true);
      document.removeEventListener("keydown", onKey, true);
      const i = stack.indexOf(id);
      if (i >= 0) stack.splice(i, 1);
    };
  }, []);

  return createPortal(
    <div
      ref={ref}
      className={`popover ${className}`}
      // Mientras se mide va fuera de la pantalla y transparente (no oculto: así el autoFocus de
      // los campos de dentro funciona).
      style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, width, opacity: pos ? undefined : 0 }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body,
  );
}

export interface MenuItem {
  key?: string;
  label: string;
  icon?: IconName | ReactNode;
  hint?: string;
  shortcut?: string;
  danger?: boolean;
  checked?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
  submenu?: () => ReactNode;
}

export type MenuEntry = MenuItem | { divider: true } | { heading: string };

const isItem = (e: MenuEntry): e is MenuItem => "label" in e;

export function Menu({ items, onClose, autoFocus = true }: { items: MenuEntry[]; onClose?: () => void; autoFocus?: boolean }) {
  const selectable = items.filter(isItem).filter((i) => !i.disabled);
  const [active, setActive] = useState(-1);
  const [sub, setSub] = useState<{ item: MenuItem; anchor: Anchor } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  const run = (item: MenuItem, el?: Element | null) => {
    if (item.submenu) {
      setSub({ item, anchor: anchorOf(el) });
      return;
    }
    item.onSelect?.();
    onClose?.();
  };

  return (
    <div
      ref={ref}
      className="menu"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const d = e.key === "ArrowDown" ? 1 : -1;
          setActive((a) => (a + d + selectable.length) % selectable.length);
        } else if (e.key === "Enter" && active >= 0) {
          e.preventDefault();
          const el = ref.current?.querySelectorAll(".menu-item:not(.disabled)")[active];
          run(selectable[active], el);
        } else if (e.key === "ArrowRight" && active >= 0 && selectable[active].submenu) {
          const el = ref.current?.querySelectorAll(".menu-item:not(.disabled)")[active];
          run(selectable[active], el);
        }
      }}
    >
      {items.map((e, i) => {
        if ("divider" in e) return <div key={i} className="menu-divider" />;
        if ("heading" in e) return <div key={i} className="menu-heading">{e.heading}</div>;
        const idx = selectable.indexOf(e);
        const icon = typeof e.icon === "string" ? (() => {
          const I = Icon[e.icon as IconName];
          return I ? <I /> : <span className="menu-emoji">{e.icon}</span>;
        })() : e.icon;
        return (
          <div
            key={e.key ?? e.label + i}
            className={`menu-item${idx === active ? " active" : ""}${e.danger ? " danger" : ""}${e.disabled ? " disabled" : ""}`}
            onMouseEnter={(ev) => {
              setActive(idx);
              if (e.submenu) setSub({ item: e, anchor: anchorOf(ev.currentTarget) });
              else setSub(null);
            }}
            onClick={(ev) => !e.disabled && run(e, ev.currentTarget)}
          >
            {icon !== undefined && <span className="menu-icon">{icon}</span>}
            <span className="menu-label">{e.label}</span>
            {e.hint && <span className="menu-hint">{e.hint}</span>}
            {e.shortcut && <span className="menu-shortcut">{e.shortcut}</span>}
            {e.checked && <Icon.check className="menu-check" />}
            {e.submenu && <Icon.chevronRight className="menu-sub" />}
          </div>
        );
      })}
      {sub && (
        <Popover anchor={sub.anchor} placement="right-start" onClose={() => setSub(null)} offset={2}>
          {sub.item.submenu!()}
        </Popover>
      )}
    </div>
  );
}

/** Menú contextual flotante en un punto. */
export function MenuPopover({ anchor, items, onClose, placement }: { anchor: Anchor; items: MenuEntry[]; onClose: () => void; placement?: "bottom-start" | "bottom-end" | "right-start" }) {
  return (
    <Popover anchor={anchor} onClose={onClose} placement={placement}>
      <Menu items={items} onClose={onClose} />
    </Popover>
  );
}

export function Modal({ onClose, children, className = "" }: { onClose: () => void; children: ReactNode; className?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && stack.length === 0) {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${className}`} role="dialog" aria-modal>
        {children}
      </div>
    </div>,
    document.body,
  );
}
