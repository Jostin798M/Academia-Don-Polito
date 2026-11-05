// Búsqueda rápida (Ctrl+K / Ctrl+P): títulos y contenido de todas las páginas.

import { useEffect, useMemo, useRef, useState } from "react";
import * as A from "../core/actions";
import { plain } from "../core/richtext";
import { store } from "../core/store";
import type { Block, ID } from "../core/types";
import { Icon } from "./icons";
import { Modal } from "./Popover";
import { puedeVerPagina } from "./plataforma/duenos";
import { navigate, peekAtom, recentAtom, searchOpenAtom, useAtom } from "./state";

interface Hit {
  page: Block;
  snippet?: string;
  blockId?: ID;
  score: number;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function search(q: string): Hit[] {
  const query = norm(q.trim());
  if (!query) return [];
  const words = query.split(/\s+/);
  const hits = new Map<ID, Hit>();
  for (const b of store.records.block.values()) {
    if (!b.alive) continue;
    if (A.isPageLike(b) || b.type === "collection_view") {
      const t = norm(A.pageTitle(b));
      if (words.every((w) => t.includes(w))) {
        const score = t === query ? 100 : t.startsWith(query) ? 80 : 60;
        const prev = hits.get(b.id);
        if (!prev || prev.score < score) hits.set(b.id, { page: b, score });
      }
      continue;
    }
    // Contenido: texto de bloques.
    const text = plain(b.properties.title);
    if (!text) continue;
    const n = norm(text);
    if (!words.every((w) => n.includes(w))) continue;
    const page = A.pageOf(b.id);
    if (!page || !page.alive) continue;
    const i = n.indexOf(words[0]);
    const snippet = (i > 30 ? "…" : "") + text.slice(Math.max(0, i - 30), i + 90);
    const prev = hits.get(page.id);
    if (!prev) hits.set(page.id, { page, snippet, blockId: b.id, score: 30 });
    else if (!prev.snippet) prev.snippet = snippet;
  }
  return [...hits.values()].sort((a, b) => b.score - a.score || b.page.last_edited_time - a.page.last_edited_time).slice(0, 50);
}

function Highlight({ text, q }: { text: string; q: string }) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return <>{text}</>;
  const n = norm(text);
  const marks: [number, number][] = [];
  for (const w of words) {
    let i = n.indexOf(w);
    while (i !== -1) {
      marks.push([i, i + w.length]);
      i = n.indexOf(w, i + w.length);
    }
  }
  marks.sort((a, b) => a[0] - b[0]);
  const out: React.ReactNode[] = [];
  let pos = 0;
  for (const [a, b] of marks) {
    if (a < pos) continue;
    out.push(text.slice(pos, a), <mark key={a}>{text.slice(a, b)}</mark>);
    pos = b;
  }
  out.push(text.slice(pos));
  return <>{out}</>;
}

export function SearchModal() {
  const open = useAtom(searchOpenAtom);
  const recent = useAtom(recentAtom);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const results = useMemo(() => (open ? search(q).filter((r) => puedeVerPagina(r.page.id)) : []), [q, open]);
  const recents = useMemo(
    () =>
      recent
        .map((id) => A.getBlock(id))
        .filter((b): b is Block => !!b && b.alive && puedeVerPagina(b.id))
        .slice(0, 8)
        .map((page) => ({ page, score: 0 }) as Hit),
    [recent, open],
  );
  const list = q.trim() ? results : recents;

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
    }
  }, [open]);
  useEffect(() => {
    listRef.current?.querySelector(".search-item.active")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;
  const close = () => searchOpenAtom.set(false);
  const go = (h: Hit) => {
    close();
    if (A.isRow(h.page) && !h.blockId) {
      const db = A.logicalParent(h.page);
      if (db) navigate(A.pageOf(db.id)?.id ?? db.id);
      peekAtom.set(h.page.id);
      return;
    }
    navigate(h.page.id, { blockId: h.blockId });
  };
  const crumbs = (b: Block) =>
    A.breadcrumbs(b.id)
      .slice(0, -1)
      .map((x) => A.pageTitle(x) || "Sin título")
      .join(" / ");

  return (
    <Modal onClose={close} className="search-modal">
      <div className="search-input-row">
        <Icon.search />
        <input
          autoFocus
          placeholder="Busca o salta a una página…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(list.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter" && list[active]) {
              e.preventDefault();
              go(list[active]);
            } else if (e.key === "Escape") {
              e.preventDefault();
              close();
            }
          }}
        />
        <kbd>Esc</kbd>
      </div>
      <div className="search-results" ref={listRef}>
        {!q.trim() && list.length > 0 && <div className="menu-heading">Recientes</div>}
        {q.trim() && list.length === 0 && <div className="menu-empty">Sin resultados para «{q}»</div>}
        {list.map((h, i) => (
          <div key={h.page.id} className={`search-item${i === active ? " active" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => go(h)}>
            <span className="menu-icon">{A.pageIcon(h.page) ?? (h.page.type === "page" ? <Icon.page /> : <Icon.table />)}</span>
            <div className="search-text">
              <div className="search-title">
                <Highlight text={A.pageTitle(h.page) || "Sin título"} q={q} />
                <span className="search-crumbs">{crumbs(h.page)}</span>
              </div>
              {h.snippet && (
                <div className="search-snippet">
                  <Highlight text={h.snippet} q={q} />
                </div>
              )}
            </div>
            {i === active && <span className="muted sm">↵</span>}
          </div>
        ))}
      </div>
      <div className="search-foot muted sm">
        <span>↑↓ navegar</span>
        <span>↵ abrir</span>
        <span>Esc cerrar</span>
      </div>
    </Modal>
  );
}
