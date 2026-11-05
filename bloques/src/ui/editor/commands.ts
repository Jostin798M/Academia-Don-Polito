// Catálogo de tipos de bloque y comandos del menú "/" (ANALISIS.md §7.4).

import * as A from "../../core/actions";
import { dateMention, inlineEquation, insertAt, plain, rtLength } from "../../core/richtext";
import { store } from "../../core/store";
import type { BlockType, Color, ID, ViewType } from "../../core/types";
import { toISODate } from "../../core/query";
import { navigate, requestFocus, selectionAtom, toast } from "../state";
import { emptySheet } from "../../sheet/engine";
import { emptyCanvas } from "../../canvas/model";
import { createColumns } from "../../core/columns";
import { KINDS, emptyDS } from "../../ds/model";
import { openDSEditor } from "../ds/DataStructureBlock";
import { STAT_KINDS, emptyStat } from "../../stats/model";
import { openStatData } from "../stats/StatChartBlock";

export interface TypeDef {
  type: BlockType;
  label: string;
  glyph: string;
  desc: string;
  aliases: string[];
  props?: Record<string, unknown>;
}

export const TURN_INTO: TypeDef[] = [
  { type: "text", label: "Texto", glyph: "Aa", desc: "Empieza a escribir con texto sin formato.", aliases: ["texto", "text", "plain", "párrafo"] },
  { type: "header", label: "Encabezado 1", glyph: "H1", desc: "Encabezado de sección grande.", aliases: ["h1", "#", "titulo", "heading"] },
  { type: "sub_header", label: "Encabezado 2", glyph: "H2", desc: "Encabezado de sección mediano.", aliases: ["h2", "##", "subtitulo"] },
  { type: "sub_sub_header", label: "Encabezado 3", glyph: "H3", desc: "Encabezado de sección pequeño.", aliases: ["h3", "###"] },
  { type: "bulleted_list", label: "Lista con viñetas", glyph: "•", desc: "Crea una lista simple con viñetas.", aliases: ["bullet", "viñetas", "lista", "ul", "-"] },
  { type: "numbered_list", label: "Lista numerada", glyph: "1.", desc: "Crea una lista con numeración.", aliases: ["num", "numerada", "ol", "1."] },
  { type: "to_do", label: "Lista de tareas", glyph: "☑", desc: "Haz seguimiento de tareas con una lista.", aliases: ["todo", "tarea", "check", "[]"] },
  { type: "toggle", label: "Lista desplegable", glyph: "▸", desc: "Los desplegables pueden ocultar contenido.", aliases: ["toggle", "desplegable", ">"] },
  { type: "quote", label: "Cita", glyph: "❝", desc: "Captura una cita.", aliases: ["quote", "cita", "\""] },
  { type: "callout", label: "Llamada", glyph: "💡", desc: "Destaca un texto.", aliases: ["callout", "llamada", "nota", "aviso"] },
  { type: "code", label: "Código", glyph: "</>", desc: "Captura un fragmento de código.", aliases: ["code", "código", "```"] },
  { type: "page", label: "Página", glyph: "📄", desc: "Inserta una subpágina dentro de esta.", aliases: ["page", "página", "subpágina"] },
];

export const TYPE_LABEL: Partial<Record<BlockType, string>> = Object.fromEntries(TURN_INTO.map((t) => [t.type, t.label]));

export interface SlashCtx {
  blockId: ID;
  pageId: ID;
}

export interface SlashItem {
  id: string;
  group: string;
  label: string;
  glyph: string;
  desc?: string;
  aliases: string[];
  shortcut?: string;
  run(ctx: SlashCtx): void;
}

