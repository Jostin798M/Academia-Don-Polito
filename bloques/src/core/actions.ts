// Acciones de alto nivel. Cada una construye operaciones y las confirma en una
// sola transacción, como hace el cliente de Notion (ANALISIS.md §3).

import type { Operation } from "./ops";
import { store, type TransactOptions } from "./store";
import { shortId, uuid } from "./ids";
import { plain } from "./richtext";
import type {
  Block,
  BlockFormat,
  BlockType,
  Collection,
  CollectionView,
  ID,
  ParentTable,
  PropertySchema,
  RichText,
  Space,
  Table,
  ViewType,
} from "./types";

export const SPACE_ID = "workspace";

const op = (table: Table, id: ID, path: string[], command: Operation["command"], args: unknown): Operation => ({
  table,
  id,
  path,
  command,
  args,
});
export const setOp = (table: Table, id: ID, path: string[], args: unknown) => op(table, id, path, "set", args);
export const updateOp = (table: Table, id: ID, path: string[], args: unknown) => op(table, id, path, "update", args);

export const PAGE_TYPES: BlockType[] = ["page", "collection_view_page"];
export const isPageLike = (b: Block | undefined) => !!b && PAGE_TYPES.includes(b.type);
export const isRow = (b: Block | undefined) => !!b && b.type === "page" && b.parent_table === "collection";

/** Tipos cuyo texto se edita con un contentEditable. */
export const TEXT_TYPES: BlockType[] = [
  "text",
  "header",
  "sub_header",
  "sub_sub_header",
  "bulleted_list",
  "numbered_list",
  "to_do",
  "toggle",
  "quote",
  "callout",
  "code",
];
export const isTextBlock = (b: Block | undefined) => !!b && TEXT_TYPES.includes(b.type);

/** Tipos cuyos hijos se muestran anidados en la misma página. */
export const NESTING_TYPES: BlockType[] = [
  "text",
  "bulleted_list",
  "numbered_list",
  "to_do",
  "toggle",
  "quote",
  "callout",
];

export function makeBlock(
  type: BlockType,
  parent_id: ID,
  parent_table: ParentTable,
  init: Partial<Pick<Block, "properties" | "format" | "content" | "collection_id" | "view_ids">> = {},
): Block {
  const now = Date.now();
  return {
    id: uuid(),
    table: "block",
    type,
    properties: init.properties ?? {},
    content: init.content ?? [],
    parent_id,
    parent_table,
    format: init.format ?? {},
    version: 0,
    created_time: now,
    last_edited_time: now,
    alive: true,
    ...(init.collection_id ? { collection_id: init.collection_id } : {}),
    ...(init.view_ids ? { view_ids: init.view_ids } : {}),
  };
}

export function getSpace(): Space {
  return store.get("space", SPACE_ID)!;
}

export function ensureSpace(name = "Mi espacio"): Space {
  let s = store.get("space", SPACE_ID);
  if (!s) {
    const now = Date.now();
    s = {
      id: SPACE_ID,
      table: "space",
      name,
      pages: [],
      favorites: [],
      version: 0,
      alive: true,
      created_time: now,
      last_edited_time: now,
    };
    store.transact([setOp("space", SPACE_ID, [], s)], { undoable: false });
  }
  return store.get("space", SPACE_ID)!;
}

// ---------------------------------------------------------------------------
// Consultas del árbol
// ---------------------------------------------------------------------------

export function getBlock(id: ID | undefined | null) {
  return store.get("block", id);
}

/** Contenedor que lista al bloque: el `content` del padre o las páginas del espacio. */
export function containerOf(b: Block): { table: Table; id: ID; path: string[]; list: ID[] } | null {
  if (b.parent_table === "space") return { table: "space", id: SPACE_ID, path: ["pages"], list: getSpace().pages };
  if (b.parent_table === "block") {
    const p = getBlock(b.parent_id);
    if (!p) return null;
    return { table: "block", id: p.id, path: ["content"], list: p.content };
  }
  return null; // filas de BD: no tienen orden en un array
}

/** Bloque de BD (collection_view o collection_view_page) que contiene la colección. */
export function databaseBlockOf(collectionId: ID): Block | undefined {
  const c = store.get("collection", collectionId);
  return c ? getBlock(c.parent_id) : undefined;
}

