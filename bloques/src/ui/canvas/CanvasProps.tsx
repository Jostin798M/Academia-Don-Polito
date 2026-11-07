// Panel de propiedades del lienzo (como el de Excalidraw).

import { Selector } from "../Selector";
import { useState } from "react";
import { BG_QUICK, PALETTE, STROKE_QUICK, type Arrowhead, type El, type FillStyle, type FontFamily, type StrokeStyle, type StyleState } from "../../canvas/model";
import { themeColor } from "../../canvas/render";
import { Popover, type Anchor } from "../Popover";
import type { Tool } from "./CanvasBlock";
import { Icon as Iconos } from "../icons";

interface Props {
  tool: Tool;
  selection: El[];
  style: StyleState;
  dark: boolean;
  onChange: (patch: Partial<El> & Partial<StyleState>) => void;
  onLayer: (m: "front" | "back" | "forward" | "backward") => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onGroup: () => void;
  onUngroup: () => void;
  onLock: () => void;
  onClose?: () => void;
}

const Seg = <T extends string | number | null>({ value, options, onPick, label }: { value: T; options: { v: T; icon: React.ReactNode; title: string }[]; onPick: (v: T) => void; label: string }) => (
  <div className="cvp-row" role="radiogroup" aria-label={label}>
    {options.map((o) => (
      <button key={String(o.v)} role="radio" aria-checked={o.v === value} className={`cvp-btn${o.v === value ? " on" : ""}`} title={o.title} onClick={() => onPick(o.v)}>
        {o.icon}
      </button>
    ))}
  </div>
);

const Icon = ({ d, fill }: { d: string; fill?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
    <path d={d} />
  </svg>
);

function ColorRow({ label, value, quick, onPick, dark, allowTransparent }: { label: string; value: string; quick: string[]; onPick: (c: string) => void; dark: boolean; allowTransparent?: boolean }) {
  const [more, setMore] = useState<Anchor | null>(null);
  const [hex, setHex] = useState(value);
  const swatch = (c: string, big = false) => (
    <button
      key={c}
      className={`cvp-swatch${c === value ? " on" : ""}${c === "transparent" ? " transparent" : ""}${big ? " big" : ""}`}
      style={c === "transparent" ? undefined : { background: themeColor(c, dark) }}
      title={c === "transparent" ? "Transparente" : c}
      aria-label={c === "transparent" ? "Transparente" : c}
      onClick={() => onPick(c)}
    />
  );
  return (
    <div className="cvp-group">
      <div className="cvp-label">{label}</div>
      <div className="cvp-row">
        {quick.map((c) => swatch(c))}
        <span className="cvp-divider" />
        <button
          className="cvp-swatch current"
          style={value === "transparent" ? undefined : { background: themeColor(value, dark) }}
          title="Más colores"
          aria-label="Más colores"
          onClick={(e) => {
            setHex(value);
            setMore(e.currentTarget.getBoundingClientRect());
          }}
        />
      </div>
      {more && (
        <Popover anchor={more} onClose={() => setMore(null)} placement="right-start" width={232}>
          <div className="cvp-palette">
            {allowTransparent && <div className="cvp-row">{swatch("transparent", true)}</div>}
            <div className="cvp-grid">
              {Object.entries(PALETTE).map(([name, shades]) => (
                <div key={name} className="cvp-col" title={name}>
                  {shades.map((c) => swatch(c, true))}
                </div>
              ))}
            </div>
            <label className="cvp-hex">
              <span>Hex</span>
              <input
                value={hex}
                onChange={(e) => setHex(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && /^#[0-9a-f]{6}$/i.test(hex)) {
                    onPick(hex.toLowerCase());
                    setMore(null);
                  }
                }}
                spellCheck={false}
              />
            </label>
          </div>
        </Popover>
      )}
    </div>
  );
}

