// Texto enriquecido con el formato de Notion: [texto, marcas[]][].
// Las menciones e inline equations ocupan un único carácter ("‣" / "⁍"), así
// los desplazamientos del cursor son estables.

import type { Color, ID, Mark, RichText, Segment } from "./types";

export const MENTION_CHAR = "‣";
export const EQUATION_CHAR = "⁍";

const markKey = (m: Mark) => m.join("\u0000");
const marksOf = (s: Segment): Mark[] => (s[1] as Mark[] | undefined) ?? [];

function sameMarks(a: Mark[], b: Mark[]) {
  if (a.length !== b.length) return false;
  const ka = a.map(markKey).sort();
  const kb = b.map(markKey).sort();
  return ka.every((k, i) => k === kb[i]);
}

const isAtomic = (s: Segment) => marksOf(s).some((m) => m[0] === "p" || m[0] === "d" || m[0] === "e");

function seg(text: string, marks: Mark[]): Segment {
  return marks.length ? [text, marks] : [text];
}

/** Une segmentos contiguos con las mismas marcas y elimina los vacíos. */
export function normalize(rt: RichText | undefined): RichText {
  const out: RichText = [];
  for (const s of rt ?? []) {
    if (!s[0]) continue;
    const prev = out[out.length - 1];
    if (prev && !isAtomic(prev) && !isAtomic(s) && sameMarks(marksOf(prev), marksOf(s))) {
      out[out.length - 1] = seg(prev[0] + s[0], marksOf(prev));
    } else {
      out.push(seg(s[0], [...marksOf(s)]));
    }
  }
  return out;
}

export function plain(rt: RichText | undefined): string {
  return (rt ?? []).map((s) => s[0]).join("");
}

export function rtLength(rt: RichText | undefined): number {
  return plain(rt).length;
}

export function fromPlain(text: string): RichText {
  return text ? [[text]] : [];
}

export function rtEquals(a: RichText | undefined, b: RichText | undefined): boolean {
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
}

export function slice(rt: RichText | undefined, start: number, end = Infinity): RichText {
  const out: RichText = [];
  let pos = 0;
  for (const s of rt ?? []) {
    const len = s[0].length;
    const a = Math.max(start, pos);
    const b = Math.min(end, pos + len);
    if (a < b) out.push(seg(s[0].slice(a - pos, b - pos), marksOf(s)));
    pos += len;
  }
  return normalize(out);
}

export function concat(...parts: (RichText | undefined)[]): RichText {
  return normalize(parts.flatMap((p) => p ?? []));
}

/** Inserta `insert` en `offset`. */
export function insertAt(rt: RichText | undefined, offset: number, insert: RichText): RichText {
  return concat(slice(rt, 0, offset), insert, slice(rt, offset));
}

/** Aplica fn a las marcas de cada carácter del rango [start, end). */
function mapRange(rt: RichText, start: number, end: number, fn: (marks: Mark[]) => Mark[]): RichText {
  const out: RichText = [];
  let pos = 0;
  for (const s of rt) {
    const len = s[0].length;
    const segStart = pos;
    const segEnd = pos + len;
    pos = segEnd;
    if (segEnd <= start || segStart >= end) {
      out.push(s);
      continue;
    }
    const a = Math.max(start, segStart) - segStart;
    const b = Math.min(end, segEnd) - segStart;
    if (a > 0) out.push(seg(s[0].slice(0, a), marksOf(s)));
    out.push(seg(s[0].slice(a, b), fn(marksOf(s))));
    if (b < len) out.push(seg(s[0].slice(b), marksOf(s)));
  }
  return normalize(out);
}

/** ¿Todo el rango tiene la marca de ese tipo? */
export function rangeHasMark(rt: RichText | undefined, start: number, end: number, type: Mark[0]): boolean {
  if (start >= end) return false;
  let pos = 0;
  let any = false;
  for (const s of rt ?? []) {
    const len = s[0].length;
    if (pos + len > start && pos < end) {
      any = true;
      if (!marksOf(s).some((m) => m[0] === type)) return false;
    }
    pos += len;
  }
  return any;
}

export function toggleMark(rt: RichText | undefined, start: number, end: number, mark: Mark): RichText {
  const has = rangeHasMark(rt, start, end, mark[0]);
  return mapRange(rt ?? [], start, end, (marks) => {
    const rest = marks.filter((m) => m[0] !== mark[0]);
    return has ? rest : [...rest, mark];
  });
}

/** Sustituye (o elimina, si mark es null) las marcas de un tipo en el rango. */
export function setMark(rt: RichText | undefined, start: number, end: number, type: Mark[0], mark: Mark | null): RichText {
  return mapRange(rt ?? [], start, end, (marks) => {
    const rest = marks.filter((m) => m[0] !== type);
    return mark ? [...rest, mark] : rest;
  });
}