/** Padre lógico para navegar: bloque padre, o el bloque de BD si es una fila. */
export function logicalParent(b: Block): Block | undefined {
  if (b.parent_table === "block") return getBlock(b.parent_id);
  if (b.parent_table === "collection") return databaseBlockOf(b.parent_id);
  return undefined;
}

/** Página que contiene el bloque (él mismo si ya es una página). */
export function pageOf(id: ID): Block | undefined {
  let b = getBlock(id);
  while (b && !isPageLike(b)) b = logicalParent(b);
  return b;
}

/** Migas de pan: páginas desde la raíz hasta `id` incluida. */
export function breadcrumbs(id: ID): Block[] {
  const out: Block[] = [];
  let b = getBlock(id);
  const seen = new Set<ID>();
  while (b && !seen.has(b.id)) {
    seen.add(b.id);
    if (isPageLike(b)) out.unshift(b);
    else if (b.type === "collection_view") out.unshift(b);
    b = logicalParent(b);
  }
  return out;
}

/** Subpáginas visibles en la barra lateral: páginas en el árbol de contenido sin cruzar otra página. */
export function childPages(id: ID): Block[] {
  const b = getBlock(id);
  if (!b) return [];
  const out: Block[] = [];
  const walk = (ids: ID[]) => {
    for (const cid of ids) {
      const c = getBlock(cid);
      if (!c || !c.alive) continue;
      if (isPageLike(c) || c.type === "collection_view") out.push(c);
      else walk(c.content);
    }
  };
  walk(b.content);
  return out;
}

let rowsCache: { version: number; byCollection: Map<ID, Block[]> } = { version: -1, byCollection: new Map() };

/** Filas vivas de una colección, por fecha de creación. */
export function collectionRows(collectionId: ID): Block[] {
  if (rowsCache.version !== store.version) {
    const by = new Map<ID, Block[]>();
    for (const b of store.records.block.values()) {
      if (b.alive && b.parent_table === "collection") {
        const arr = by.get(b.parent_id);
        if (arr) arr.push(b);
        else by.set(b.parent_id, [b]);
      }
    }
    for (const arr of by.values()) arr.sort((a, b) => a.created_time - b.created_time);
    rowsCache = { version: store.version, byCollection: by };
  }
  return rowsCache.byCollection.get(collectionId) ?? [];
}

export function pageTitle(b: Block | undefined): string {
  if (!b) return "";
  if (b.type === "collection_view_page" || b.type === "collection_view") {
    const c = store.get("collection", b.collection_id);
    return plain(c?.name) || "Sin título";
  }
  return plain(b.properties.title) || "";
}

export function pageIcon(b: Block | undefined): string | undefined {
  if (!b) return undefined;
  if (b.type === "collection_view_page" || b.type === "collection_view") {
    return store.get("collection", b.collection_id)?.icon;
  }
  return b.format.page_icon;
}

/** Recorre todos los descendientes (contenido, filas de BD, colecciones y vistas). */
export function collectTree(rootId: ID): { blocks: Block[]; collections: Collection[]; views: CollectionView[] } {
  const blocks: Block[] = [];
  const collections: Collection[] = [];
  const views: CollectionView[] = [];
  const seen = new Set<ID>();
  const walk = (id: ID) => {
    if (seen.has(id)) return;
    seen.add(id);
    const b = getBlock(id);
    if (!b) return;
    blocks.push(b);
    b.content.forEach(walk);
    if (b.collection_id && (b.type === "collection_view" || b.type === "collection_view_page")) {
      const c = store.get("collection", b.collection_id);
      if (c && c.parent_id === b.id) {
        collections.push(c);
        // Incluye filas en la papelera para que el borrado definitivo no deje huérfanos.
        for (const r of store.records.block.values()) if (r.parent_table === "collection" && r.parent_id === c.id) walk(r.id);
      }
      for (const vid of b.view_ids ?? []) {
        const v = store.get("collection_view", vid);
        if (v) views.push(v);
      }
    }
  };
  walk(rootId);
  return { blocks, collections, views };
}