/** Convierte el bloque actual si está vacío; si no, crea uno nuevo debajo. Devuelve el id destino. */
function placeBlock(ctx: SlashCtx, type: BlockType, init: Parameters<typeof A.makeBlock>[3] = {}): ID {
  const b = A.getBlock(ctx.blockId)!;
  const empty = rtLength(b.properties.title) === 0 && A.isTextBlock(b);
  if (empty && b.content.length === 0) {
    store.transact([
      A.updateOp("block", b.id, [], { type, ...(init.collection_id ? { collection_id: init.collection_id, view_ids: init.view_ids } : {}) }),
      ...Object.entries(init.properties ?? {}).map(([k, v]) => A.setOp("block", b.id, ["properties", k], v)),
      ...(init.format ? [A.updateOp("block", b.id, ["format"], init.format)] : []),
    ]);
    return b.id;
  }
  return A.insertAfter(b.id, type, init)!.id;
}

const focusLater = (id: ID, pos: "start" | "end" = "end") => requestFocus(id, pos);

function turnOrInsert(ctx: SlashCtx, def: TypeDef) {
  const b = A.getBlock(ctx.blockId)!;
  if (def.type === "page") {
    const empty = rtLength(b.properties.title) === 0 && b.content.length === 0;
    if (empty) {
      A.turnInto(b.id, "page");
      navigate(b.id);
    } else {
      const p = A.insertAfter(b.id, "page")!;
      navigate(p.id);
    }
    return;
  }
  if (A.isTextBlock(b)) {
    // Con texto, Notion cambia el tipo del bloque actual conservando el contenido.
    store.transact([
      A.setOp("block", b.id, ["type"], def.type),
      ...(def.type === "callout" && !b.format.callout_icon ? [A.updateOp("block", b.id, ["format"], { callout_icon: "💡" })] : []),
      ...(def.type === "code" && !b.format.code_language ? [A.updateOp("block", b.id, ["format"], { code_language: "plain" })] : []),
    ]);
    focusLater(b.id);
  } else {
    const n = A.insertAfter(b.id, def.type)!;
    focusLater(n.id);
  }
}

function insertDb(ctx: SlashCtx, viewType: ViewType, inline: boolean) {
  const b = A.getBlock(ctx.blockId)!;
  const empty = rtLength(b.properties.title) === 0 && A.isTextBlock(b) && b.content.length === 0;
  if (inline) {
    const db = A.createDatabase({ inline: true, viewType, parentId: b.parent_id, after: b.id });
    if (empty) A.deleteBlocks([b.id]);
    selectionAtom.set([db.id]);
  } else {
    const db = A.createDatabase({ inline: false, viewType, parentId: b.parent_table === "block" ? b.parent_id : ctx.pageId, after: b.id });
    if (empty) A.deleteBlocks([b.id]);
    navigate(db.id);
  }
}

function insertInline(ctx: SlashCtx, rt: ReturnType<typeof dateMention>) {
  const b = A.getBlock(ctx.blockId)!;
  if (!A.isTextBlock(b)) return;
  const pos = (slashCaret.get(ctx.blockId) ?? rtLength(b.properties.title));
  A.setTitle(b.id, insertAt(b.properties.title, pos, rt));
  requestFocus(b.id, pos + 1);
}

/** Posición en la que estaba el "/" (para insertar elementos en línea allí). */
export const slashCaret = new Map<ID, number>();

const COLORS: [Color, string][] = [
  ["default", "Predeterminado"],
  ["gray", "Gris"],
  ["brown", "Marrón"],
  ["orange", "Naranja"],
  ["yellow", "Amarillo"],
  ["green", "Verde"],
  ["blue", "Azul"],
  ["purple", "Morado"],
  ["pink", "Rosa"],
  ["red", "Rojo"],
];
export const COLOR_LABEL = Object.fromEntries(COLORS) as Record<string, string>;
export const BASE_COLORS = COLORS;

