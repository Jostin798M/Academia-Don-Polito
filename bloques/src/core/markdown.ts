// Exportar e importar: Markdown, HTML y copia de seguridad completa en JSON.

import { collectionRows, createPage, getBlock, makeBlock, pageTitle, setOp } from "./actions";
import type { Operation } from "./ops";
import { displayValue } from "./query";
import { fromMarkdown, plain, toHTML, toMarkdown, type RenderContext } from "./richtext";
import { store } from "./store";
import type { AnyRecord, Block, BlockType, ID } from "./types";
import { computeSheet, usedArea, type SheetData } from "../sheet/engine";
import { addr as sheetAddr, colName as sheetCol } from "../sheet/address";
import { formatValue } from "../sheet/format";
import { DEFAULT_STAT_OPTS, parsePasted, STAT_KINDS, type StatData, type StatKind } from "../stats/model";

const titleOf = (id: ID) => pageTitle(getBlock(id)) || "Sin título";

function dbToMarkdown(b: Block): string {
  const c = store.get("collection", b.collection_id);
  if (!c) return "";
  const props = Object.keys(c.schema);
  const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const head = `| ${props.map((p) => esc(c.schema[p].name)).join(" | ")} |`;
  const sep = `| ${props.map(() => "---").join(" | ")} |`;
  const rows = collectionRows(c.id).map((r) => `| ${props.map((p) => esc(displayValue(r, c, p))).join(" | ")} |`);
  return [`**${plain(c.name) || "Base de datos"}**`, "", head, sep, ...rows].join("\n");
}

/** Hoja de cálculo como tabla Markdown con los valores calculados. */
function sheetToMarkdown(b: Block): string {
  const data = b.properties.sheet as SheetData | undefined;
  if (!data) return "";
  const comp = computeSheet(data);
  const used = usedArea(data);
  if (!used) return "";
  const esc = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const rows: string[][] = [];
  for (let r = 0; r <= used.r1; r++) {
    const row: string[] = [];
    for (let c = 0; c <= used.c1; c++) {
      const k = sheetAddr(r, c);
      const v = comp.get(k);
      row.push(esc(v ? formatValue(v.value, data.cells[k]?.f, v.inferred) : ""));
    }
    rows.push(row);
  }
  const head = data.headerRow ? rows[0] : rows[0].map((_, i) => sheetCol(i));
  const body = data.headerRow ? rows.slice(1) : rows;
  return [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...body.map((r) => `| ${r.join(" | ")} |`)].join("\n");
}