export function getMarkAt(rt: RichText | undefined, offset: number, type: Mark[0]): Mark | undefined {
  let pos = 0;
  for (const s of rt ?? []) {
    const len = s[0].length;
    if (offset >= pos && offset < pos + len) return marksOf(s).find((m) => m[0] === type);
    pos += len;
  }
  return undefined;
}

export function pageMention(pageId: ID): RichText {
  return [[MENTION_CHAR, [["p", pageId]]]];
}
export function dateMention(iso: string): RichText {
  return [[MENTION_CHAR, [["d", iso]]]];
}
export function inlineEquation(expr: string): RichText {
  return [[EQUATION_CHAR, [["e", expr]]]];
}

/** IDs de páginas mencionadas (para retroenlaces). */
export function mentionedPages(rt: RichText | undefined): ID[] {
  const ids: ID[] = [];
  for (const s of rt ?? []) for (const m of marksOf(s)) if (m[0] === "p") ids.push(m[1]);
  return ids;
}

// ---------------------------------------------------------------------------
// DOM <-> RichText
// ---------------------------------------------------------------------------

const esc = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export interface RenderContext {
  pageTitle(id: ID): { title: string; icon?: string; alive: boolean };
  formatDate(iso: string): string;
  renderEquation(expr: string): string;
}