/** Lista plana de bloques visibles de una página (orden de lectura), sin entrar en subpáginas. */
export function visibleBlocks(pageId: ID): Block[] {
  const out: Block[] = [];
  const walk = (ids: ID[]) => {
    for (const id of ids) {
      const b = getBlock(id);
      if (!b || !b.alive) continue;
      out.push(b);
      if (isPageLike(b)) continue;
      if ((b.type === "toggle" || isToggleHeading(b)) && !b.format.toggle_open) continue;
      walk(b.content);
    }
  };
  walk(getBlock(pageId)?.content ?? []);
  return out;
}

export const isToggleHeading = (b: Block) =>
  (b.type === "header" || b.type === "sub_header" || b.type === "sub_sub_header") && b.properties.toggleable === true;

// ---------------------------------------------------------------------------
// Edición de bloques
// ---------------------------------------------------------------------------

export function transact(ops: Operation[], opts?: TransactOptions) {
  store.transact(ops, opts);
}

/** Inserta un bloque nuevo justo después de `refId` (en el mismo padre). */
export function insertAfter(refId: ID, type: BlockType, init: Parameters<typeof makeBlock>[3] = {}): Block | undefined {
  const ref = getBlock(refId);
  if (!ref) return;
  const cont = containerOf(ref);
  if (!cont) return;
  const parentTable: ParentTable = cont.table === "space" ? "space" : "block";
  const b = makeBlock(type, cont.id, parentTable, init);
  const ops = [setOp("block", b.id, [], b), op(cont.table, cont.id, cont.path, "listAfter", { id: b.id, after: refId })];
  for (const cid of b.content) ops.push(updateOp("block", cid, [], { parent_id: b.id, parent_table: "block" }));
  store.transact(ops);
  return b;
}

/** Inserta un bloque como hijo de `parentId`, después de `after` (o al final si no se indica). */
export function insertInside(
  parentId: ID,
  type: BlockType,
  init: Parameters<typeof makeBlock>[3] = {},
  position: { after?: ID; before?: ID; first?: boolean } = {},
): Block {
  const b = makeBlock(type, parentId, "block", init);
  const ops: Operation[] = [setOp("block", b.id, [], b)];
  if (position.first || position.before) ops.push(op("block", parentId, ["content"], "listBefore", { id: b.id, before: position.before }));
  else ops.push(op("block", parentId, ["content"], "listAfter", { id: b.id, after: position.after }));
  store.transact(ops);
  return b;
}

export function setTitle(id: ID, title: RichText, opts: TransactOptions = {}) {
  store.transact([setOp("block", id, ["properties", "title"], title)], { mergeKey: `title:${id}`, ...opts });
}

export function setProperty(id: ID, key: string, value: unknown, opts?: TransactOptions) {
  store.transact([setOp("block", id, ["properties", key], value)], opts);
}

export function setFormat(id: ID, format: Partial<BlockFormat>, opts?: TransactOptions) {
  store.transact([updateOp("block", id, ["format"], format)], opts);
}

/** "Convertir en": solo cambia el tipo; las propiedades se conservan (ANALISIS.md §2.1). */
export function turnInto(id: ID, type: BlockType, extra: Record<string, unknown> = {}) {
  const b = getBlock(id);
  if (!b || b.type === type) return;
  const ops: Operation[] = [setOp("block", id, ["type"], type)];
  for (const [k, v] of Object.entries(extra)) ops.push(setOp("block", id, ["properties", k], v));
  // Al convertir en página, sus hijos pasan a mostrarse dentro de la nueva página.
  store.transact(ops);
}

/** Envía bloques a la papelera (borrado lógico) y los quita de su contenedor. */
export function deleteBlocks(ids: ID[]) {
  const ops: Operation[] = [];
  const now = Date.now();
  for (const id of ids) {
    const b = getBlock(id);
    if (!b) continue;
    const cont = containerOf(b);
    if (cont) ops.push(op(cont.table, cont.id, cont.path, "listRemove", { id }));
    ops.push(updateOp("block", id, [], { alive: false, trashed_time: now }));
  }
  store.transact(ops);
}

