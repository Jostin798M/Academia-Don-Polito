// Generador: páginas de Bloques → código Typst (docs/PDF-EXPORT.md §5).
// Todo se emite en "modo código": el texto del usuario solo aparece dentro de
// literales de cadena escapados con q(), así nunca puede interpretarse como Typst.

import * as A from "../core/actions";
import { aggregate, displayValue, formatDateValue, formatNumber, groupRows, parseDateValue, queryView, type DateValue } from "../core/query";
import { plain } from "../core/richtext";
import { store } from "../core/store";
import type { Block, Collection, CollectionView, ID, Mark, RichText, SelectOption } from "../core/types";
import { GRADIENTS } from "../ui/cover";
import { viewProps } from "../ui/database/ViewBar";
import { readPref } from "../ui/state";
import { PAPER, MARGINS, type PdfOptions } from "./options";
import { computeSheetWithEngine, usedArea, type SheetData } from "../sheet/engine";
import { computeConditional } from "../sheet/conditional";
import { sceneToSVG } from "../canvas/render";
import { columnRatios } from "../core/columns";
import { slashToFrac } from "../core/fractions";
import { parse as parseDS, type DSData } from "../ds/model";
import { renderDS } from "../ds/render";
import { numericGroups, type StatData } from "../stats/model";
import { renderStat } from "../stats/render";
import { summary as statSummary } from "../stats/stats";
import { SUMMARY_ROWS, describeGroup } from "../stats/describe";
import { LIGHT as CHART_LIGHT } from "../sheet/chart";
import type { CanvasData } from "../canvas/model";
import { addr as sheetAddr } from "../sheet/address";
import { formatValue } from "../sheet/format";
import { extractChartData, LIGHT, renderChart } from "../sheet/chart";
import { isError as isSheetError } from "../sheet/values";

export interface ImageRequest {
  id: string;
  src: string;
}
export interface MathRequest {
  id: string;
  tex: string;
  display: boolean;
}
export interface Generated {
  main: string;
  config: Record<string, unknown>;
  images: ImageRequest[];
  math: MathRequest[];
  pageCount: number;
  title: string;
}

/** Literal de cadena Typst. */
export function q(s: string): string {
  return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r/g, "").replace(/\n/g, "\\n").replace(/\t/g, "    ") + '"';
}

/** Array de Typst. Con un solo elemento hace falta la coma final: ("x") es una cadena, ("x",) un array. */
export const arr = (items: string[]) => `(${items.join(", ")}${items.length === 1 ? "," : ""})`;

