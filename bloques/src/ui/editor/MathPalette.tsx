import { useMemo, useState } from "react";
import { renderKatex } from "../render-ctx";
import { readPref, writePref } from "../state";
import { MATH_GROUPS, previewTex, searchSymbols, type MathSymbol } from "./mathSymbols";

const RECENT_KEY = "mathRecent";
const ALL = MATH_GROUPS.flatMap((g) => g.symbols);

/** Panel de símbolos matemáticos: pestañas por grupo, recientes y búsqueda por nombre. */
export function MathPalette({ onInsert }: { onInsert: (tex: string) => void }) {
  const [recent, setRecent] = useState<string[]>(() => readPref<string[]>(RECENT_KEY, []));
  const [tab, setTab] = useState(() => (readPref<string[]>(RECENT_KEY, []).length ? "recent" : MATH_GROUPS[0].id));
  const [q, setQ] = useState("");
  const symbols: MathSymbol[] = useMemo(() => {
    if (q.trim()) return searchSymbols(q);
    if (tab === "recent") return recent.map((t) => ALL.find((x) => x.tex === t)).filter((x): x is MathSymbol => !!x);
    return MATH_GROUPS.find((g) => g.id === tab)?.symbols ?? [];
  }, [q, tab, recent]);
  const pick = (sym: MathSymbol) => {
    const next = [sym.tex, ...recent.filter((t) => t !== sym.tex)].slice(0, 16);
    setRecent(next);
    writePref(RECENT_KEY, next);
    onInsert(sym.tex);
  };
  return (
    <div className="math-palette">
      <div className="mp-top">
        <div className="mp-tabs" role="tablist" aria-label="Grupos de símbolos">
          {recent.length > 0 && (
            <button role="tab" aria-selected={tab === "recent" && !q} className={tab === "recent" && !q ? "on" : ""} onClick={() => (setQ(""), setTab("recent"))}>
              Recientes
            </button>
          )}
          {MATH_GROUPS.map((g) => (
            <button key={g.id} role="tab" aria-selected={tab === g.id && !q} className={tab === g.id && !q ? "on" : ""} onClick={() => (setQ(""), setTab(g.id))}>
              {g.label}
            </button>
          ))}
        </div>
        <input className="mp-search" value={q} placeholder="Buscar: sigma, integral, raíz…" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.stopPropagation()} aria-label="Buscar símbolo" />
      </div>
      <div className="mp-grid" role="listbox" aria-label="Símbolos">
        {symbols.map((sym) => (
          <button
            key={sym.tex}
            className={`mp-sym${sym.tex.length > 14 ? " wide" : ""}`}
            title={`${sym.name} · ${sym.tex.replace(/#/g, "□")}`}
            aria-label={sym.name}
            // No quita el foco del campo de la ecuación: así se inserta donde estaba el cursor.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(sym)}
            dangerouslySetInnerHTML={{ __html: renderKatex(previewTex(sym.tex)) }}
          />
        ))}
        {symbols.length === 0 && <div className="muted sm pad">{q ? "Sin resultados" : "Aún no has usado símbolos"}</div>}
      </div>
    </div>
  );
}