/** Restaura una página de la papelera en su sitio original (o en la raíz si ya no existe). */
export function restorePage(id: ID) {
  const b = getBlock(id);
  if (!b) return;
  const ops: Operation[] = [updateOp("block", id, [], { alive: true, trashed_time: undefined })];
  const parent = b.parent_table === "block" ? getBlock(b.parent_id) : undefined;
  if (b.parent_table === "collection") {
    // Las filas vuelven solas a su BD.
  } else if (parent && parent.alive) {
    ops.push(op("block", parent.id, ["content"], "listAfter", { id }));
  } else {
    ops.push(updateOp("block", id, [], { parent_id: SPACE_ID, parent_table: "space" }));
    ops.push(op("space", SPACE_ID, ["pages"], "listAfter", { id }));
  }
  store.transact(ops);
}

/** Borra para siempre una página y todo su árbol. No se puede deshacer. */
export function deletePermanently(id: ID) {
  const { blocks, collections, views } = collectTree(id);
  const ops: Operation[] = [
    ...blocks.map((b) => setOp("block", b.id, [], null)),
    ...collections.map((c) => setOp("collection", c.id, [], null)),
    ...views.map((v) => setOp("collection_view", v.id, [], null)),
  ];
  const space = getSpace();
  const gone = new Set(blocks.map((b) => b.id));
  if (space.favorites.some((f) => gone.has(f))) {
    ops.push(setOp("space", SPACE_ID, ["favorites"], space.favorites.filter((f) => !gone.has(f))));
  }
  store.transact(ops, { undoable: false });
}

/** Páginas en la papelera (solo la raíz de cada borrado). */
export function trashedPages(): Block[] {
  const out: Block[] = [];
  for (const b of store.records.block.values()) {
    if (b.alive || !(isPageLike(b) || b.type === "collection_view")) continue;
    // Si un ancestro también está en la papelera, se muestra solo el ancestro.
    let p = logicalParent(b);
    let ancestorDead = false;
    while (p) {
      if (!p.alive) {
        ancestorDead = true;
        break;
      }
      p = logicalParent(p);
    }
    if (!ancestorDead) out.push(b);
  }
  return out.sort((a, b) => (b.trashed_time ?? 0) - (a.trashed_time ?? 0));
}

/** Mueve un bloque a otro sitio: antes o después de `targetId`, o dentro (al final). */
export function moveBlock(id: ID, targetId: ID, where: "before" | "after" | "inside") {
  if (id === targetId) return;
  const b = getBlock(id);
  const target = getBlock(targetId);
  if (!b || !target) return;
  // No se puede mover un bloque dentro de sí mismo.
  for (let p: Block | undefined = target; p; p = logicalParent(p)) if (p.id === id) return;
  const from = containerOf(b);
  const ops: Operation[] = [];
  if (from) ops.push(op(from.table, from.id, from.path, "listRemove", { id }));
  if (where === "inside") {
    ops.push(op("block", target.id, ["content"], "listAfter", { id }));
    ops.push(updateOp("block", id, [], { parent_id: target.id, parent_table: "block" }));
  } else {
    const to = containerOf(target);
    if (!to) return;
    ops.push(op(to.table, to.id, to.path, where === "before" ? "listBefore" : "listAfter", where === "before" ? { id, before: targetId } : { id, after: targetId }));
    ops.push(updateOp("block", id, [], { parent_id: to.id, parent_table: to.table === "space" ? "space" : "block" }));
  }
  store.transact(ops);
}

/** Mueve una página a la raíz del espacio o dentro de otra página. */
export function movePageTo(id: ID, targetPageId: ID | null) {
  const b = getBlock(id);
  if (!b) return;
  if (targetPageId === null) {
    const from = containerOf(b);
    const ops: Operation[] = [];
    if (from) ops.push(op(from.table, from.id, from.path, "listRemove", { id }));
    ops.push(op("space", SPACE_ID, ["pages"], "listAfter", { id }));
    ops.push(updateOp("block", id, [], { parent_id: SPACE_ID, parent_table: "space" }));
    store.transact(ops);
  } else {
    moveBlock(id, targetPageId, "inside");
  }
}