export function CanvasProps(p: Props) {
  const first = p.selection[0];
  const types = new Set(p.selection.length ? p.selection.map((e) => e.type) : [p.tool]);
  const has = (...t: string[]) => t.some((x) => types.has(x as never));
  const val = <K extends keyof StyleState>(k: K): StyleState[K] => ((first as unknown as Record<string, unknown> | undefined)?.[k] as StyleState[K]) ?? p.style[k];
  const shapes = has("rectangle", "diamond", "ellipse");
  const strokeable = has("rectangle", "diamond", "ellipse", "arrow", "line", "freedraw");
  const texty = has("text") || p.selection.some((e) => e.type !== "text") === false;
  const anyLocked = p.selection.some((e) => e.locked);

  return (
    <div className="cv-props" onPointerDown={(e) => e.stopPropagation()}>
      {p.onClose && (
        <button className="cvp-close" onClick={p.onClose} aria-label="Cerrar el panel de estilo" title="Cerrar">
          <Iconos.close className="ico" />
        </button>
      )}
      {(strokeable || has("text")) && <ColorRow label="Trazo" value={val("strokeColor")} quick={STROKE_QUICK} onPick={(c) => p.onChange({ strokeColor: c })} dark={p.dark} />}
      {shapes && <ColorRow label="Fondo" value={val("backgroundColor")} quick={BG_QUICK} onPick={(c) => p.onChange({ backgroundColor: c })} dark={p.dark} allowTransparent />}
      {shapes && val("backgroundColor") !== "transparent" && (
        <div className="cvp-group">
          <div className="cvp-label">Relleno</div>
          <Seg<FillStyle>
            label="Relleno"
            value={val("fillStyle")}
            onPick={(v) => p.onChange({ fillStyle: v })}
            options={[
              { v: "hachure", title: "Rayado", icon: <Icon d="M4 16L16 4M4 11L11 4M9 16L16 9" /> },
              { v: "cross-hatch", title: "Cruzado", icon: <Icon d="M4 16L16 4M4 11L11 4M9 16L16 9M4 4l12 12" /> },
              { v: "solid", title: "Sólido", icon: <Icon d="M4 4h12v12H4z" fill /> },
              { v: "zigzag", title: "Zigzag", icon: <Icon d="M4 8l3-3 3 3 3-3 3 3M4 15l3-3 3 3 3-3 3 3" /> },
            ]}
          />
        </div>
      )}
      {strokeable && (
        <>
          <div className="cvp-group">
            <div className="cvp-label">Grosor del trazo</div>
            <Seg<number>
              label="Grosor"
              value={val("strokeWidth")}
              onPick={(v) => p.onChange({ strokeWidth: v })}
              options={[
                { v: 1, title: "Fino", icon: <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden><path d="M3 10h14" stroke="currentColor" strokeWidth="1.2" /></svg> },
                { v: 2, title: "Grueso", icon: <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden><path d="M3 10h14" stroke="currentColor" strokeWidth="2.4" /></svg> },
                { v: 4, title: "Extra grueso", icon: <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden><path d="M3 10h14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg> },
              ]}
            />
          </div>
          {!has("freedraw") && (
            <div className="cvp-group">
              <div className="cvp-label">Estilo del trazo</div>
              <Seg<StrokeStyle>
                label="Estilo del trazo"
                value={val("strokeStyle")}
                onPick={(v) => p.onChange({ strokeStyle: v })}
                options={[
                  { v: "solid", title: "Continuo", icon: <Icon d="M3 10h14" /> },
                  { v: "dashed", title: "Discontinuo", icon: <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden><path d="M3 10h14" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 3" /></svg> },
                  { v: "dotted", title: "Punteado", icon: <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden><path d="M3 10h14" stroke="currentColor" strokeWidth="2" strokeDasharray="0.5 3.5" strokeLinecap="round" /></svg> },
                ]}
              />
            </div>
          )}
          {!has("freedraw") && (
            <div className="cvp-group">
              <div className="cvp-label">Trazado</div>
              <Seg<number>
                label="Trazado"
                value={val("roughness")}
                onPick={(v) => p.onChange({ roughness: v })}
                options={[
                  { v: 0, title: "Arquitecto (limpio)", icon: <Icon d="M3 13c3-5 5 3 8-2s4-3 6-3" /> },
                  { v: 1, title: "Artista", icon: <Icon d="M3 13c2-4 4 1 6-2s3-4 5-2 2 2 3 0M3.5 12.5c2-3.5 4 1 6-2" /> },
                  { v: 2, title: "Caricaturista", icon: <Icon d="M3 13c1-3 3 1 4-2s3-3 4-1 2 3 3 0 2-2 3-1M3 12c2-2 3 2 5-1M12 10c1 2 3 1 5-1" /> },
                ]}
              />
            </div>
          )}
        </>
      )}
      {has("rectangle", "diamond", "arrow", "line") && (
        <div className="cvp-group">
          <div className="cvp-label">{has("arrow", "line") && !shapes ? "Trazo de la línea" : "Bordes"}</div>
          <Seg<"sharp" | "round">
            label="Bordes"
            value={val("roundness")}
            onPick={(v) => p.onChange({ roundness: v })}
            options={[
              { v: "sharp", title: "Rectos", icon: <Icon d="M4 16V4h12" /> },
              { v: "round", title: "Redondeados", icon: <Icon d="M4 16V9a5 5 0 0 1 5-5h7" /> },
            ]}
          />
        </div>
      )}
      {has("arrow") && (
        <div className="cvp-group">
          <div className="cvp-label">Puntas de flecha</div>
          <div className="cvp-row">
            <Selector className="cvp-select" value={val("startArrowhead") ?? ""} onChange={(e) => p.onChange({ startArrowhead: (e.target.value || null) as Arrowhead })} aria-label="Punta inicial">
              <option value="">Inicio: ninguna</option>
              <option value="arrow">Inicio: flecha</option>
              <option value="triangle">Inicio: triángulo</option>
              <option value="bar">Inicio: barra</option>
              <option value="dot">Inicio: punto</option>
              <option value="diamond">Inicio: rombo</option>
            </Selector>
            <Selector className="cvp-select" value={val("endArrowhead") ?? ""} onChange={(e) => p.onChange({ endArrowhead: (e.target.value || null) as Arrowhead })} aria-label="Punta final">
              <option value="">Fin: ninguna</option>
              <option value="arrow">Fin: flecha</option>
              <option value="triangle">Fin: triángulo</option>
              <option value="bar">Fin: barra</option>
              <option value="dot">Fin: punto</option>
              <option value="diamond">Fin: rombo</option>
            </Selector>
          </div>
        </div>
      )}
      {(has("text") || texty) && (has("text") || p.tool === "text") && (
        <>
          <div className="cvp-group">
            <div className="cvp-label">Fuente</div>
            <Seg<FontFamily>
              label="Fuente"
              value={val("fontFamily")}
              onPick={(v) => p.onChange({ fontFamily: v })}
              options={[
                { v: 1, title: "Manuscrita", icon: <span style={{ fontFamily: "Kalam", fontSize: 15 }}>Aa</span> },
                { v: 2, title: "Normal", icon: <span style={{ fontFamily: "Inter", fontSize: 13 }}>Aa</span> },
                { v: 3, title: "Código", icon: <span style={{ fontFamily: "'JetBrains Mono'", fontSize: 12 }}>{"</>"}</span> },
              ]}
            />
          </div>
          <div className="cvp-group">
            <div className="cvp-label">Tamaño</div>
            <Seg<number>
              label="Tamaño de letra"
              value={val("fontSize")}
              onPick={(v) => p.onChange({ fontSize: v })}
              options={[
                { v: 16, title: "Pequeño", icon: "S" },
                { v: 20, title: "Mediano", icon: "M" },
                { v: 28, title: "Grande", icon: "L" },
                { v: 36, title: "Muy grande", icon: "XL" },
              ]}
            />
          </div>
          <div className="cvp-group">
            <div className="cvp-label">Alineación</div>
            <Seg<"left" | "center" | "right">
              label="Alineación"
              value={val("textAlign")}
              onPick={(v) => p.onChange({ textAlign: v })}
              options={[
                { v: "left", title: "Izquierda", icon: <Icon d="M3 5h14M3 10h9M3 15h12" /> },
                { v: "center", title: "Centro", icon: <Icon d="M3 5h14M5.5 10h9M4 15h12" /> },
                { v: "right", title: "Derecha", icon: <Icon d="M3 5h14M8 10h9M5 15h12" /> },
              ]}
            />
          </div>
        </>
      )}
      <div className="cvp-group">
        <div className="cvp-label">Opacidad</div>
        <input className="cvp-range" type="range" min={0} max={100} step={10} value={val("opacity")} onChange={(e) => p.onChange({ opacity: Number(e.target.value) })} aria-label="Opacidad" />
      </div>
      {p.selection.length > 0 && (
        <>
          <div className="cvp-group">
            <div className="cvp-label">Capas</div>
            <div className="cvp-row">
              <button className="cvp-btn" title="Enviar al fondo (Ctrl Mayús [)" onClick={() => p.onLayer("back")}><Icon d="M10 4v9M6 9l4 4 4-4M4 16h12" /></button>
              <button className="cvp-btn" title="Enviar atrás (Ctrl [)" onClick={() => p.onLayer("backward")}><Icon d="M10 5v10M6 11l4 4 4-4" /></button>
              <button className="cvp-btn" title="Traer adelante (Ctrl ])" onClick={() => p.onLayer("forward")}><Icon d="M10 15V5M6 9l4-4 4 4" /></button>
              <button className="cvp-btn" title="Traer al frente (Ctrl Mayús ])" onClick={() => p.onLayer("front")}><Icon d="M10 16V7M6 11l4-4 4 4M4 4h12" /></button>
            </div>
          </div>
          <div className="cvp-group">
            <div className="cvp-label">Acciones</div>
            <div className="cvp-row">
              <button className="cvp-btn" title="Duplicar (Ctrl D)" onClick={p.onDuplicate}><Icon d="M7 7h9v9H7zM4 13V4h9" /></button>
              <button className="cvp-btn" title="Eliminar (Supr)" onClick={p.onDelete}><Icon d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6" /></button>
              {p.selection.length > 1 && <button className="cvp-btn" title="Agrupar (Ctrl G)" onClick={p.onGroup}><Icon d="M3 3h4M3 3v4M17 3h-4M17 3v4M3 17h4M3 17v-4M17 17h-4M17 17v-4M7 7h6v6H7z" /></button>}
              {p.selection.some((e) => e.groupIds.length) && <button className="cvp-btn" title="Desagrupar (Ctrl Mayús G)" onClick={p.onUngroup}><Icon d="M3 3h5v5H3zM12 12h5v5h-5z" /></button>}
              <button className={`cvp-btn${anyLocked ? " on" : ""}`} title={anyLocked ? "Desbloquear" : "Bloquear"} onClick={p.onLock}><Icon d={anyLocked ? "M5 9h10v8H5zM7 9V6.5a3 3 0 0 1 6 0V9" : "M5 9h10v8H5zM7 9V6.5a3 3 0 0 1 5.8-1"} /></button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