export function blocksToMarkdown(ids: ID[], depth = 0): string {
  const out: string[] = [];
  const pad = "    ".repeat(depth);
  let n = 0;
  for (const id of ids) {
    const b = getBlock(id);
    if (!b || !b.alive) continue;
    // Markdown no tiene columnas: su contenido se escribe en orden de lectura.
    if (b.type === "column_list" || b.type === "column") {
      const inner = blocksToMarkdown(b.content, depth);
      if (inner) out.push(inner);
      n = 0;
      continue;
    }
    const t = toMarkdown(b.properties.title, titleOf);
    n = b.type === "numbered_list" ? n + 1 : 0;
    let line: string;
    switch (b.type) {
      case "header":
        line = `# ${t}`;
        break;
      case "sub_header":
        line = `## ${t}`;
        break;
      case "sub_sub_header":
        line = `### ${t}`;
        break;
      case "bulleted_list":
        line = `- ${t}`;
        break;
      case "numbered_list":
        line = `${n}. ${t}`;
        break;
      case "to_do":
        line = `- [${b.properties.checked ? "x" : " "}] ${t}`;
        break;
      case "toggle":
        line = `- ${t}`;
        break;
      case "quote":
        line = `> ${t.replace(/\n/g, "\n> ")}`;
        break;
      case "callout":
        line = `> ${b.format.callout_icon ?? "💡"} ${t}`;
        break;
      case "divider":
        line = "---";
        break;
      case "code":
        line = "```" + (b.format.code_language ?? "") + "\n" + plain(b.properties.title) + "\n```";
        break;
      case "equation":
        line = `$$\n${plain(b.properties.title)}\n$$`;
        break;
      case "image":
        line = `![${plain(b.properties.caption as never)}](${b.format.display_source ?? ""})`;
        break;
      case "bookmark":
      case "video":
        line = `[${b.format.display_source}](${b.format.display_source})`;
        break;
      case "page":
        line = `[${titleOf(b.id)}](#${b.id})`;
        break;
      case "alias":
        line = `[${titleOf(b.format.alias_pointer ?? "")}](#${b.format.alias_pointer})`;
        break;
      case "collection_view":
        line = dbToMarkdown(b);
        break;
      case "sheet":
        line = sheetToMarkdown(b);
        break;
      case "canvas": {
        const n = Object.keys((b.properties.canvas as { els?: object } | undefined)?.els ?? {}).length;
        line = `*(Lienzo con ${n} elemento${n === 1 ? "" : "s"}: expórtalo como PNG o SVG desde el propio lienzo)*`;
        break;
      }
      case "stat_chart": {
        // La tabla de datos como tabla de Markdown, precedida del tipo de gráfico.
        const st = b.properties.stat as { kind: string; title?: string; table: { cols: string[]; rows: string[][] } } | undefined;
        if (!st) continue;
        const esc = (s: string) => s.replace(/\|/g, "\\|");
        const rows = st.table.rows.filter((r) => r.some((c) => c.trim()));
        line = `*Gráfico (${st.kind})${st.title ? `: ${st.title}` : ""}*\n\n| ${st.table.cols.map(esc).join(" | ")} |\n| ${st.table.cols.map(() => "---").join(" | ")} |\n${rows.map((r) => `| ${st.table.cols.map((_, j) => esc(r[j] ?? "")).join(" | ")} |`).join("\n")}`;
        break;
      }
      case "data_structure": {
        const ds = b.properties.ds as { kind: string; src: string } | undefined;
        line = "```estructura-" + (ds?.kind ?? "array") + "\n" + (ds?.src ?? "") + "\n```";
        break;
      }
      case "table_of_contents":
        continue;
      default:
        line = t;
    }
    const kids = b.content.length && b.type !== "page" ? blocksToMarkdown(b.content, depth + 1) : "";
    out.push(pad + line.replace(/\n/g, "\n" + pad) + (kids ? "\n" + kids : ""));
  }
  return out.filter((s) => s !== "").join(depth ? "\n" : "\n\n");
}

export function pageToMarkdown(pageId: ID): string {
  const p = getBlock(pageId);
  if (!p) return "";
  const title = `# ${pageTitle(p) || "Sin título"}`;
  if (p.type === "collection_view_page") return `${title}\n\n${dbToMarkdown(p)}\n`;
  return `${title}\n\n${blocksToMarkdown(p.content)}\n`;
}