/** Tab: el bloque pasa a ser el último hijo de su hermano anterior. */
export function indent(id: ID): boolean {
  const b = getBlock(id);
  if (!b || b.parent_table !== "block") return false;
  const parent = getBlock(b.parent_id)!;
  const idx = parent.content.indexOf(id);
  const prevId = parent.content[idx - 1];
  const prev = getBlock(prevId);
  if (!prev || !NESTING_TYPES.includes(prev.type)) return false;
  const ops: Operation[] = [
    op("block", parent.id, ["content"], "listRemove", { id }),
    op("block", prev.id, ["content"], "listAfter", { id }),
    updateOp("block", id, [], { parent_id: prev.id }),
  ];
  if (prev.type === "toggle" && !prev.format.toggle_open) ops.push(updateOp("block", prev.id, ["format"], { toggle_open: true }));
  store.transact(ops);
  return true;
}

/** Shift+Tab: sale del padre; los hermanos posteriores pasan a ser sus hijos (como Notion). */
export function outdent(id: ID, pageId: ID): boolean {
  const b = getBlock(id);
  if (!b || b.parent_table !== "block" || b.parent_id === pageId) return false;
  const parent = getBlock(b.parent_id);
  // Dentro de una columna no se sale hacia la fila de columnas (como en Notion).
  if (!parent || isPageLike(parent) || parent.type === "column" || parent.parent_table !== "block") return false;
  const grand = getBlock(parent.parent_id)!;
  const idx = parent.content.indexOf(id);
  const following = parent.content.slice(idx + 1);
  const ops: Operation[] = [
    setOp("block", parent.id, ["content"], parent.content.slice(0, idx)),
    op("block", grand.id, ["content"], "listAfter", { id, after: parent.id }),
    updateOp("block", id, [], { parent_id: grand.id }),
    setOp("block", id, ["content"], [...b.content, ...following]),
    ...following.map((f) => updateOp("block", f, [], { parent_id: id })),
  ];
  store.transact(ops);
  return true;
}

/** Copia profunda con ids nuevos. Duplica también BD (colección, vistas y filas). */
export function cloneTree(rootId: ID, newParent: { id: ID; table: ParentTable }): { ops: Operation[]; newId: ID } {
  const ops: Operation[] = [];
  const now = Date.now();
  const cloneBlock = (id: ID, parent: { id: ID; table: ParentTable }): ID | null => {
    const b = getBlock(id);
    if (!b || !b.alive) return null;
    const nid = uuid();
    const copy: Block = structuredClone({ ...b, id: nid, parent_id: parent.id, parent_table: parent.table, version: 0, created_time: now, last_edited_time: now });
    copy.content = b.content.map((c) => cloneBlock(c, { id: nid, table: "block" })).filter((x): x is ID => !!x);
    if (b.collection_id && (b.type === "collection_view" || b.type === "collection_view_page")) {
      const c = store.get("collection", b.collection_id);
      if (c && c.parent_id === b.id) {
        const ncid = uuid();
        ops.push(setOp("collection", ncid, [], structuredClone({ ...c, id: ncid, parent_id: nid, version: 0, created_time: now })));
        copy.collection_id = ncid;
        for (const row of collectionRows(c.id)) cloneBlock(row.id, { id: ncid, table: "collection" });
      }
      copy.view_ids = (b.view_ids ?? []).map((vid) => {
        const v = store.get("collection_view", vid);
        const nvid = uuid();
        if (v) ops.push(setOp("collection_view", nvid, [], structuredClone({ ...v, id: nvid, parent_id: nid, version: 0 })));
        return nvid;
      });
    }
    ops.push(setOp("block", nid, [], copy));
    return nid;
  };
  const newId = cloneBlock(rootId, newParent)!;
  return { ops, newId };
}

export function duplicateBlocks(ids: ID[]): ID[] {
  const allOps: Operation[] = [];
  const newIds: ID[] = [];
  let after = ids[ids.length - 1];
  const last = getBlock(after);
  if (!last) return [];
  const cont = containerOf(last);
  for (const id of ids) {
    const b = getBlock(id);
    if (!b) continue;
    const parent: { id: ID; table: ParentTable } =
      b.parent_table === "collection" ? { id: b.parent_id, table: "collection" } : { id: cont?.id ?? SPACE_ID, table: cont?.table === "space" ? "space" : "block" };
    const { ops, newId } = cloneTree(id, parent);
    allOps.push(...ops);
    if (b.parent_table !== "collection" && cont) {
      allOps.push(op(cont.table, cont.id, cont.path, "listAfter", { id: newId, after }));
      after = newId;
    }
    if (isPageLike(b) && b.parent_table !== "collection") {
      allOps.push(setOp("block", newId, ["properties", "title"], [[`${pageTitle(b)} (copia)`]]));
    }
    newIds.push(newId);
  }
  store.transact(allOps);
  return newIds;
}