const COLORS = new Set(["gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]);
const safeLabel = (id: ID) => "p-" + id.replace(/[^A-Za-z0-9_-]/g, "_");
const safeUrl = (u: string) => (/^(https?:|mailto:|tel:)/i.test(u.trim()) ? u.trim() : /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u.trim()) ? "https://" + u.trim() : null);

/** Separa color de texto y de fondo de un valor de color de Bloques. */
function colorArgs(c: string | undefined): string {
  if (!c || c === "default") return "";
  if (c.endsWith("_background")) {
    const base = c.replace("_background", "");
    return COLORS.has(base) ? `, bg: ${q(base)}` : "";
  }
  return COLORS.has(c) ? `, color: ${q(c)}` : "";
}

const CODE_LANG: Record<string, string> = {
  plain: "",
  shell: "bash",
  objectivec: "objc",
  vbnet: "vb",
  csharp: "cs",
  cpp: "cpp",
  markdown: "md",
};

/** Las palabras muy largas (URLs, hashes) en código se pueden partir: se insertan espacios de ancho cero. */
function breakableCode(src: string): string {
  return src.replace(/\S{48,}/g, (tok) => tok.replace(/(.{24})/g, "$1​"));
}

export class TypstGenerator {
  private images: ImageRequest[] = [];
  private math: MathRequest[] = [];
  private imageIds = new Map<string, string>();
  private included = new Set<ID>();
  private usableWidth: number;
  private usableWidthFlipped: number;
  private size: number;

  constructor(private opts: PdfOptions) {
    const [w, h] = PAPER[opts.paper];
    const m = MARGINS[opts.margins];
    const pw = opts.landscape ? h : w;
    const ph = opts.landscape ? w : h;
    this.usableWidth = pw - 2 * m.x;
    this.usableWidthFlipped = ph - 2 * m.x;
    this.size = this.baseSize() * opts.scale;
  }

  private baseSize() {
    const font = this.fontKind();
    return font === "serif" ? 11.2 : font === "mono" ? 9.6 : 10.2;
  }

  private fontKind(page?: Block): "sans" | "serif" | "mono" {
    if (this.opts.font !== "page") return this.opts.font;
    const f = page?.format.page_font ?? this.rootFont;
    return f === "serif" ? "serif" : f === "mono" ? "mono" : "sans";
  }
  private rootFont: "default" | "serif" | "mono" = "default";

  private image(src: string): string {
    let id = this.imageIds.get(src);
    if (!id) {
      id = `i${this.imageIds.size + 1}`;
      this.imageIds.set(src, id);
      this.images.push({ id, src });
    }
    return id;
  }

  private equation(tex: string, display: boolean): string {
    const id = `e${this.math.length + 1}`;
    // Igual que en pantalla: «a/b» como fracción.
    this.math.push({ id, tex: slashToFrac(tex), display });
    return id;
  }

  // -------------------------------------------------------------------------
  // Texto enriquecido
  // -------------------------------------------------------------------------

  rich(rt: RichText | undefined): string {
    const parts: string[] = [];
    for (const seg of rt ?? []) {
      const text = seg[0];
      const marks = (seg[1] as Mark[] | undefined) ?? [];
      const p = marks.find((m) => m[0] === "p") as ["p", ID] | undefined;
      const d = marks.find((m) => m[0] === "d") as ["d", string] | undefined;
      const e = marks.find((m) => m[0] === "e") as ["e", string] | undefined;
      let expr: string;
      if (p) {
        const target = A.getBlock(p[1]);
        const label = `${A.pageIcon(target) ?? "📄"} ${A.pageTitle(target) || "Sin título"}`;
        expr = this.included.has(p[1]) ? `mention(link(label(${q(safeLabel(p[1]))}), ${q(label)}))` : `mention(${q(label)})`;
      } else if (d) {
        expr = `mention(${q("@" + formatDateValue({ start: d[1] }))})`;
      } else if (e) {
        expr = `eq-inline(${q(this.equation(e[1], false))})`;
      } else {
        const lines = text.split("\n");
        expr = lines.length > 1 ? `(${lines.map((l) => q(l)).join(", linebreak(), ")}).join()` : q(text);
        if (marks.some((m) => m[0] === "c")) expr = `raw(${q(text)})`;
        if (marks.some((m) => m[0] === "b")) expr = `strong(${expr})`;
        if (marks.some((m) => m[0] === "i")) expr = `emph(${expr})`;
        if (marks.some((m) => m[0] === "_")) expr = `underline(${expr})`;
        if (marks.some((m) => m[0] === "s")) expr = `strike(${expr})`;
      }
      const h = marks.find((m) => m[0] === "h") as ["h", string] | undefined;
      if (h) {
        const base = h[1].replace("_background", "");
        if (COLORS.has(base)) expr = h[1].endsWith("_background") ? `marked(${q(base)}, ${expr})` : `colored(${q(base)}, ${expr})`;
      }
      const a = marks.find((m) => m[0] === "a") as ["a", string] | undefined;
      const url = a && safeUrl(a[1]);
      if (url) expr = `link(${q(url)}, ${expr})`;
      parts.push(expr);
    }
    if (parts.length === 0) return "[]";
    return parts.length === 1 ? parts[0] : `(${parts.join(", ")}).join()`;
  }

  // -------------------------------------------------------------------------
  // Bloques
  // -------------------------------------------------------------------------

  private alive(ids: ID[]): Block[] {
    return ids.map((id) => A.getBlock(id)).filter((b): b is Block => !!b && b.alive);
  }

  /** Contenido de los hijos de un bloque como expresión (o "none"). */
  private children(b: Block, depth: number): string {
    if (b.type === "page" || b.content.length === 0) return "none";
    const showClosed = this.opts.expandToggles || b.type !== "toggle" || b.format.toggle_open;
    if (!showClosed) return "none";
    const inner = this.blocks(b.content, depth + 1);
    return inner.length ? `{ ${inner.join("; parbreak(); ")} }` : "none";
  }

  blocks(ids: ID[], depth = 0): string[] {
    const out: string[] = [];
    const list = this.alive(ids);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      // Listas: los elementos consecutivos del mismo tipo forman una sola lista.
      if (b.type === "bulleted_list" || b.type === "numbered_list") {
        const items: string[] = [];
        let j = i;
        while (j < list.length && list[j].type === b.type) {
          const it = list[j];
          const kids = this.children(it, depth);
          const body = `para(${this.rich(it.properties.title)}${colorArgs(it.format.block_color)})`;
          items.push(kids === "none" ? body : `{ ${body}; ${kids} }`);
          j++;
        }
        const fn = b.type === "bulleted_list" ? `list(marker: (${q("•")}, ${q("◦")}, ${q("▪")}),` : `enum(numbering: ${q(["1.", "a.", "i."][depth % 3])},`;
        out.push(`${fn} ${items.join(", ")})`);
        i = j - 1;
        continue;
      }
      const e = this.block(b, depth);
      if (e) out.push(e);
    }
    return out;
  }

  private block(b: Block, depth: number): string | null {
    const title = this.rich(b.properties.title);
    const col = colorArgs(b.format.block_color);
    switch (b.type) {
      case "text":
        if (rtEmpty(b.properties.title) && b.content.length === 0) return "v(0.4em, weak: true)";
        return this.withChildren(`para(${title}${col})`, b, depth);
      case "header":
      case "sub_header":
      case "sub_sub_header": {
        const level = b.type === "header" ? 1 : b.type === "sub_header" ? 2 : 3;
        return this.withChildren(`hd(${level}, ${title}${col})`, b, depth);
      }
      case "to_do":
        return `todo(${b.properties.checked ? "true" : "false"}, ${title}, children: ${this.children(b, depth)})`;
      case "toggle":
        return `toggle(${title}, children: ${this.children(b, depth)})`;
      case "quote": {
        const kids = this.children(b, depth);
        return `quote-block(${kids === "none" ? title : `{ ${title}; parbreak(); ${kids} }`})`;
      }
      case "callout": {
        const kids = this.children(b, depth);
        const long = plain(b.properties.title).length > 700 || b.content.length > 5;
        const bg = b.format.block_color?.endsWith("_background") ? b.format.block_color.replace("_background", "") : "gray";
        return `callout(${q(b.format.callout_icon ?? "💡")}, ${kids === "none" ? title : `{ ${title}; parbreak(); ${kids} }`}, bg: ${q(COLORS.has(bg) ? bg : "gray")}, breakable: ${long})`;
      }
      case "code": {
        const lang = b.format.code_language ?? "plain";
        const mapped = CODE_LANG[lang] ?? lang;
        return `code-block(${q(breakableCode(plain(b.properties.title)))}, lang: ${mapped ? q(mapped) : "none"}${lang === "pseudocode" ? `, label: ${q("PSEUDOCÓDIGO")}` : ""})`;
      }
      case "equation": {
        const tex = plain(b.properties.title).trim();
        return tex ? `eq-block(${q(this.equation(tex, true))})` : null;
      }
      case "divider":
        return this.opts.dividerBreaks ? "pagebreak(weak: true)" : "divider()";
      case "image": {
        const src = b.format.display_source;
        if (!src) return null;
        const w = b.format.block_width ? `${Math.round(b.format.block_width * 0.75)}pt` : "none";
        return `img-asset(${q(this.image(src))}, width: ${w})`;
      }
      case "bookmark":
      case "video": {
        const src = b.format.display_source;
        const url = src && safeUrl(src);
        if (!url) return null;
        let host = url;
        try {
          host = new URL(url).hostname;
        } catch {
          /* se usa la URL completa */
        }
        return `bookmark(${q(url)}, ${q((b.type === "video" ? "▶ " : "") + host)})`;
      }
      case "page":
      case "collection_view_page":
      case "alias": {
        const target = b.type === "alias" ? A.getBlock(b.format.alias_pointer) : b;
        if (!target || !target.alive) return null;
        const label = `${A.pageIcon(target) ?? "📄"} ${A.pageTitle(target) || "Sin título"}`;
        const body = this.included.has(target.id) ? `link(label(${q(safeLabel(target.id))}), ${q(label)})` : q(label);
        return `page-link(${body})`;
      }
      case "table_of_contents":
        return "toc()";
      case "collection_view":
        return this.database(b, true);
      case "sheet":
        return this.sheet(b);
      case "stat_chart": {
        // Gráfico vectorial (tema claro) y, si está activado, el resumen como tabla.
        const st = b.properties.stat as StatData | undefined;
        if (!st) return null;
        const res = renderStat(st, CHART_LIGHT);
        if (res.empty) return null;
        const id = this.image("data:image/svg+xml;charset=utf-8," + encodeURIComponent(res.svg));
        const parts = [`svg-figure(${q(id)}, ${Math.round(res.width * 0.75)}pt)`];
        if (st.title?.trim()) parts.unshift(`block(below: 0.4em, sticky: true, text(weight: 600, ${q(st.title.trim())}))`);
        const groups = numericGroups(st.table).map((g) => ({ name: g.name, s: statSummary(g.values) })).filter((g) => g.s);
        const dist = ["histogram", "box", "violin", "dot", "stem", "qq", "ogive"].includes(st.kind);
        if (st.opts.summary && dist && groups.length) {
          const header = arr(["", ...groups.map((g) => g.name)].map(q));
          const rows = arr(SUMMARY_ROWS.map(([label, f]) => arr([q(label), ...groups.map((g) => q(f(g.s!)))])));
          parts.push(`db-table(${header}, ${rows}, aligns: ${arr(["left", ...groups.map(() => "right")])}, size: 0.86)`);
          parts.push(`block(below: 1em, text(size: 0.88em, fill: muted, ${q(groups.map((g) => describeGroup(g.name, g.s!)).join(" "))}))`);
        }
        return `{ ${parts.join("; ")} }`;
      }
      case "data_structure": {
        // Vectorial y en tema claro, como los gráficos y el lienzo.
        const ds = b.properties.ds as DSData | undefined;
        const res = ds && parseDS(ds).data;
        if (!res) return null;
        const svg = renderDS(res, { dark: false });
        const id = this.image("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.svg));
        // 1 px de pantalla ≈ 0,75 pt: el dibujo sale del mismo tamaño que en la página.
        return `svg-figure(${q(id)}, ${Math.round(svg.width * 0.75)}pt)`;
      }
      case "column_list": {
        const cols = this.alive(b.content).filter((c) => c.type === "column");
        if (!cols.length) return null;
        const ratios = columnRatios(b);
        const cells = cols.map((c) => {
          const inner = this.blocks(c.content, depth);
          return inner.length ? `{ ${inner.join("; parbreak(); ")} }` : "[]";
        });
        return `columns-block(${arr(ratios.map((r) => r.toFixed(4)))}, ${arr(cells)})`;
      }
      case "canvas": {
        // El lienzo va como SVG vectorial (tema claro, apto para papel).
        const res = sceneToSVG(b.properties.canvas as CanvasData, { dark: false, padding: 16 });
        if (!res) return null;
        const id = this.image("data:image/svg+xml;charset=utf-8," + encodeURIComponent(res.svg));
        return `chart-block(none, ${q(id)})`;
      }
    }
    return null;
  }

  private withChildren(expr: string, b: Block, depth: number): string {
    const kids = this.children(b, depth);
    return kids === "none" ? expr : `{ ${expr}; nested(${kids}) }`;
  }

  // -------------------------------------------------------------------------
  // Bases de datos
  // -------------------------------------------------------------------------

  private cell(row: Block, c: Collection, propId: string): string {
    const s = c.schema[propId];
    const raw = row.properties[propId];
    const opt = (id: unknown) => s.options?.find((o) => o.id === id) as SelectOption | undefined;
    switch (s.type) {
      case "title": {
        const icon = row.format.page_icon;
        const t = rtEmpty(row.properties.title) ? `text(fill: muted, ${q("Sin título")})` : this.rich(row.properties.title);
        const linked = this.included.has(row.id) ? `link(label(${q(safeLabel(row.id))}), ${t})` : t;
        return `strong(${icon ? `${arr([q(icon + " "), linked])}.join()` : linked})`;
      }
      case "text":
        return this.rich(raw as RichText);
      case "select": {
        const o = opt(raw);
        return o ? `tag(${q(o.value)}, ${q(o.color)})` : "[]";
      }
      case "status": {
        const o = opt(raw);
        return o ? `status(${q(o.value)}, ${q(o.color)})` : "[]";
      }
      case "multi_select": {
        const tags = ((raw as string[]) ?? []).map(opt).filter((o): o is SelectOption => !!o);
        return tags.length ? `${arr(tags.map((o) => `tag(${q(o.value)}, ${q(o.color)})`))}.join(h(3pt))` : "[]";
      }
      case "checkbox":
        return raw === true ? q("☑") : `text(fill: muted, ${q("☐")})`;
      case "number":
        return typeof raw === "number" ? q(formatNumber(raw, s.number_format)) : "[]";
      case "url": {
        const u = typeof raw === "string" ? safeUrl(raw) : null;
        return u ? `link(${q(u)}, ${q(raw as string)})` : "[]";
      }
      default:
        return q(displayValue(row, c, propId));
    }
  }

  private cellLength(row: Block, c: Collection, propId: string): number {
    const s = c.schema[propId];
    if (s.type === "checkbox") return 2;
    if (s.type === "multi_select") return ((row.properties[propId] as string[]) ?? []).reduce((n, id) => n + (s.options?.find((o) => o.id === id)?.value.length ?? 0) + 3, 0);
    return displayValue(row, c, propId).length + (s.type === "select" || s.type === "status" ? 3 : 0);
  }

  database(b: Block, inline: boolean): string {
    const c = store.get("collection", b.collection_id);
    if (!c) return "none";
    const views = (b.view_ids ?? []).map((id) => store.get("collection_view", id)).filter((x): x is CollectionView => !!x && x.alive);
    const preferred = readPref<string | null>(`view:${b.id}`, null);
    const v = views.find((x) => x.id === preferred) ?? views[0];
    if (!v) return "none";
    let rows = queryView(c, v);
    if (v.type === "calendar" && v.query.calendar_by) {
      const p = v.query.calendar_by;
      const key = (r: Block) => {
        const d = r.properties[p] as DateValue | undefined;
        return d?.start ? parseDateValue(d.start).getTime() : Infinity;
      };
      rows = [...rows].sort((x, y) => key(x) - key(y));
    }
    let props = viewProps(c, v)
      .filter((p) => p.visible || p.property === "title")
      .map((p) => p.property);
    props = ["title", ...props.filter((p) => p !== "title")];
    if (v.type === "calendar" && v.query.calendar_by && !props.includes(v.query.calendar_by)) props.splice(1, 0, v.query.calendar_by);
    const groupBy = v.query.group_by;
    if (groupBy) props = props.filter((p) => p !== groupBy);

    const out: string[] = [];
    const titleExpr = inline ? `db-title(${c.icon ? q(c.icon) : "none"}, ${this.rich(c.name.length ? c.name : [["Sin título"]])}, ${q(`${rows.length}`)})` : null;
    if (titleExpr) out.push(titleExpr);
    if (rows.length === 0) {
      out.push(`text(fill: muted, size: 0.9em, ${q("Sin elementos.")})`);
      return `{ ${out.join("; ")} }`;
    }

    // Anchos naturales en caracteres (percentil 90 para que un valor aislado no domine).
    const natural = props.map((p) => {
      const lens = rows.map((r) => this.cellLength(r, c, p)).sort((x, y) => x - y);
      const p90 = lens[Math.min(lens.length - 1, Math.floor(lens.length * 0.9))] ?? 0;
      const head = c.schema[p].name.length;
      const cap = p === "title" ? 46 : c.schema[p].type === "text" ? 40 : 28;
      return Math.max(4, Math.min(cap, Math.max(p90, head)));
    });
    const charW = 0.52 * this.size; // ancho medio de un carácter en pt
    const needed = natural.reduce((s, n) => s + n * charW + 12, 0);
    const minScale = 7 / this.size; // nunca por debajo de 7 pt
    const aligns = props.map((p) => (c.schema[p].type === "number" ? "right" : c.schema[p].type === "checkbox" ? "center" : "left"));
    // Columnas cortas o de valores compactos: ancho automático (nunca se parten).
    // Columnas de texto: se reparten el espacio restante en proporción a su contenido.
    const compact = new Set(["date", "number", "checkbox", "select", "status", "created_time", "last_edited_time", "phone_number", "email"]);
    const isAuto = props.map((p, i) => compact.has(c.schema[p].type) || natural[i] <= 22);
    // La tabla ocupa siempre todo el ancho: si todas son automáticas, la primera se estira.
    if (isAuto.every(Boolean)) isAuto[0] = false;
    const cols = arr(props.map((_, i) => (isAuto[i] ? "auto" : `${natural[i].toFixed(1)}fr`)));

    const render = (scale: number) => {
      const header = arr(props.map((p) => q(c.schema[p].name)));
      const aggs = v.format.aggregations ?? {};
      const hasFooter = props.some((p) => aggs[p] && aggs[p] !== "none");
      const table = (list: Block[]) => {
        const body = arr(list.map((r) => arr(props.map((p) => this.cell(r, c, p)))));
        const footer = hasFooter ? arr(props.map((p) => q(aggs[p] && aggs[p] !== "none" ? aggregate(list, c, p, aggs[p]) : ""))) : "none";
        return `db-table(${header}, ${body}, cols: ${cols}, aligns: ${arr(aligns)}, size: ${scale.toFixed(3)}, footer: ${footer})`;
      };
      const groups = groupRows(rows, c, groupBy);
      if (!groups) return [table(rows)];
      const s = c.schema[groupBy!];
      return groups
        .filter((g) => g.rows.length > 0)
        .flatMap((g) => {
          const label = g.option ? (s.type === "status" ? `status(${q(g.option.value)}, ${q(g.option.color)})` : `tag(${q(g.option.value)}, ${q(g.option.color)})`) : `text(fill: muted, ${q(g.label)})`;
          return [`db-group(${label}, ${q(`${g.rows.length}`)})`, table(g.rows)];
        });
    };

    const fit = this.usableWidth / needed;
    if (fit >= 1) {
      out.push(...render(1));
    } else if (fit >= minScale) {
      // Cabe reduciendo un poco la letra (mínimo 7 pt).
      out.push(...render(Math.max(fit, minScale)));
    } else if (this.usableWidthFlipped / needed >= minScale && this.opts.landscapeWide) {
      // En una página apaisada solo para esta tabla.
      const s = Math.min(1, Math.max(this.usableWidthFlipped / needed, minScale));
      // El título va dentro de la página apaisada, junto a su tabla.
      if (titleExpr) out.pop();
      out.push(`page(flipped: ${this.opts.landscape ? "false" : "true"}, { ${[...(titleExpr ? [titleExpr] : []), ...render(s)].join("; ")} })`);
    } else {
      // Demasiadas columnas para cualquier ancho legible: fichas.
      const cards = rows
        .map((r) => {
          const ps = props
            .filter((p) => p !== "title")
            .filter((p) => this.cellLength(r, c, p) > 0 || c.schema[p].type === "checkbox")
            .map((p) => `(${q(c.schema[p].name)}, ${this.cell(r, c, p)})`);
          return `(title: ${this.cell(r, c, "title")}, props: ${arr(ps)})`;
        });
      out.push(`db-cards(${arr(cards)}, columns: ${this.usableWidth >= 420 ? 2 : 1})`);
    }
    return `{ ${out.join("; ")} }`;
  }

  // -------------------------------------------------------------------------
  // Hoja de cálculo
  // -------------------------------------------------------------------------

  private sheet(b: Block): string | null {
    const data = b.properties.sheet as SheetData | undefined;
    if (!data) return null;
    const { computed: comp, engine } = computeSheetWithEngine(data);
    // El PDF es para papel: formato condicional con la paleta clara.
    const cf = computeConditional(data.cf, comp, engine, "light");
    const used = usedArea(data);
    const parts: string[] = [];
    if (used) {
      const ncols = used.c1 + 1;
      const lens = Array.from({ length: ncols }, () => 3);
      const cells: string[] = [];
      for (let r = 0; r <= used.r1; r++) {
        for (let c = 0; c < ncols; c++) {
          const k = sheetAddr(r, c);
          const v = comp.get(k);
          const f = data.cells[k]?.f;
          const text = v ? formatValue(v.value, f, v.inferred) : "";
          lens[c] = Math.max(lens[c], Math.min(40, text.length));
          const cfr = cf.get(k);
          const st = cfr?.style;
          let e = cfr?.iconOnly ? "[]" : q(text);
          if (f?.b || st?.b || (data.headerRow && r === 0)) e = `strong(${e})`;
          if (f?.i || st?.i) e = `emph(${e})`;
          if (f?.s || st?.s) e = `strike(${e})`;
          const colorName = st?.color ?? f?.color;
          if (cfr?.fill && cfr.ink) e = `text(fill: rgb(${q(cfr.ink)}), ${e})`;
          else if (colorName && COLORS.has(colorName)) e = `colored(${q(colorName)}, ${e})`;
          if (cfr?.icon) e = `(text(fill: rgb(${q(cfr.icon.color)}), size: 0.8em, ${q(cfr.icon.glyph + " ")}), ${e}).join()`;
          const align = f?.align ?? (v && typeof v.value === "number" ? "right" : v && (typeof v.value === "boolean" || isSheetError(v.value)) ? "center" : "left");
          const bgName = st?.bg ?? f?.bg;
          let fill = bgName && COLORS.has(bgName) ? `, fill: bg-of(${q(bgName)})` : "";
          if (cfr?.fill) fill = `, fill: rgb(${q(cfr.fill)})`;
          if (cfr?.bar) {
            // Barra de datos: degradado con paradas duplicadas = bordes nítidos.
            const a0 = (cfr.bar.start * 100).toFixed(2);
            const a1 = (cfr.bar.end * 100).toFixed(2);
            const c = `rgb(${q(cfr.bar.color)})`;
            const w = `rgb("#ffffff")`;
            fill = `, fill: gradient.linear((${w}, 0%), (${w}, ${a0}%), (${c}, ${a0}%), (${c}, ${a1}%), (${w}, ${a1}%), (${w}, 100%))`;
          }
          cells.push(`table.cell(align: ${align}${fill}, ${e})`);
        }
      }
      const charW = 0.52 * this.size;
      const needed = lens.reduce((s, n) => s + n * charW + 12, 0);
      const scale = Math.max(7 / this.size, Math.min(1, this.usableWidth / needed));
      const cols = arr(lens.map((n) => (n <= 14 ? "auto" : `${n}fr`)));
      parts.push(`sheet-table(${cols}, ${arr(cells)}, header: ${!!data.headerRow}, ncols: ${ncols}, size: ${scale.toFixed(3)})`);
    }
    for (const ch of data.charts ?? []) {
      const d = extractChartData(ch, comp, (k) => data.cells[k]?.f);
      if (typeof d === "string") continue;
      const svg = renderChart(ch, d, LIGHT, { width: 640, height: 300 }).svg;
      const id = this.image("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
      parts.push(`chart-block(${ch.title ? q(ch.title) : "none"}, ${q(id)})`);
    }
    return parts.length ? `{ ${parts.join("; ")} }` : null;
  }

  // -------------------------------------------------------------------------
  // Documento
  // -------------------------------------------------------------------------

  private coverArgs(page: Block): string {
    const cover = page.format.page_cover;
    if (!this.opts.cover || !cover || this.opts.inkSaver) return "";
    if (cover.startsWith("gradient:")) {
      const css = GRADIENTS[Number(cover.slice(9)) % GRADIENTS.length];
      const colors = css.match(/#[0-9a-f]{3,8}/gi) ?? [];
      if (colors.length < 2) return "";
      return `, cover: gradient.linear(${colors.map((h) => `rgb(${q(h)})`).join(", ")}, angle: 25deg)`;
    }
    if (cover.startsWith("color:")) {
      const hex = cover.slice(6);
      return /^#[0-9a-f]{3,8}$/i.test(hex) ? `, cover: rgb(${q(hex)})` : "";
    }
    return `, cover-image: ${q(this.image(cover))}`;
  }

  private titleBlock(page: Block, outlined: boolean): string {
    const isDb = page.type === "collection_view_page";
    const c = isDb ? store.get("collection", page.collection_id) : undefined;
    const titleRt = isDb ? c?.name : page.properties.title;
    const icon = isDb ? c?.icon : page.format.page_icon;
    const props: string[] = [];
    if (this.opts.properties && A.isRow(page)) {
      const rc = store.get("collection", page.parent_id);
      if (rc) {
        for (const p of Object.keys(rc.schema)) {
          if (p === "title" || this.cellLength(page, rc, p) === 0) continue;
          props.push(`(${q(rc.schema[p].name)}, ${this.cell(page, rc, p)})`);
        }
      }
    }
    const t = rtEmpty(titleRt) ? q("Sin título") : this.rich(titleRt);
    const iconArg = this.opts.cover && icon ? `, icon: ${q(icon)}` : "";
    return `[#page-title(${t}${iconArg}${this.coverArgs(page)}, props: ${arr(props)}, outlined: ${outlined}) <${safeLabel(page.id)}>]`;
  }

  private pageBody(page: Block): string[] {
    if (page.type === "collection_view_page") return [this.database(page, false)];
    return this.blocks(page.content);
  }

  /** Subpáginas en orden de aparición (recorrido en profundidad, sin repetir). */
  private subpages(root: Block, max = 150): Block[] {
    const out: Block[] = [];
    const seen = new Set<ID>([root.id]);
    const walk = (ids: ID[]) => {
      for (const b of this.alive(ids)) {
        if (out.length >= max) return;
        if ((b.type === "page" || b.type === "collection_view_page") && !seen.has(b.id)) {
          seen.add(b.id);
          out.push(b);
          if (b.type === "page") walk(b.content);
        } else if (b.type !== "page") walk(b.content);
      }
    };
    walk(root.content);
    return out;
  }

  generate(pageId: ID): Generated {
    const root = A.getBlock(pageId);
    if (!root) throw new Error("La página no existe");
    this.rootFont = root.format.page_font ?? "default";
    this.size = this.baseSize() * this.opts.scale;
    const chapters = [root, ...(this.opts.subpages ? this.subpages(root) : [])];
    for (const p of chapters) this.included.add(p.id);

    const parts: string[] = [];
    chapters.forEach((p, i) => {
      if (i > 0) parts.push("chapter-break()");
      parts.push(this.titleBlock(p, chapters.length > 1));
      if (i === 0 && this.opts.toc) {
        parts.push(`block(below: 1.4em, { text(weight: 600, ${q("Contenido")}); v(0.4em); outline(title: none, depth: 3, indent: 1.2em) })`);
        if (chapters.length > 1) parts.push("chapter-break()");
      }
      parts.push(...this.pageBody(p));
    });

    const kind = this.fontKind();
    const fonts = {
      // «Bloques Symbols» cubre los símbolos de las ligaduras que faltan en la fuente principal (≡ ≢ ⩵).
      sans: ["Inter", "Bloques Symbols", "Twemoji Mozilla", "DejaVu Sans"],
      serif: ["Libertinus Serif", "Bloques Symbols", "Twemoji Mozilla", "DejaVu Sans"],
      mono: ["JetBrains Mono", "Bloques Symbols", "Twemoji Mozilla", "DejaVu Sans"],
    }[kind];
    const [, ph] = PAPER[this.opts.paper];
    const m = MARGINS[this.opts.margins];
    const usableHeight = (this.opts.landscape ? PAPER[this.opts.paper][0] : ph) - m.top - m.bottom;
    const title = A.pageTitle(root) || "Sin título";
    const config = {
      title,
      author: A.getSpace()?.name ?? "Bloques",
      paper: this.opts.paper,
      flipped: this.opts.landscape,
      "margin-x": m.x,
      "margin-top": m.top,
      "margin-bottom": m.bottom,
      size: Number(this.size.toFixed(2)),
      fonts,
      mono: ["JetBrains Mono", "DejaVu Sans"],
      justify: this.opts.justify,
      header: this.opts.header,
      footer: this.opts.pageNumbers,
      date: this.opts.date ? new Date().toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" }) : null,
      ink: this.opts.inkSaver,
      backgrounds: this.opts.backgrounds && !this.opts.inkSaver,
      maxh: Math.round(usableHeight * 0.82),
      "usable-h": Math.round(usableHeight),
      "code-ligatures": readPref("ligaturesCode", true),
    };
    const main = `#import "/lib.typ": *\n#show: setup\n#{\n  ${parts.join(";\n  parbreak();\n  ")}\n}\n`;
    return { main, config, images: this.images, math: this.math, pageCount: chapters.length, title };
  }
}

function rtEmpty(rt: RichText | undefined) {
  return !rt || plain(rt).trim() === "";
}

export function generateTypst(pageId: ID, opts: PdfOptions): Generated {
  return new TypstGenerator(opts).generate(pageId);
}