const escHtml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function pageToHTML(pageId: ID, ctx: RenderContext): string {
  const p = getBlock(pageId);
  if (!p) return "";
  const rt = (b: Block) => toHTML(b.properties.title, ctx);
  const render = (ids: ID[]): string => {
    let html = "";
    let list: "ul" | "ol" | null = null;
    const close = () => {
      if (list) html += `</${list}>`;
      list = null;
    };
    for (const id of ids) {
      const b = getBlock(id);
      if (!b || !b.alive) continue;
      const kids = b.content.length && b.type !== "page" ? render(b.content) : "";
      const want = b.type === "bulleted_list" || b.type === "to_do" ? "ul" : b.type === "numbered_list" ? "ol" : null;
      if (want !== list) {
        close();
        if (want) html += `<${want}>`;
        list = want;
      }
      switch (b.type) {
        case "header":
          html += `<h1>${rt(b)}</h1>${kids}`;
          break;
        case "sub_header":
          html += `<h2>${rt(b)}</h2>${kids}`;
          break;
        case "sub_sub_header":
          html += `<h3>${rt(b)}</h3>${kids}`;
          break;
        case "bulleted_list":
        case "numbered_list":
          html += `<li>${rt(b)}${kids}</li>`;
          break;
        case "to_do":
          html += `<li style="list-style:none"><input type="checkbox" disabled${b.properties.checked ? " checked" : ""}> ${rt(b)}${kids}</li>`;
          break;
        case "toggle":
          html += `<details${b.format.toggle_open ? " open" : ""}><summary>${rt(b)}</summary>${kids}</details>`;
          break;
        case "quote":
          html += `<blockquote>${rt(b)}${kids}</blockquote>`;
          break;
        case "callout":
          html += `<div class="callout"><span>${escHtml(b.format.callout_icon ?? "💡")}</span><div>${rt(b)}${kids}</div></div>`;
          break;
        case "divider":
          html += "<hr>";
          break;
        case "code":
          html += `<pre><code>${escHtml(plain(b.properties.title))}</code></pre>`;
          break;
        case "equation":
          html += `<div class="equation">${ctx.renderEquation(plain(b.properties.title))}</div>`;
          break;
        case "image":
          html += `<figure><img src="${escHtml(b.format.display_source ?? "")}" alt=""></figure>`;
          break;
        case "bookmark":
        case "video":
          html += `<p><a href="${escHtml(b.format.display_source ?? "")}">${escHtml(b.format.display_source ?? "")}</a></p>`;
          break;
        case "page":
          html += `<p>📄 ${escHtml(titleOf(b.id))}</p>`;
          break;
        case "collection_view":
          html += `<pre>${escHtml(dbToMarkdown(b))}</pre>`;
          break;
        case "table_of_contents":
          break;
        default:
          html += `<p>${rt(b) || "&nbsp;"}</p>${kids}`;
      }
    }
    close();
    return html;
  };
  const body = p.type === "collection_view_page" ? `<pre>${escHtml(dbToMarkdown(p))}</pre>` : render(p.content);
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escHtml(pageTitle(p))}</title>
<style>body{max-width:720px;margin:48px auto;padding:0 16px;font:16px/1.6 system-ui,sans-serif;color:#37352f}
blockquote{border-left:3px solid currentColor;margin:0;padding-left:14px}.callout{display:flex;gap:10px;background:#f1f1ef;padding:16px;border-radius:4px}
pre{background:#f7f6f3;padding:16px;border-radius:4px;overflow:auto}code{font-family:ui-monospace,monospace}img{max-width:100%}</style></head>
<body><h1>${escHtml(p.format.page_icon ?? "")} ${escHtml(pageTitle(p))}</h1>${body}</body></html>`;
}

// ---------------------------------------------------------------------------
// Importar Markdown
// ---------------------------------------------------------------------------

interface Parsed {
  type: BlockType;
  text: string;
  checked?: boolean;
  lang?: string;
  src?: string;
  indent: number;
  /** Llamada y desplegable: los bloques de adentro. */
  children?: Parsed[];
  icon?: string;
  open?: boolean;
  sheet?: SheetData;
  stat?: StatData;
}

/** Tabla con barras («| a | b |»): pasa a hoja de cálculo; la fila «|---|» separa el encabezado. Las celdas «=…» son fórmulas. */
function tablaAHoja(lineas: string[]): SheetData {
  const celdas = (l: string) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  const filas = lineas.filter((l) => !/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l.trim())).map(celdas);
  const encabezado = lineas.length > 1 && /^\|?\s*:?-{2,}/.test(lineas[1].trim());
  const cols = Math.max(...filas.map((f) => f.length));
  const cells: SheetData["cells"] = {};
  filas.forEach((f, r) => f.forEach((v, c) => v && (cells[sheetAddr(r, c)] = { v })));
  return { rows: Math.max(filas.length, 2), cols: Math.max(cols, 1), cells, headerRow: encabezado };
}

/** «```grafico histogram»: líneas «titulo: …» y «opciones: {json}» opcionales y después la tabla (separada por comas o tabuladores). */
function textoAGrafico(tipo: string, lineas: string[]): StatData | null {
  const kind = (STAT_KINDS.find((k) => k.kind === tipo || k.aliases.includes(tipo))?.kind ?? null) as StatKind | null;
  if (!kind) return null;
  let title: string | undefined;
  let opts = { ...DEFAULT_STAT_OPTS[kind] };
  const datos: string[] = [];
  for (const l of lineas) {
    const m = /^(titulo|opciones):\s*(.*)$/i.exec(l.trim());
    if (m && m[1].toLowerCase() === "titulo") title = m[2];
    else if (m) {
      try {
        opts = { ...opts, ...JSON.parse(m[2]) };
      } catch {
        // Opciones mal escritas: se usan las de siempre.
      }
    } else if (l.trim()) datos.push(l.replace(/,\s*/g, "\t"));
  }
  const table = parsePasted(datos.join("\n"), true);
  return table ? { kind, title, table, opts } : null;
}

function parseLines(md: string): Parsed[] {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const out: Parsed[] = [];
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const indent = Math.floor((/^\s*/.exec(raw)![0].replace(/\t/g, "    ").length) / 2);
    const line = raw.trim();
    if (!line) continue;
    let m: RegExpExecArray | null;
    if ((m = /^:::\s*(llamada|desplegable|desplegable-abierto)\b\s*(.*)$/.exec(line))) {
      // Bloque contenedor hasta su «:::» (se pueden anidar).
      const body: string[] = [];
      let nivel = 1;
      while (++i < lines.length) {
        const t = lines[i].trim();
        if (/^:::\s*\S/.test(t)) nivel++;
        else if (t === ":::" && --nivel === 0) break;
        body.push(lines[i]);
      }
      const hijos = parseLines(body.join("\n"));
      if (m[1] === "llamada") {
        const [icono, ...resto] = m[2].trim().split(/\s+/);
        // El primer párrafo es el texto de la llamada; lo demás va adentro.
        const primero = hijos[0]?.type === "text" ? hijos.shift()! : null;
        out.push({ type: "callout", text: [resto.join(" "), primero?.text ?? ""].filter(Boolean).join(" "), icon: icono || "💡", children: hijos, indent: 0 });
      } else out.push({ type: "toggle", text: m[2].trim(), open: m[1] === "desplegable-abierto", children: hijos, indent: 0 });
    } else if ((m = /^```\s*grafico\s+(\w+)/.exec(line))) {
      const body: string[] = [];
      while (++i < lines.length && !lines[i].trim().startsWith("```")) body.push(lines[i]);
      const stat = textoAGrafico(m[1], body);
      if (stat) out.push({ type: "stat_chart", text: "", stat, indent: 0 });
    } else if (/^\|.*\|$/.test(line)) {
      const body = [line];
      while (i + 1 < lines.length && /^\|.*\|$/.test(lines[i + 1].trim())) body.push(lines[++i].trim());
      out.push({ type: "sheet", text: "", sheet: tablaAHoja(body), indent: 0 });
    } else if ((m = /^```\s*([\w+#-]*)/.exec(line))) {
      const body: string[] = [];
      while (++i < lines.length && !lines[i].trim().startsWith("```")) body.push(lines[i]);
      out.push({ type: "code", text: body.join("\n"), lang: m[1] || "plain", indent: 0 });
    } else if (line === "$$") {
      const body: string[] = [];
      while (++i < lines.length && lines[i].trim() !== "$$") body.push(lines[i]);
      out.push({ type: "equation", text: body.join("\n"), indent: 0 });
    } else if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) {
      const lvl = m[1].length;
      out.push({ type: lvl === 1 ? "header" : lvl === 2 ? "sub_header" : "sub_sub_header", text: m[2], indent: 0 });
    } else if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      out.push({ type: "divider", text: "", indent: 0 });
    } else if ((m = /^[-*+]\s+\[([ xX])\]\s*(.*)$/.exec(line))) {
      out.push({ type: "to_do", text: m[2], checked: m[1] !== " ", indent });
    } else if ((m = /^[-*+]\s+(.*)$/.exec(line))) {
      out.push({ type: "bulleted_list", text: m[1], indent });
    } else if ((m = /^\d+[.)]\s+(.*)$/.exec(line))) {
      out.push({ type: "numbered_list", text: m[1], indent });
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      const prev = out[out.length - 1];
      if (prev?.type === "quote" && /^>/.test(lines[i - 1]?.trim() ?? "")) prev.text += "\n" + m[1];
      else out.push({ type: "quote", text: m[1], indent: 0 });
    } else if ((m = /^!\[[^\]]*\]\(([^)\s]+)[^)]*\)$/.exec(line))) {
      out.push({ type: "image", text: "", src: m[1], indent: 0 });
    } else {
      out.push({ type: "text", text: line, indent: 0 });
    }
  }
  return out;
}

