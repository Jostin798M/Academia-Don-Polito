// Gestor y editor de reglas de formato condicional.

import { Selector } from "../Selector";
import { useState } from "react";
import { shortId } from "../../core/ids";
import type { ID } from "../../core/types";
import { deleteRule, moveRule, saveRule } from "../../sheet/actions";
import {
  CELL_OP_LABEL,
  DATE_LABEL,
  describeRule,
  ICON_SETS,
  RULE_LABEL,
  SCALE_LABEL,
  scaleGradient,
  STYLE_PRESETS,
  type CFCellOp,
  type CFDatePeriod,
  type CFIconSet,
  type CFRule,
  type CFScale,
  type CFStyle,
} from "../../sheet/conditional";
import { BASE_COLORS } from "../editor/commands";
import { Icon } from "../icons";
import { Popover, type Anchor } from "../Popover";
import { useIsDark } from "./Charts";

type RuleType = CFRule["type"];

/** Plantilla inicial de cada tipo. */
function blank(type: RuleType, range: string): CFRule {
  const base = { id: shortId(), range, style: { bg: "red", color: "red" } as CFStyle };
  switch (type) {
    case "cell":
      return { ...base, type, op: "gt", v1: "0" };
    case "text":
      return { ...base, type, op: "contains", text: "" };
    case "date":
      return { ...base, type, period: "today" };
    case "dup":
      return { ...base, type, mode: "duplicate", style: { bg: "yellow", color: "brown" } };
    case "top":
      return { ...base, type, n: 10, style: { bg: "green", color: "green" } };
    case "average":
      return { ...base, type, mode: "above", style: { bg: "green", color: "green" } };
    case "blank":
      return { ...base, type, mode: "blank", style: { bg: "gray" } };
    case "formula":
      return { ...base, type, formula: "=$A1>0", style: { bg: "blue" } };
    case "bar":
      return { id: base.id, range, type, color: "blue" };
    case "scale":
      return { id: base.id, range, type, scale: "blue" };
    case "icons":
      return { id: base.id, range, type, set: "arrows" };
  }
}

const VISUAL: RuleType[] = ["bar", "scale", "icons"];

/** Muestra del estilo: una celda de ejemplo con las clases de color de Bloques. */
export function StyleSwatch({ rule }: { rule: CFRule }) {
  const dark = useIsDark();
  if (rule.type === "bar") return <span className="cf-swatch"><span className="cf-swatch-bar" style={{ width: "70%" }} /></span>;
  if (rule.type === "scale") return <span className="cf-swatch" style={{ background: scaleGradient(rule.scale, dark ? "dark" : "light") }} />;
  if (rule.type === "icons") {
    const icons = ICON_SETS[rule.set].icons;
    return (
      <span className="cf-swatch icons">
        {icons.slice(0, 3).map((i) => (
          <span key={i.label} style={{ color: i.color }}>{i.glyph.length > 1 ? "★" : i.glyph}</span>
        ))}
      </span>
    );
  }
  const s = rule.style ?? {};
  return (
    <span className={`cf-swatch text${s.bg ? ` bg-${s.bg}` : ""}${s.color ? ` c-${s.color}` : ""}`} style={{ fontWeight: s.b ? 700 : undefined, fontStyle: s.i ? "italic" : undefined, textDecoration: s.s ? "line-through" : undefined }}>
      AaBb
    </span>
  );
}