export function safeUrl(url: string): string {
  const u = url.trim();
  if (/^(https?:|mailto:|tel:|#)/i.test(u)) return u;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u)) return "https://" + u;
  return "#";
}

/** HTML para un contentEditable. Las menciones son contenteditable=false. */
export function toHTML(rt: RichText | undefined, ctx: RenderContext): string {
  let html = "";
  for (const s of rt ?? []) {
    const marks = marksOf(s);
    const p = marks.find((m) => m[0] === "p");
    const d = marks.find((m) => m[0] === "d");
    const e = marks.find((m) => m[0] === "e");
    if (p) {
      const info = ctx.pageTitle(p[1]);
      html += `<span class="mention mention-page${info.alive ? "" : " mention-dead"}" contenteditable="false" data-page="${esc(p[1])}"><span class="mention-icon">${esc(info.icon || "📄")}</span><span class="mention-title">${esc(info.title || "Sin título")}</span></span>`;
      continue;
    }
    if (d) {
      html += `<span class="mention mention-date" contenteditable="false" data-date="${esc(d[1])}">@${esc(ctx.formatDate(d[1]))}</span>`;
      continue;
    }
    if (e) {
      html += `<span class="inline-eq" contenteditable="false" data-eq="${esc(e[1])}">${ctx.renderEquation(e[1])}</span>`;
      continue;
    }
    let inner = esc(s[0]);
    for (const m of marks) {
      if (m[0] === "b") inner = `<b>${inner}</b>`;
      else if (m[0] === "i") inner = `<i>${inner}</i>`;
      else if (m[0] === "_") inner = `<u>${inner}</u>`;
      else if (m[0] === "s") inner = `<s>${inner}</s>`;
      else if (m[0] === "c") inner = `<code>${inner}</code>`;
    }
    const h = marks.find((m) => m[0] === "h") as ["h", Color] | undefined;
    if (h) inner = `<span data-color="${esc(h[1])}">${inner}</span>`;
    const a = marks.find((m) => m[0] === "a") as ["a", string] | undefined;
    if (a) inner = `<a href="${esc(safeUrl(a[1]))}" data-href="${esc(a[1])}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    html += inner;
  }
  return html;
}

const BLOCK_TAGS = new Set(["DIV", "P", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "PRE"]);

/** Lee el contenido de un contentEditable (también sirve para HTML pegado). */
export function fromDOM(root: Node): RichText {
  const out: RichText = [];
  const walk = (node: Node, marks: Mark[]) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent ?? "").replace(/​/g, "");
      if (t) out.push(seg(t, marks));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.dataset?.page) {
      out.push([MENTION_CHAR, [...marks.filter((m) => m[0] === "h"), ["p", el.dataset.page]]]);
      return;
    }
    if (el.dataset?.date) {
      out.push([MENTION_CHAR, [["d", el.dataset.date]]]);
      return;
    }
    if (el.dataset?.eq !== undefined && el.classList.contains("inline-eq")) {
      out.push([EQUATION_CHAR, [["e", el.dataset.eq]]]);
      return;
    }
    if (el.tagName === "BR") {
      out.push(seg("\n", marks));
      return;
    }
    const next = [...marks];
    const tag = el.tagName;
    const style = el.style;
    if (tag === "B" || tag === "STRONG" || style?.fontWeight === "bold" || Number(style?.fontWeight) >= 600) next.push(["b"]);
    if (tag === "I" || tag === "EM" || style?.fontStyle === "italic") next.push(["i"]);
    if (tag === "U" || style?.textDecoration?.includes("underline")) next.push(["_"]);
    if (tag === "S" || tag === "STRIKE" || tag === "DEL" || style?.textDecoration?.includes("line-through")) next.push(["s"]);
    if (tag === "CODE") next.push(["c"]);
    if (tag === "A") {
      const href = el.dataset.href || el.getAttribute("href");
      if (href && href !== "#") next.push(["a", href]);
    }
    if (el.dataset?.color) next.push(["h", el.dataset.color as Color]);
    const isBlock = BLOCK_TAGS.has(tag) && el !== root;
    if (isBlock && out.length && !plain(out).endsWith("\n")) out.push(["\n"]);
    for (const c of el.childNodes) walk(c, dedupe(next));
    if (isBlock && el.nextSibling) out.push(["\n"]);
  };
  for (const c of root.childNodes) walk(c, []);
  const rt = normalize(out);
  // El navegador deja a veces un <br> final de relleno: no es contenido.
  const last = rt[rt.length - 1];
  if (last && last[0].endsWith("\n") && root.childNodes.length && (root.lastChild as HTMLElement)?.tagName === "BR") {
    return slice(rt, 0, rtLength(rt) - 1);
  }
  return rt;
}

function dedupe(marks: Mark[]): Mark[] {
  const seen = new Map<string, Mark>();
  for (const m of marks) seen.set(m[0], m);
  return [...seen.values()];
}

// ---------------------------------------------------------------------------
// Markdown en línea
// ---------------------------------------------------------------------------

export function toMarkdown(rt: RichText | undefined, pageTitle?: (id: ID) => string): string {
  let md = "";
  for (const s of normalize(rt)) {
    const marks = marksOf(s);
    const p = marks.find((m) => m[0] === "p");
    if (p) {
      md += `[${pageTitle?.(p[1]) ?? "Página"}](#${p[1]})`;
      continue;
    }
    const d = marks.find((m) => m[0] === "d");
    if (d) {
      md += `@${d[1]}`;
      continue;
    }
    const e = marks.find((m) => m[0] === "e");
    if (e) {
      md += `$${e[1]}$`;
      continue;
    }
    let t = s[0];
    const has = (k: string) => marks.some((m) => m[0] === k);
    if (has("c")) t = "`" + t + "`";
    else t = t.replace(/([*_`~[\]\\])/g, "\\$1");
    if (has("b")) t = `**${t}**`;
    if (has("i")) t = `*${t}*`;
    if (has("s")) t = `~~${t}~~`;
    if (has("_")) t = `<u>${t}</u>`;
    const a = marks.find((m) => m[0] === "a");
    if (a) t = `[${t}](${a[1]})`;
    md += t;
  }
  return md;
}

/** Interpreta Markdown en línea: **b**, *i*, _i_, ~~s~~, `c`, [t](url), $eq$. */
export function fromMarkdown(md: string): RichText {
  const out: RichText = [];
  const re =
    /(\\[*_`~[\]\\$])|(`[^`]+`)|(\*\*(?:`[^`]+`|[^*])+\*\*)|(__[^_]+__)|(~~[^~]+~~)|(\*[^*\s][^*]*\*)|(_[^_\s][^_]*_)|(\[[^\]]+\]\([^)\s]+\))|(\$[^$]+\$)|(<u>.*?<\/u>)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const push = (t: string, marks: Mark[] = []) => t && out.push(seg(t, marks));
  while ((m = re.exec(md))) {
    push(md.slice(last, m.index));
    const tok = m[0];
    if (m[1]) push(tok.slice(1));
    else if (m[2]) push(tok.slice(1, -1), [["c"]]);
    else if (m[3] || m[4]) out.push(...withMark(fromMarkdown(tok.slice(2, -2)), ["b"]));
    else if (m[5]) out.push(...withMark(fromMarkdown(tok.slice(2, -2)), ["s"]));
    else if (m[6] || m[7]) out.push(...withMark(fromMarkdown(tok.slice(1, -1)), ["i"]));
    else if (m[8]) {
      const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok)!;
      out.push(...withMark(fromMarkdown(mm[1]), ["a", mm[2]]));
    } else if (m[9]) out.push(...inlineEquation(tok.slice(1, -1)));
    else if (m[10]) out.push(...withMark(fromMarkdown(tok.slice(3, -4)), ["_"]));
    last = m.index + tok.length;
  }
  push(md.slice(last));
  return normalize(out);
}

function withMark(rt: RichText, mark: Mark): RichText {
  return rt.map((s) => seg(s[0], [...marksOf(s).filter((m) => m[0] !== mark[0]), mark]));
}