/** Crea los bloques de `md` dentro de `parentId`. Devuelve las operaciones (sin aplicar). */
export function markdownToOps(md: string, parentId: ID): { ops: Operation[]; topIds: ID[] } {
  const blocks = new Map<ID, Block>();
  const topIds = construir(parseLines(md), parentId, blocks);
  const ops: Operation[] = [];
  for (const b of blocks.values()) ops.push(setOp("block", b.id, [], b));
  return { ops, topIds };
}

/** Crea los bloques de `items` dentro de `parentId` (las llamadas y desplegables, con sus hijos). Devuelve los de primer nivel. */
function construir(items: Parsed[], parentId: ID, blocks: Map<ID, Block>): ID[] {
  const topIds: ID[] = [];
  // Pila de (indentación, bloque) para anidar listas.
  const stack: { indent: number; id: ID }[] = [];
  for (const it of items) {
    while (stack.length && stack[stack.length - 1].indent >= it.indent) stack.pop();
    const parent = it.indent > 0 && stack.length ? stack[stack.length - 1].id : parentId;
    const b = makeBlock(it.type, parent, "block", {
      properties: {
        ...(it.type === "code" || it.type === "equation" ? { title: it.text ? [[it.text]] : [] } : it.text ? { title: fromMarkdown(it.text) } : {}),
        ...(it.type === "to_do" ? { checked: !!it.checked } : {}),
        ...(it.sheet ? { sheet: it.sheet } : {}),
        ...(it.stat ? { stat: it.stat } : {}),
      },
      format: {
        ...(it.lang ? { code_language: it.lang } : {}),
        ...(it.src ? { display_source: it.src } : {}),
        ...(it.icon ? { callout_icon: it.icon } : {}),
        ...(it.open ? { toggle_open: true } : {}),
      },
    });
    blocks.set(b.id, b);
    if (parent === parentId) topIds.push(b.id);
    else blocks.get(parent)!.content.push(b.id);
    if (it.children?.length) b.content.push(...construir(it.children, b.id, blocks));
    if (["bulleted_list", "numbered_list", "to_do"].includes(it.type)) stack.push({ indent: it.indent, id: b.id });
  }
  return topIds;
}