// ---------------------------------------------------------------------------
// Páginas
// ---------------------------------------------------------------------------

export function createPage(opts: { parentId?: ID | null; after?: ID; title?: string; icon?: string; content?: Block[] } = {}): Block {
  ensureSpace();
  const parent = opts.parentId ? getBlock(opts.parentId) : undefined;
  const page = makeBlock("page", parent ? parent.id : SPACE_ID, parent ? "block" : "space", {
    properties: opts.title ? { title: [[opts.title]] } : {},
    format: opts.icon ? { page_icon: opts.icon } : {},
  });
  const ops: Operation[] = [setOp("block", page.id, [], page)];
  if (parent) ops.push(op("block", parent.id, ["content"], "listAfter", { id: page.id, after: opts.after }));
  else ops.push(op("space", SPACE_ID, ["pages"], "listAfter", { id: page.id, after: opts.after }));
  store.transact(ops);
  return page;
}

export function toggleFavorite(id: ID) {
  const s = getSpace();
  const has = s.favorites.includes(id);
  store.transact([op("space", SPACE_ID, ["favorites"], has ? "listRemove" : "listAfter", { id })]);
}

export function reorderRootPage(id: ID, targetId: ID, where: "before" | "after") {
  moveBlock(id, targetId, where);
}

// ---------------------------------------------------------------------------
// Bases de datos
// ---------------------------------------------------------------------------

export const STATUS_DEFAULT = () => [
  { id: shortId(), value: "Sin empezar", color: "gray" as const, group: "todo" as const },
  { id: shortId(), value: "En curso", color: "blue" as const, group: "in_progress" as const },
  { id: shortId(), value: "Listo", color: "green" as const, group: "complete" as const },
];

export function makeView(type: ViewType, parentId: ID, collection: Collection, name?: string): CollectionView {
  const now = Date.now();
  const props = Object.keys(collection.schema);
  const groupProp = props.find((p) => ["status", "select"].includes(collection.schema[p].type));
  const dateProp = props.find((p) => collection.schema[p].type === "date");
  const names: Record<ViewType, string> = { table: "Tabla", board: "Tablero", list: "Lista", gallery: "Galería", calendar: "Calendario" };
  return {
    id: uuid(),
    table: "collection_view",
    type,
    name: name ?? names[type],
    parent_id: parentId,
    query: {
      ...(type === "board" && groupProp ? { group_by: groupProp } : {}),
      ...(type === "calendar" && dateProp ? { calendar_by: dateProp } : {}),
    },
    format: {
      properties: props.map((p) => ({ property: p, visible: type === "table" || p === "title" || (type === "board" && p !== groupProp) })),
      ...(type === "gallery" ? { gallery_cover: "page_content", card_size: "medium" } : {}),
    },
    version: 0,
    alive: true,
    created_time: now,
    last_edited_time: now,
  };
}