export const SLASH_ITEMS: SlashItem[] = [
  ...TURN_INTO.map<SlashItem>((d) => ({
    id: d.type,
    group: "Bloques básicos",
    label: d.label,
    glyph: d.glyph,
    desc: d.desc,
    aliases: d.aliases,
    run: (ctx) => turnOrInsert(ctx, d),
  })),
  {
    id: "toggle_h1",
    group: "Bloques básicos",
    label: "Encabezado desplegable 1",
    glyph: "▸H1",
    aliases: ["toggle heading", "desplegable h1"],
    run: (ctx) => {
      const id = placeBlock(ctx, "header", { properties: { toggleable: true }, format: { toggle_open: true } });
      A.setProperty(id, "toggleable", true);
      focusLater(id);
    },
  },
  {
    id: "toggle_h2",
    group: "Bloques básicos",
    label: "Encabezado desplegable 2",
    glyph: "▸H2",
    aliases: ["toggle heading 2", "desplegable h2"],
    run: (ctx) => {
      const id = placeBlock(ctx, "sub_header", { properties: { toggleable: true }, format: { toggle_open: true } });
      A.setProperty(id, "toggleable", true);
      focusLater(id);
    },
  },
  {
    id: "divider",
    group: "Bloques básicos",
    label: "Divisor",
    glyph: "—",
    desc: "Separa bloques visualmente.",
    aliases: ["divider", "divisor", "hr", "---", "línea"],
    run: (ctx) => {
      const id = placeBlock(ctx, "divider");
      const next = A.insertAfter(id, "text")!;
      focusLater(next.id);
    },
  },
  {
    id: "alias",
    group: "Bloques básicos",
    label: "Enlace a página",
    glyph: "↗",
    desc: "Enlaza a una página existente.",
    aliases: ["link", "enlace", "vincular"],
    // Lo gestiona SlashMenu, que pasa a modo selector de página.
    run: () => {},
  },
  {
    id: "toc",
    group: "Bloques básicos",
    label: "Tabla de contenidos",
    glyph: "☰",
    desc: "Muestra los encabezados de la página.",
    aliases: ["toc", "índice", "contenidos"],
    run: (ctx) => {
      placeBlock(ctx, "table_of_contents");
    },
  },
  {
    id: "pseudocode",
    group: "Bloques básicos",
    label: "Pseudocódigo",
    glyph: "≔",
    desc: "Algoritmos en pseudocódigo (estilo PSeInt o en inglés) con resaltado.",
    aliases: ["pseudocódigo", "pseudocodigo", "pseudo", "pseint", "algoritmo", "pseudocode"],
    run: (ctx) => {
      const id = placeBlock(ctx, "code", { format: { code_language: "pseudocode" } });
      focusLater(id, "start");
    },
  },
  {
    id: "sheet",
    group: "Bloques básicos",
    label: "Tabla (hoja de cálculo)",
    glyph: "⊞",
    desc: "Celdas con fórmulas de Excel y gráficos.",
    aliases: ["tabla", "table", "hoja", "hoja de cálculo", "excel", "spreadsheet", "sheet", "fórmulas", "gráfico", "chart"],
    run: (ctx) => {
      placeBlock(ctx, "sheet", { properties: { sheet: emptySheet(6, 4) } });
    },
  },
  {
    id: "canvas",
    group: "Bloques básicos",
    label: "Lienzo (dibujo)",
    glyph: "✎",
    desc: "Pizarra a mano alzada: formas, flechas, lápiz y texto.",
    aliases: ["lienzo", "dibujo", "dibujar", "pizarra", "canvas", "draw", "drawing", "whiteboard", "excalidraw", "diagrama", "boceto"],
    run: (ctx) => {
      placeBlock(ctx, "canvas", { properties: { canvas: emptyCanvas() } });
    },
  },
  // Gráficos estadísticos: un elemento por tipo.
  ...STAT_KINDS.map(
    (k): SlashItem => ({
      id: `stat-${k.kind}`,
      group: "Gráficos estadísticos",
      label: k.label,
      glyph: "▥",
      desc: k.hint,
      aliases: [...k.aliases, "gráfico", "grafico", "estadística", "estadistica", "chart", "datos"],
      run: (ctx) => {
        const id = placeBlock(ctx, "stat_chart", { properties: { stat: emptyStat(k.kind) } });
        openStatData.add(id);
      },
    }),
  ),
  // Estructuras de datos: un elemento por tipo, todos en el mismo grupo.
  ...KINDS.map(
    (k): SlashItem => ({
      id: `ds-${k.kind}`,
      group: "Estructuras de datos",
      label: k.label,
      glyph: k.glyph,
      desc: { array: "Celdas con índices y punteros.", matrix: "Tabla de valores con filas y columnas.", linked: "Nodos enlazados: simple, doble o circular.", stack: "LIFO: el último en entrar sale primero.", queue: "FIFO: el primero en entrar sale primero.", binary: "Por niveles, como en LeetCode.", bst: "Inserta valores y verás el árbol de búsqueda.", heap: "Montículo mínimo o máximo, con su arreglo.", tree: "Jerarquía escrita con sangría.", trie: "Árbol de prefijos de una lista de palabras.", graph: "Vértices y aristas, con pesos y dirección.", hash: "Cubetas con encadenamiento." }[k.kind],
      aliases: [...k.aliases, "estructura", "estructuras de datos", "data structure", "algoritmos"],
      run: (ctx) => {
        const id = placeBlock(ctx, "data_structure", { properties: { ds: emptyDS(k.kind) } });
        openDSEditor.add(id);
      },
    }),
  ),
  // Columnas (Notion: «2 columns» … «5 columns»)
  ...[2, 3, 4, 5].map(
    (n): SlashItem => ({
      id: `columns-${n}`,
      group: "Columnas",
      label: `${n} columnas`,
      glyph: "▥",
      desc: `Divide el contenido en ${n} columnas.`,
      aliases: [`${n} columnas`, `${n}col`, `${n} columns`, "columnas", "columns", "col", "dividir", "layout"],
      run: (ctx) => {
        const b = A.getBlock(ctx.blockId)!;
        const empty = rtLength(b.properties.title) === 0 && A.isTextBlock(b) && b.content.length === 0;
        const first = createColumns(n, b.id, empty ? b.id : undefined);
        if (first) focusLater(first, "start");
        else toast("Las columnas no se pueden poner dentro de otra columna");
      },
    }),
  ),
  // Media
  {
    id: "image",
    group: "Multimedia",
    label: "Imagen",
    glyph: "🖼",
    desc: "Sube o inserta con un enlace.",
    aliases: ["image", "imagen", "foto", "img"],
    run: (ctx) => {
      placeBlock(ctx, "image");
    },
  },
  {
    id: "bookmark",
    group: "Multimedia",
    label: "Marcador web",
    glyph: "🔖",
    desc: "Guarda un enlace como tarjeta visual.",
    aliases: ["bookmark", "marcador", "url", "web"],
    run: (ctx) => {
      placeBlock(ctx, "bookmark");
    },
  },
  {
    id: "video",
    group: "Multimedia",
    label: "Vídeo",
    glyph: "▶",
    desc: "Inserta desde YouTube, Vimeo o un enlace.",
    aliases: ["video", "vídeo", "youtube"],
    run: (ctx) => {
      placeBlock(ctx, "video");
    },
  },
  {
    id: "equation",
    group: "Multimedia",
    label: "Ecuación en bloque",
    glyph: "∑",
    desc: "Fórmulas matemáticas con KaTeX.",
    aliases: ["equation", "ecuación", "math", "latex", "tex"],
    run: (ctx) => {
      placeBlock(ctx, "equation");
    },
  },
  // Bases de datos
  ...(
    [
      ["table", "Tabla", "▦"],
      ["board", "Tablero", "▥"],
      ["list", "Lista", "☰"],
      ["gallery", "Galería", "▣"],
      ["calendar", "Calendario", "📅"],
    ] as [ViewType, string, string][]
  ).flatMap<SlashItem>(([vt, label, glyph]) => [
    {
      id: `db_inline_${vt}`,
      group: "Bases de datos",
      label: `${label} en línea`,
      glyph,
      desc: `Base de datos en esta página con vista ${label.toLowerCase()}.`,
      aliases: ["database", "base de datos", "bd", vt, label.toLowerCase(), "inline"],
      run: (ctx) => insertDb(ctx, vt, true),
    },
    {
      id: `db_page_${vt}`,
      group: "Bases de datos",
      label: `${label} – página completa`,
      glyph,
      desc: `Base de datos en una subpágina.`,
      aliases: ["database", "base de datos", "bd", vt, label.toLowerCase(), "page", "página"],
      run: (ctx) => insertDb(ctx, vt, false),
    },
  ]),
  // En línea
  {
    id: "mention",
    group: "En línea",
    label: "Mencionar una página",
    glyph: "@",
    aliases: ["mention", "mención", "@", "página"],
    run: () => {},
  },
  {
    id: "date",
    group: "En línea",
    label: "Fecha de hoy",
    glyph: "📆",
    aliases: ["date", "fecha", "hoy", "today"],
    run: (ctx) => insertInline(ctx, dateMention(toISODate(new Date()))),
  },
  {
    id: "inline_eq",
    group: "En línea",
    label: "Ecuación en línea",
    glyph: "√x",
    aliases: ["inline equation", "ecuación", "tex"],
    run: (ctx) => insertInline(ctx, inlineEquation("x^2")),
  },
  // Acciones
  {
    id: "duplicate",
    group: "Acciones",
    label: "Duplicar",
    glyph: "⧉",
    aliases: ["duplicate", "duplicar", "copiar"],
    shortcut: "Ctrl+D",
    run: (ctx) => {
      const [n] = A.duplicateBlocks([ctx.blockId]);
      if (n) focusLater(n);
    },
  },
  {
    id: "delete",
    group: "Acciones",
    label: "Eliminar",
    glyph: "🗑",
    aliases: ["delete", "eliminar", "borrar"],
    shortcut: "Supr",
    run: (ctx) => {
      const vis = A.visibleBlocks(ctx.pageId);
      const i = vis.findIndex((b) => b.id === ctx.blockId);
      A.deleteBlocks([ctx.blockId]);
      const prev = vis.slice(0, i).reverse().find(A.isTextBlock);
      if (prev) focusLater(prev.id);
    },
  },
  ...COLORS.map<SlashItem>(([c, label]) => ({
    id: `color_${c}`,
    group: "Color",
    label: c === "default" ? "Color predeterminado" : `Texto ${label.toLowerCase()}`,
    glyph: "A",
    aliases: ["color", label.toLowerCase(), c],
    run: (ctx) => A.setFormat(ctx.blockId, { block_color: c }),
  })),
  ...COLORS.filter(([c]) => c !== "default").map<SlashItem>(([c, label]) => ({
    id: `bg_${c}`,
    group: "Color",
    label: `Fondo ${label.toLowerCase()}`,
    glyph: "A",
    aliases: ["fondo", "background", label.toLowerCase(), c],
    run: (ctx) => A.setFormat(ctx.blockId, { block_color: `${c}_background` as Color }),
  })),
];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Filtrado difuso: coincide por prefijo de palabra o subsecuencia de letras. */
export function filterSlash(q: string): SlashItem[] {
  const query = norm(q.trim());
  if (!query) return SLASH_ITEMS.filter((i) => i.group !== "Color" || i.id === "color_default" || i.id === "color_red");
  const score = (item: SlashItem) => {
    const hay = [item.label, ...item.aliases].map(norm);
    if (hay.some((h) => h === query)) return 0;
    if (hay.some((h) => h.startsWith(query))) return 1;
    if (hay.some((h) => h.split(/\s+/).some((w) => w.startsWith(query)))) return 2;
    if (hay.some((h) => h.includes(query))) return 3;
    // Subsecuencia (p. ej. "bl" → "bulleted list").
    const sub = (h: string) => {
      let i = 0;
      for (const ch of h) if (ch === query[i]) i++;
      return i === query.length;
    };
    if (hay.some(sub)) return 4;
    return -1;
  };
  return SLASH_ITEMS.map((i) => [i, score(i)] as const)
    .filter(([, s]) => s >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([i]) => i);
}

export function blockPlainText(id: ID): string {
  return plain(A.getBlock(id)?.properties.title);
}
