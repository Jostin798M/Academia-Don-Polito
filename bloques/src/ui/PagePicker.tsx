import { useMemo, useState } from "react";
import * as A from "../core/actions";
import { store } from "../core/store";
import type { Block, ID } from "../core/types";
import { Icon } from "./icons";
import { Popover, type Anchor } from "./Popover";

/** Selector de páginas destino (para "Mover a" y enlaces). */
export function PagePickerPopover({
  anchor,
  onPick,
  onClose,
  excludeId,
  title,
  allowRoot,
}: {
  anchor: Anchor;
  onPick: (id: ID) => void;
  onClose: () => void;
  excludeId?: ID;
  title?: string;
  allowRoot?: boolean;
}) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const pages = useMemo(() => {
    const out: Block[] = [];
    for (const b of store.records.block.values()) {
      if (!b.alive || b.type !== "page" || A.isRow(b)) continue;
      // No se puede mover algo dentro de sí mismo ni de sus descendientes.
      if (excludeId && A.breadcrumbs(b.id).some((x) => x.id === excludeId)) continue;
      out.push(b);
    }
    const s = q.trim().toLowerCase();
    return out
      .filter((b) => !s || (A.pageTitle(b) || "sin título").toLowerCase().includes(s))
      .sort((a, b) => b.last_edited_time - a.last_edited_time)
      .slice(0, 30);
  }, [q, excludeId]);
  const items: { id: ID | null; label: string; icon: React.ReactNode; hint?: string }[] = [
    ...(allowRoot && !q ? [{ id: null, label: "Espacio de trabajo (raíz)", icon: <Icon.home /> }] : []),
    ...pages.map((p) => ({
      id: p.id,
      label: A.pageTitle(p) || "Sin título",
      icon: A.pageIcon(p) ?? <Icon.page />,
      hint: A.breadcrumbs(p.id).slice(0, -1).map((x) => A.pageTitle(x) || "Sin título").join(" / "),
    })),
  ];
  const pick = (id: ID | null) => {
    onPick(id ?? "");
    onClose();
  };
  return (
    <Popover anchor={anchor} onClose={onClose} width={340}>
      <div className="picker">
        {title && <div className="menu-heading">{title}</div>}
        <input
          autoFocus
          className="picker-input"
          placeholder="Buscar una página…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(items.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter" && items[active]) {
              e.preventDefault();
              pick(items[active].id);
            }
          }}
        />
        <div className="menu picker-list">
          {items.length === 0 && <div className="menu-empty">Sin resultados</div>}
          {items.map((it, i) => (
            <div key={it.id ?? "root"} className={`menu-item${i === active ? " active" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => pick(it.id)}>
              <span className="menu-icon">{it.icon}</span>
              <span className="menu-label">{it.label}</span>
              {it.hint && <span className="menu-hint">{it.hint}</span>}
            </div>
          ))}
        </div>
      </div>
    </Popover>
  );
}