function StyleEditor({ style, onChange }: { style: CFStyle; onChange: (s: CFStyle) => void }) {
  const isPreset = (p: CFStyle) => JSON.stringify(p) === JSON.stringify(style);
  return (
    <div className="cf-style">
      <div className="cf-label">Con este formato</div>
      <div className="cf-presets">
        {STYLE_PRESETS.map((p) => (
          <button key={p.label} className={`cf-preset${isPreset(p.style) ? " on" : ""}`} onClick={() => onChange(p.style)} title={p.label}>
            <span className={`cf-swatch text${p.style.bg ? ` bg-${p.style.bg}` : ""}${p.style.color ? ` c-${p.style.color}` : ""}`} style={{ fontWeight: p.style.b ? 700 : undefined }}>
              AaBb
            </span>
            <span className="cf-preset-label">{p.label}</span>
          </button>
        ))}
      </div>
      <div className="cf-custom">
        <label>
          <span>Relleno</span>
          <Selector value={style.bg ?? ""} onChange={(e) => onChange({ ...style, bg: e.target.value || undefined })}>
            <option value="">Ninguno</option>
            {BASE_COLORS.filter(([c]) => c !== "default").map(([c, l]) => (
              <option key={c} value={c}>{l}</option>
            ))}
          </Selector>
        </label>
        <label>
          <span>Texto</span>
          <Selector value={style.color ?? ""} onChange={(e) => onChange({ ...style, color: e.target.value || undefined })}>
            <option value="">Sin cambio</option>
            {BASE_COLORS.filter(([c]) => c !== "default").map(([c, l]) => (
              <option key={c} value={c}>{l}</option>
            ))}
          </Selector>
        </label>
        <div className="row gap-xs">
          {(["b", "i", "s"] as const).map((k) => (
            <button key={k} className={`tb-btn${style[k] ? " on" : ""}`} onClick={() => onChange({ ...style, [k]: !style[k] || undefined })} aria-pressed={!!style[k]}>
              {k === "b" ? <b>B</b> : k === "i" ? <i>i</i> : <s>S</s>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function RuleEditor({ initial, onSave, onCancel }: { initial: CFRule; onSave: (r: CFRule) => void; onCancel: () => void }) {
  const [rule, setRule] = useState<CFRule>(initial);
  const dark = useIsDark();
  const set = (patch: Partial<CFRule>) => setRule((r) => ({ ...r, ...patch }) as CFRule);
  const changeType = (t: RuleType) => setRule((r) => ({ ...blank(t, r.range), id: r.id }));
  return (
    <div className="cf-editor">
      <div className="cf-label">Tipo de regla</div>
      <div className="cf-types">
        {(Object.keys(RULE_LABEL) as RuleType[]).map((t) => (
          <button key={t} className={`chip${rule.type === t ? " on" : ""}`} onClick={() => changeType(t)}>
            {RULE_LABEL[t]}
          </button>
        ))}
      </div>
      <label className="cf-field">
        <span>Se aplica a</span>
        <input value={rule.range} onChange={(e) => set({ range: e.target.value.toUpperCase().replace(/\s/g, "") })} spellCheck={false} />
      </label>
      <div className="cf-params">
        {rule.type === "cell" && (
          <>
            <span>Dar formato si el valor es</span>
            <Selector value={rule.op} onChange={(e) => set({ op: e.target.value as CFCellOp })}>
              {Object.entries(CELL_OP_LABEL).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </Selector>
            <input value={rule.v1} onChange={(e) => set({ v1: e.target.value })} placeholder="valor o =B1" />
            {(rule.op === "between" || rule.op === "notBetween") && (
              <>
                <span>y</span>
                <input value={rule.v2 ?? ""} onChange={(e) => set({ v2: e.target.value })} placeholder="valor" />
              </>
            )}
          </>
        )}
        {rule.type === "text" && (
          <>
            <span>Texto que</span>
            <Selector value={rule.op} onChange={(e) => set({ op: e.target.value as typeof rule.op })}>
              <option value="contains">contiene</option>
              <option value="notContains">no contiene</option>
              <option value="begins">empieza por</option>
              <option value="ends">termina en</option>
            </Selector>
            <input value={rule.text} onChange={(e) => set({ text: e.target.value })} placeholder="texto" autoFocus />
          </>
        )}
        {rule.type === "date" && (
          <>
            <span>Fechas</span>
            <Selector value={rule.period} onChange={(e) => set({ period: e.target.value as CFDatePeriod })}>
              {Object.entries(DATE_LABEL).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </Selector>
          </>
        )}
        {rule.type === "dup" && (
          <Selector value={rule.mode} onChange={(e) => set({ mode: e.target.value as "duplicate" | "unique" })}>
            <option value="duplicate">Valores duplicados</option>
            <option value="unique">Valores únicos</option>
          </Selector>
        )}
        {rule.type === "top" && (
          <>
            <Selector value={rule.bottom ? "bottom" : "top"} onChange={(e) => set({ bottom: e.target.value === "bottom" })}>
              <option value="top">Superiores</option>
              <option value="bottom">Inferiores</option>
            </Selector>
            <input type="number" min={1} value={rule.n} onChange={(e) => set({ n: Math.max(1, Number(e.target.value) || 1) })} style={{ width: 70 }} />
            <label className="cb-check">
              <input type="checkbox" checked={!!rule.percent} onChange={(e) => set({ percent: e.target.checked })} /> %
            </label>
          </>
        )}
        {rule.type === "average" && (
          <Selector value={rule.mode} onChange={(e) => set({ mode: e.target.value as typeof rule.mode })}>
            <option value="above">Por encima del promedio</option>
            <option value="below">Por debajo del promedio</option>
            <option value="aboveEq">Igual o por encima</option>
            <option value="belowEq">Igual o por debajo</option>
          </Selector>
        )}
        {rule.type === "blank" && (
          <Selector value={rule.mode} onChange={(e) => set({ mode: e.target.value as typeof rule.mode })}>
            <option value="blank">Celdas vacías</option>
            <option value="notBlank">Celdas no vacías</option>
            <option value="error">Celdas con error</option>
            <option value="noError">Celdas sin error</option>
          </Selector>
        )}
        {rule.type === "formula" && (
          <>
            <input className="mono" value={rule.formula} onChange={(e) => set({ formula: e.target.value })} placeholder="=$C2>100" style={{ flex: 1 }} />
            <span className="muted sm cf-hint">Se evalúa para cada celda desde la esquina superior izquierda del rango: usa $ para fijar columnas o filas (=$C2 colorea filas enteras).</span>
          </>
        )}
        {rule.type === "bar" && (
          <div className="row gap-xs">
            {(["blue", "green", "orange", "violet"] as const).map((c) => (
              <button key={c} className={`cf-color-btn${(rule.color ?? "blue") === c ? " on" : ""}`} onClick={() => set({ color: c })} aria-label={c}>
                <span className={`cf-bar-sample bar-${c}`} />
              </button>
            ))}
          </div>
        )}
        {rule.type === "scale" && (
          <div className="cf-scales">
            {(Object.keys(SCALE_LABEL) as CFScale[]).map((s) => (
              <button key={s} className={`cf-scale${rule.scale === s ? " on" : ""}`} onClick={() => set({ scale: s })}>
                <span className="cf-scale-bar" style={{ background: scaleGradient(s, dark ? "dark" : "light") }} />
                <span>{SCALE_LABEL[s]}</span>
              </button>
            ))}
          </div>
        )}
        {rule.type === "icons" && (
          <div className="cf-scales">
            {(Object.keys(ICON_SETS) as CFIconSet[]).map((s) => (
              <button key={s} className={`cf-scale${rule.set === s ? " on" : ""}`} onClick={() => set({ set: s })}>
                <span className="cf-icons">
                  {ICON_SETS[s].icons.map((i) => (
                    <span key={i.label} style={{ color: i.color }}>{i.glyph}</span>
                  ))}
                </span>
                <span>{ICON_SETS[s].label}</span>
              </button>
            ))}
            <label className="cb-check">
              <input type="checkbox" checked={!!rule.reverse} onChange={(e) => set({ reverse: e.target.checked })} /> Invertir orden
            </label>
            <label className="cb-check">
              <input type="checkbox" checked={!!rule.iconOnly} onChange={(e) => set({ iconOnly: e.target.checked })} /> Mostrar solo el icono
            </label>
          </div>
        )}
      </div>
      {!VISUAL.includes(rule.type) && <StyleEditor style={rule.style ?? {}} onChange={(style) => set({ style })} />}
      {!VISUAL.includes(rule.type) && (
        <label className="cb-check">
          <input type="checkbox" checked={!!rule.stopIfTrue} onChange={(e) => set({ stopIfTrue: e.target.checked })} /> Detener si es verdadero (no aplicar las reglas de debajo)
        </label>
      )}
      <div className="row gap end">
        <button className="btn" onClick={onCancel}>Cancelar</button>
        <button className="btn primary" onClick={() => onSave(rule)}>Guardar regla</button>
      </div>
    </div>
  );
}

export function ConditionalManager({ anchor, blockId, rules, selection, onClose }: { anchor: Anchor; blockId: ID; rules: CFRule[]; selection: string; onClose: () => void }) {
  const [editing, setEditing] = useState<CFRule | null>(null);
  return (
    <Popover anchor={anchor} onClose={onClose} width={480}>
      <div className="cf-manager">
        {editing ? (
          <RuleEditor
            initial={editing}
            onCancel={() => setEditing(null)}
            onSave={(r) => {
              saveRule(blockId, r);
              setEditing(null);
            }}
          />
        ) : (
          <>
            <div className="cf-head">
              <strong>Formato condicional</strong>
              <span className="spacer" />
              <button className="btn primary sm" onClick={() => setEditing(blank("cell", selection))}>
                <Icon.plus /> Nueva regla
              </button>
            </div>
            <div className="cf-quick">
              <span className="cf-label">Rápido para {selection}</span>
              <div className="cf-quick-row">
                <button className="chip" onClick={() => saveRule(blockId, blank("bar", selection))}>Barras de datos</button>
                <button className="chip" onClick={() => saveRule(blockId, blank("scale", selection))}>Escala de color</button>
                <button className="chip" onClick={() => saveRule(blockId, blank("icons", selection))}>Iconos</button>
                <button className="chip" onClick={() => setEditing(blank("cell", selection))}>Mayor que…</button>
                <button className="chip" onClick={() => setEditing(blank("text", selection))}>El texto contiene…</button>
                <button className="chip" onClick={() => saveRule(blockId, blank("dup", selection))}>Duplicados</button>
                <button className="chip" onClick={() => saveRule(blockId, { ...blank("top", selection), n: 3 } as CFRule)}>3 superiores</button>
              </div>
            </div>
            <div className="cf-list">
              {rules.length === 0 && <div className="menu-empty">Esta hoja no tiene reglas. Las reglas de arriba tienen prioridad.</div>}
              {rules.map((r, i) => (
                <div key={r.id} className="cf-rule">
                  <StyleSwatch rule={r} />
                  <div className="cf-rule-text">
                    <span>{describeRule(r)}</span>
                    <span className="muted sm">
                      {r.range}
                      {r.stopIfTrue ? " · detiene" : ""}
                    </span>
                  </div>
                  <button className="btn ghost xs icon-only" disabled={i === 0} onClick={() => moveRule(blockId, r.id, -1)} aria-label="Subir prioridad"><Icon.arrowUp className="ico" /></button>
                  <button className="btn ghost xs icon-only" disabled={i === rules.length - 1} onClick={() => moveRule(blockId, r.id, 1)} aria-label="Bajar prioridad"><Icon.arrowDown className="ico" /></button>
                  <button className="btn ghost xs icon-only" onClick={() => setEditing(r)} aria-label="Editar regla"><Icon.settings size={13} /></button>
                  <button className="btn ghost xs icon-only" onClick={() => deleteRule(blockId, r.id)} aria-label="Eliminar regla"><Icon.trash size={13} /></button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Popover>
  );
}