/** Crea una BD. `container` = dónde insertar el bloque; o `convertBlockId` para convertir una página vacía. */
export function createDatabase(opts: {
  inline: boolean;
  viewType?: ViewType;
  title?: string;
  parentId?: ID | null;
  after?: ID;
  convertBlockId?: ID;
  schema?: Record<string, PropertySchema>;
}): Block {
  ensureSpace();
  const now = Date.now();
  const type: BlockType = opts.inline ? "collection_view" : "collection_view_page";
  const existing = opts.convertBlockId ? getBlock(opts.convertBlockId) : undefined;
  const blockId = existing?.id ?? uuid();
  const collId = uuid();
  const schema: Record<string, PropertySchema> = opts.schema ?? {
    title: { name: "Nombre", type: "title" },
    [shortId()]: { name: "Estado", type: "status", options: STATUS_DEFAULT() },
    [shortId()]: { name: "Etiquetas", type: "multi_select", options: [] },
    [shortId()]: { name: "Fecha", type: "date" },
  };
  const collection: Collection = {
    id: collId,
    table: "collection",
    name: opts.title ? [[opts.title]] : existing ? (existing.properties.title ?? []) : [],
    icon: existing?.format.page_icon,
    schema,
    parent_id: blockId,
    version: 0,
    alive: true,
    created_time: now,
    last_edited_time: now,
  };
  const views = [makeView(opts.viewType ?? "table", blockId, collection)];
  const ops: Operation[] = [setOp("collection", collId, [], collection), ...views.map((v) => setOp("collection_view", v.id, [], v))];
  let block: Block;
  if (existing) {
    ops.push(updateOp("block", blockId, [], { type, collection_id: collId, view_ids: views.map((v) => v.id) }));
    block = { ...existing, type, collection_id: collId, view_ids: views.map((v) => v.id) };
  } else {
    const parent = opts.parentId ? getBlock(opts.parentId) : undefined;
    block = {
      ...makeBlock(type, parent ? parent.id : SPACE_ID, parent ? "block" : "space", { collection_id: collId, view_ids: views.map((v) => v.id) }),
      id: blockId,
    };
    ops.unshift(setOp("block", blockId, [], block));
    if (parent) ops.push(op("block", parent.id, ["content"], "listAfter", { id: blockId, after: opts.after }));
    else ops.push(op("space", SPACE_ID, ["pages"], "listAfter", { id: blockId, after: opts.after }));
  }
  store.transact(ops);
  return block;
}

export function addRow(collectionId: ID, properties: Record<string, unknown> = {}): Block {
  const row = makeBlock("page", collectionId, "collection", { properties });
  store.transact([setOp("block", row.id, [], row)]);
  return row;
}

export function setRowProperty(rowId: ID, propId: string, value: unknown) {
  store.transact([setOp("block", rowId, ["properties", propId], value)], { mergeKey: `prop:${rowId}:${propId}` });
}

export function addProperty(collectionId: ID, schema: PropertySchema, viewId?: ID): string {
  const pid = shortId();
  const ops: Operation[] = [setOp("collection", collectionId, ["schema", pid], schema)];
  if (viewId) {
    const v = store.get("collection_view", viewId);
    if (v) ops.push(setOp("collection_view", viewId, ["format", "properties"], [...(v.format.properties ?? []), { property: pid, visible: true }]));
  }
  store.transact(ops);
  return pid;
}

export function updateProperty(collectionId: ID, propId: string, patch: Partial<PropertySchema>) {
  store.transact([updateOp("collection", collectionId, ["schema", propId], patch)]);
}

export function deleteProperty(collectionId: ID, propId: string) {
  if (propId === "title") return;
  store.transact([setOp("collection", collectionId, ["schema", propId], undefined)]);
}

export function updateView(viewId: ID, path: string[], value: unknown, opts?: TransactOptions) {
  store.transact([setOp("collection_view", viewId, path, value)], opts);
}

export function addView(dbBlockId: ID, type: ViewType): CollectionView | undefined {
  const b = getBlock(dbBlockId);
  const c = store.get("collection", b?.collection_id);
  if (!b || !c) return;
  const v = makeView(type, b.id, c);
  store.transact([setOp("collection_view", v.id, [], v), op("block", b.id, ["view_ids"], "listAfter", { id: v.id })]);
  return v;
}

export function deleteView(dbBlockId: ID, viewId: ID) {
  const b = getBlock(dbBlockId);
  if (!b || (b.view_ids ?? []).length <= 1) return;
  store.transact([op("block", b.id, ["view_ids"], "listRemove", { id: viewId }), updateOp("collection_view", viewId, [], { alive: false })]);
}

export function duplicateView(dbBlockId: ID, viewId: ID): CollectionView | undefined {
  const v = store.get("collection_view", viewId);
  if (!v) return;
  const nv: CollectionView = { ...structuredClone(v), id: uuid(), name: `${v.name} (copia)`, version: 0 };
  store.transact([setOp("collection_view", nv.id, [], nv), op("block", dbBlockId, ["view_ids"], "listAfter", { id: nv.id, after: viewId })]);
  return nv;
}

export function setCollectionName(collectionId: ID, name: RichText) {
  store.transact([setOp("collection", collectionId, ["name"], name)], { mergeKey: `cname:${collectionId}` });
}

export function setCollectionIcon(collectionId: ID, icon: string | undefined) {
  store.transact([setOp("collection", collectionId, ["icon"], icon)]);
}