export function importMarkdownAsPage(md: string, fileName: string): Block {
  let text = md;
  let title = fileName.replace(/\.(md|markdown|txt)$/i, "");
  const h1 = /^#\s+(.+)\n?/.exec(text.trimStart());
  if (h1) {
    title = h1[1].trim();
    text = text.trimStart().slice(h1[0].length);
  }
  const page = createPage({ title });
  const { ops, topIds } = markdownToOps(text, page.id);
  store.transact([...ops, setOp("block", page.id, ["content"], topIds)]);
  return page;
}

// ---------------------------------------------------------------------------
// Copia de seguridad completa
// ---------------------------------------------------------------------------

export interface Backup {
  format: "bloques-backup";
  version: 1;
  exported_at: string;
  records: AnyRecord[];
}

export function exportBackup(): Backup {
  const records: AnyRecord[] = [];
  for (const t of Object.values(store.records)) for (const r of (t as Map<string, AnyRecord>).values()) records.push(r);
  return { format: "bloques-backup", version: 1, exported_at: new Date().toISOString(), records };
}

export function importBackup(json: string) {
  const data = JSON.parse(json) as Backup;
  if (data.format !== "bloques-backup" || !Array.isArray(data.records)) throw new Error("El archivo no es una copia de seguridad de Bloques");
  const valid = data.records.filter((r) => r && typeof r.id === "string" && ["block", "collection", "collection_view", "space"].includes(r.table));
  store.replaceAll(valid);
}
