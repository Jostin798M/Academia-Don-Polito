// Edición visual de estructuras de datos. Cada acción reinterpreta el texto, cambia el
// modelo y lo vuelve a escribir: el texto sigue siendo la fuente y se puede editar a mano.
//
// Referencias de los elementos (las mismas que pone el dibujo en data-ref):
//   v:i      valor i de un arreglo, lista, pila o cola
//   c:f:c    celda de una matriz
//   n:ruta   nodo de un árbol o trie (índices de hijo desde la raíz: "", "0", "0.1"…)
//   s:i      valor i de la secuencia de inserción (ABB y montículo)
//   g:A      vértice A · e:i arista i (orden de interpretación)
//   k:clave  entrada de una tabla hash

import { cmp, isNull, lines, mark, parse, tokens, values, type DSData, type GEdge, type Mark, type Parsed, type TNode, type Val } from "./model";

export interface DSAction {
  id: string;
  label: string;
  /** Texto de ayuda del campo si la acción necesita un valor. */
  input?: string;
  danger?: boolean;
  title?: string;
}

export const MARK_OPTIONS: { mark: Mark; label: string }[] = [
  { mark: "", label: "Sin resaltar" },
  { mark: "hl", label: "Azul" },
  { mark: "ok", label: "Verde" },
  { mark: "bad", label: "Rojo" },
];

type Result = { src: string } | { error: string };

// ---------------------------------------------------------------------------
// Escritura
// ---------------------------------------------------------------------------

const markChar = (m: Mark) => (m === "hl" ? "*" : m === "ok" ? "+" : m === "bad" ? "!" : "");
/** Entre comillas si el texto se confundiría con la sintaxis. */
const q = (t: string) => (/[\s,;:"'()[\]]|^[*+!]|^$/.test(t) || isNull(t) ? `"${t.replace(/"/g, "'")}"` : t);
/** Valor con su marca; acepta un valor (`text`) o un nodo (`label`). */
const fv = (v: { text: string; mark: Mark } | TNode) => markChar(v.mark) + q("label" in v ? v.label : v.text);

/** Comentarios del principio del texto: se conservan al reescribirlo. */
function withHeader(src: string, body: string): string {
  const head: string[] = [];
  for (const l of src.split(/\r?\n/)) {
    if (/^\s*(#|\/\/)/.test(l)) head.push(l);
    else if (l.trim()) break;
  }
  return [...head, body].filter((x) => x !== "").join("\n");
}

const seqOf = (src: string): Val[] => lines(src).flatMap((l) => values(l.text)).filter((v) => !isNull(v.text));

function serializeBinary(root: TNode | null): string {
  if (!root) return "";
  const all: TNode[] = [];
  const walk = (n: TNode) => {
    all.push(n);
    n.children.forEach((c) => c && walk(c));
  };
  walk(root);
  const unique = new Set(all.map((n) => n.label)).size === all.length && all.every((n) => !n.label.includes(":"));
  if (unique) {
    // «padre: izquierdo, derecho», por niveles.
    const out: string[] = [];
    const queue = [root];
    while (queue.length) {
      const n = queue.shift()!;
      const [l, r] = [n.children[0] ?? null, n.children[1] ?? null];
      const head = n === root ? fv(n) : q(n.label);
      if (l || r) out.push(`${head}: ${l ? fv(l) : "_"}${r ? `, ${fv(r)}` : ""}`);
      else if (n === root) out.push(head);
      if (l) queue.push(l);
      if (r) queue.push(r);
    }
    return out.join("\n");
  }
  // Con etiquetas repetidas, por niveles como en LeetCode.
  const out: string[] = [];
  const queue: (TNode | null)[] = [root];
  while (queue.length) {
    const n = queue.shift()!;
    out.push(n ? fv(n) : "null");
    if (n) queue.push(n.children[0] ?? null, n.children[1] ?? null);
  }
  while (out[out.length - 1] === "null") out.pop();
  return `[${out.join(", ")}]`;
}

function serializeTree(root: TNode | null): string {
  if (!root) return "";
  const roots = root.label === "" && root.children.length ? (root.children.filter(Boolean) as TNode[]) : [root];
  const all: TNode[] = [];
  const walk = (n: TNode) => {
    all.push(n);
    n.children.forEach((c) => c && walk(c));
  };
  roots.forEach(walk);
  const unique = new Set(all.map((n) => n.label)).size === all.length && all.every((n) => !n.label.includes(":"));
  if (unique) {
    const out: string[] = [];
    for (const r of roots) {
      const queue = [r];
      while (queue.length) {
        const n = queue.shift()!;
        const kids = n.children.filter(Boolean) as TNode[];
        const head = n === r ? fv(n) : q(n.label);
        if (kids.length) out.push(`${head}: ${kids.map(fv).join(", ")}`);
        else if (n === r) out.push(head);
        queue.push(...kids);
      }
    }
    return out.join("\n");
  }
  const out: string[] = [];
  const ind = (n: TNode, d: number) => {
    out.push("  ".repeat(d) + fv(n));
    n.children.forEach((c) => c && ind(c, d + 1));
  };
  roots.forEach((r) => ind(r, 0));
  return out.join("\n");
}

function serializeGraph(nodes: Val[], edges: GEdge[]): string {
  const byName = new Map(nodes.map((v) => [v.text, v]));
  const mentioned = new Set<string>();
  const name = (t: string) => {
    if (mentioned.has(t)) return q(t);
    mentioned.add(t);
    return fv(byName.get(t) ?? { text: t, mark: "" });
  };
  const item = (e: GEdge) => `${name(e.to)}${e.weight ? `(${e.weight})` : ""}${e.mark ? ` ${markChar(e.mark)}` : ""}`;
  const out: string[] = [];
  for (const v of nodes) {
    const dir = edges.filter((e) => e.from === v.text && e.directed);
    const und = edges.filter((e) => e.from === v.text && !e.directed);
    if (dir.length) out.push(`${name(v.text)} -> ${dir.map(item).join(", ")}`);
    if (und.length) out.push(`${name(v.text)}: ${und.map(item).join(", ")}`);
  }
  for (const v of nodes) if (!mentioned.has(v.text)) out.push(name(v.text));
  return out.join("\n");
}

// ---------------------------------------------------------------------------
// Utilidades de árboles
// ---------------------------------------------------------------------------

function nodeAt(root: TNode | null, path: string): TNode | null {
  if (!root) return null;
  if (path === "") return root;
  let cur: TNode | null = root;
  for (const i of path.split(".").map(Number)) cur = cur?.children[i] ?? null;
  return cur;
}
const parentPath = (path: string) => (path.includes(".") ? path.slice(0, path.lastIndexOf(".")) : "");
const lastIndex = (path: string) => Number(path.split(".").pop());

function bstFrom(seq: Val[]): TNode | null {
  let root: TNode | null = null;
  seq.forEach((v, i) => {
    const node: TNode = { label: v.text, mark: v.mark, src: i, children: [null, null] };
    if (!root) return void (root = node);
    let cur: TNode = root;
    for (;;) {
      const c = cmp(v.text, cur.label);
      if (c === 0) {
        if (v.mark) cur.mark = v.mark;
        return;
      }
      const side = c < 0 ? 0 : 1;
      const next: TNode | null = cur.children[side];
      if (!next) return void (cur.children[side] = node);
      cur = next;
    }
  });
  return root;
}

/** Borrado de un ABB como en los libros: con dos hijos, se sustituye por el sucesor inorden. */
function bstDelete(root: TNode | null, src: number): TNode | null {
  if (!root) return null;
  if (root.src === src) {
    const [l, r] = [root.children[0] ?? null, root.children[1] ?? null];
    if (!l) return r;
    if (!r) return l;
    let succ = r;
    while (succ.children[0]) succ = succ.children[0]!;
    const repl: TNode = { ...root, label: succ.label, mark: succ.mark, src: succ.src };
    repl.children = [l, bstDelete(r, succ.src!)];
    return repl;
  }
  root.children = [bstDelete(root.children[0] ?? null, src), bstDelete(root.children[1] ?? null, src)];
  return root;
}

function preorder(n: TNode | null, out: Val[] = []): Val[] {
  if (!n) return out;
  out.push({ text: n.label, mark: n.mark });
  preorder(n.children[0] ?? null, out);
  preorder(n.children[1] ?? null, out);
  return out;
}

function siftDown(h: Val[], i: number, max: boolean) {
  const better = (a: number, b: number) => (max ? cmp(h[a].text, h[b].text) > 0 : cmp(h[a].text, h[b].text) < 0);
  for (;;) {
    const l = 2 * i + 1;
    const r = l + 1;
    let m = i;
    if (l < h.length && better(l, m)) m = l;
    if (r < h.length && better(r, m)) m = r;
    if (m === i) return;
    [h[i], h[m]] = [h[m], h[i]];
    i = m;
  }
}
function siftUp(h: Val[], i: number, max: boolean) {
  while (i > 0) {
    const p = (i - 1) >> 1;
    const c = cmp(h[i].text, h[p].text);
    if (max ? c > 0 : c < 0) {
      [h[i], h[p]] = [h[p], h[i]];
      i = p;
    } else return;
  }
}

function hashEntries(src: string): { key: Val; value: string }[] {
  return lines(src).map((l) => {
    const m = /^(.+?)\s*(?::|=>|=|→|->)\s*(.*)$/.exec(l.text);
    return { key: mark(m ? m[1] : l.text), value: m ? m[2].trim() : "" };
  });
}
const serializeHash = (es: { key: Val; value: string }[]) => es.map((e) => (e.value ? `${fv(e.key)}: ${e.value}` : fv(e.key))).join("\n");

// ---------------------------------------------------------------------------
// Acciones disponibles
// ---------------------------------------------------------------------------

const EDIT: DSAction = { id: "edit", label: "Editar", input: "Nuevo valor" };
const DEL: DSAction = { id: "delete", label: "Eliminar", danger: true };

export function elementActions(d: DSData, parsed: Parsed, ref: string): DSAction[] {
  const [t, ...restParts] = ref.split(":");
  const rest = restParts.join(":");
  switch (d.kind) {
    case "array": {
      const i = Number(rest);
      const p = parsed.kind === "array" ? parsed.pointers.filter((x) => x.index === i) : [];
      return [
        EDIT,
        { id: "before", label: "Insertar antes", input: "Valores" },
        { id: "after", label: "Insertar después", input: "Valores" },
        { id: "left", label: "←", title: "Mover a la izquierda" },
        { id: "right", label: "→", title: "Mover a la derecha" },
        p.length ? { id: "unpointer", label: `Quitar ${p.map((x) => x.name).join(", ")}` } : { id: "pointer", label: "Puntero aquí", input: "Nombre: i, j, medio…" },
        DEL,
      ];
    }
    case "linked":
      return [EDIT, { id: "before", label: "Insertar antes", input: "Valores" }, { id: "after", label: "Insertar después", input: "Valores" }, DEL];
    case "stack":
    case "queue":
      return [EDIT, DEL];
    case "matrix":
      return [EDIT, { id: "row-below", label: "+ Fila debajo" }, { id: "col-right", label: "+ Columna" }, { id: "del-row", label: "Quitar fila", danger: true }, { id: "del-col", label: "Quitar columna", danger: true }];
    case "binary": {
      const n = parsed.kind === "binary" ? nodeAt(parsed.root, rest) : null;
      const out: DSAction[] = [EDIT];
      if (!n?.children[0]) out.push({ id: "add-left", label: "+ Hijo izquierdo", input: "Valor del hijo izquierdo" });
      if (!n?.children[1]) out.push({ id: "add-right", label: "+ Hijo derecho", input: "Valor del hijo derecho" });
      if (n?.children.some(Boolean)) out.push({ id: "swap", label: "⇄", title: "Intercambiar hijos" });
      out.push({ ...DEL, label: n?.children.some(Boolean) ? "Eliminar con sus hijos" : "Eliminar" });
      return out;
    }
    case "bst":
      return [{ ...EDIT, label: "Cambiar valor", title: "Se quita y se inserta el nuevo valor" }, { ...DEL, title: "Borrado de ABB: con dos hijos ocupa su lugar el sucesor inorden" }];
    case "heap":
      return [{ ...DEL, title: "Se sustituye por el último y se reordena" }];
    case "tree": {
      const isRoot = parsed.kind === "tree" && !!parsed.root && parsed.root.label !== "" && rest === "";
      const n = parsed.kind === "tree" ? nodeAt(parsed.root, rest) : null;
      return [
        EDIT,
        { id: "add-child", label: "+ Hijo", input: "Nombre del hijo" },
        ...(isRoot ? [] : [{ id: "add-sibling", label: "+ Hermano", input: "Nombre del hermano" }]),
        { ...DEL, label: n?.children.length ? "Eliminar con sus hijos" : "Eliminar" },
      ];
    }
    case "trie": {
      const { prefix, end } = triePrefix(parsed, rest);
      return end ? [{ id: "del-word", label: `Eliminar «${prefix}»`, danger: true }] : [{ id: "del-prefix", label: `Eliminar palabras con «${prefix}»`, danger: true }];
    }
    case "graph":
      if (t === "g") return [{ ...EDIT, label: "Renombrar", input: "Nuevo nombre" }, { id: "connect", label: "Conectar con…", title: "Luego haz clic en el vértice de destino" }, DEL];
      {
        const e = parsed.kind === "graph" ? parsed.edges[Number(rest)] : undefined;
        return [
          { id: "weight", label: e?.weight ? `Peso: ${e.weight}` : "Poner peso", input: "Peso (vacío para quitarlo)" },
          ...(e?.directed ? [{ id: "reverse", label: "⇄", title: "Invertir el sentido" }] : []),
          { id: "toggle-dir", label: e?.directed ? "No dirigida" : "Dirigida" },
          DEL,
        ];
      }
    case "hash":
      return [{ ...EDIT, input: "clave: valor" }, DEL];
  }
}

export function globalActions(d: DSData, parsed: Parsed | null): DSAction[] {
  const empty = !parsed || ("root" in parsed && !parsed.root);
  switch (d.kind) {
    case "array":
      return [{ id: "add", label: "Añadir", input: "Valores (separados por comas)" }];
    case "matrix":
      return [{ id: "add-row", label: "+ Fila" }, { id: "add-col", label: "+ Columna" }];
    case "linked":
      return [{ id: "add", label: "Al final", input: "Valores para la lista" }, { id: "add-first", label: "Al inicio", input: "Valores para la lista" }];
    case "stack":
      return [{ id: "add", label: "Apilar", input: "Valor a apilar" }, { id: "pop", label: "Desapilar" }];
    case "queue":
      return [{ id: "add", label: "Encolar", input: "Valor a encolar" }, { id: "pop", label: "Desencolar" }];
    case "binary":
    case "tree":
      return empty ? [{ id: "add-root", label: "Añadir raíz", input: "Valor de la raíz" }] : [];
    case "bst":
      return [{ id: "add", label: "Insertar", input: "Valores a insertar" }];
    case "heap":
      return [{ id: "add", label: "Insertar", input: "Valores a insertar" }, { id: "extract", label: "Extraer raíz" }];
    case "trie":
      return [{ id: "add", label: "Añadir", input: "Palabras" }];
    case "graph":
      return [{ id: "add", label: "Añadir vértice", input: "Nombre del vértice" }];
    case "hash":
      return [{ id: "add", label: "Añadir", input: "clave: valor" }];
  }
}

/** Texto actual del elemento (para el campo de «Editar»). */
export function elementText(d: DSData, parsed: Parsed, ref: string): string {
  const [t, ...r] = ref.split(":");
  const rest = r.join(":");
  if (t === "v" && "values" in parsed) return parsed.values[Number(rest)]?.text ?? "";
  if (t === "c" && parsed.kind === "matrix") {
    const [i, j] = rest.split(":").map(Number);
    return parsed.rows[i]?.[j]?.text ?? "";
  }
  if (t === "n" && "root" in parsed) return nodeAt(parsed.root, rest)?.label ?? "";
  if (t === "s") return seqOf(d.src)[Number(rest)]?.text ?? "";
  if (t === "g") return rest;
  if (t === "e" && parsed.kind === "graph") return parsed.edges[Number(rest)]?.weight ?? "";
  if (t === "k") {
    const e = hashEntries(d.src).find((x) => x.key.text === rest);
    return e ? (e.value ? `${e.key.text}: ${e.value}` : e.key.text) : "";
  }
  return "";
}

function triePrefix(parsed: Parsed, path: string): { prefix: string; end: boolean } {
  if (!("root" in parsed) || !parsed.root) return { prefix: "", end: false };
  let cur: TNode | null = parsed.root;
  let prefix = "";
  for (const i of path === "" ? [] : path.split(".").map(Number)) {
    cur = cur?.children[i] ?? null;
    prefix += cur?.label ?? "";
  }
  return { prefix, end: !!cur?.end };
}

// ---------------------------------------------------------------------------
// Aplicar una acción
// ---------------------------------------------------------------------------

export function applyDS(d: DSData, ref: string | null, action: string, value = ""): Result {
  const res = parse(d);
  if (!res.data) return { error: "Corrige primero el error del texto." };
  const parsed = res.data;
  const markTo = action.startsWith("mark:") ? (action.slice(5) as Mark) : null;
  const [t, ...r] = (ref ?? "").split(":");
  const rest = r.join(":");
  const vin = () => values(value);
  const one = () => mark(value.trim().replace(/^"(.*)"$/, "$1"));
  const done = (body: string): Result => ({ src: withHeader(d.src, body) });
  const needValue = () => ({ error: "Escribe un valor." });

  switch (d.kind) {
    case "array":
    case "linked":
    case "stack":
    case "queue": {
      if (!("values" in parsed)) break;
      const vals = parsed.values.map((v) => ({ ...v }));
      let pointers = parsed.kind === "array" ? parsed.pointers.map((p) => ({ ...p })) : [];
      const i = Number(rest);
      const shift = (at: number, by: number) => {
        pointers = pointers.flatMap((p) => (by < 0 && p.index === at ? [] : [{ ...p, index: p.index >= at + (by < 0 ? 1 : 0) ? p.index + by : p.index }]));
      };
      if (markTo !== null) vals[i].mark = markTo;
      else
        switch (action) {
          case "edit": {
            if (!value.trim()) return needValue();
            vals[i] = { ...one(), mark: one().mark || vals[i].mark };
            break;
          }
          case "before":
          case "after": {
            const add = vin();
            if (!add.length) return needValue();
            const at = action === "before" ? i : i + 1;
            vals.splice(at, 0, ...add);
            for (let k = 0; k < add.length; k++) shift(at, 1);
            break;
          }
          case "left":
          case "right": {
            const j = action === "left" ? i - 1 : i + 1;
            if (j < 0 || j >= vals.length) return { error: "Ya está en el extremo." };
            [vals[i], vals[j]] = [vals[j], vals[i]];
            break;
          }
          case "pointer": {
            const name = value.trim().replace(/[^\p{L}\p{N}_]/gu, "");
            if (!name || !/^[\p{L}_]/u.test(name)) return { error: "El nombre del puntero empieza por una letra (i, j, medio…)." };
            pointers = [...pointers.filter((p) => p.name !== name), { name, index: i }];
            break;
          }
          case "unpointer":
            pointers = pointers.filter((p) => p.index !== i);
            break;
          case "delete":
            vals.splice(i, 1);
            shift(i, -1);
            break;
          case "add":
          case "add-first": {
            const add = vin();
            if (!add.length) return needValue();
            if (action === "add-first") {
              vals.unshift(...add);
              for (let k = 0; k < add.length; k++) shift(0, 1);
            } else vals.push(...add);
            break;
          }
          case "pop":
            if (!vals.length) return { error: d.kind === "stack" ? "La pila está vacía." : "La cola está vacía." };
            if (d.kind === "stack") vals.pop();
            else vals.shift();
            break;
          default:
            return { error: "Acción no disponible." };
        }
      const list = vals.map(fv);
      if (d.kind === "array") return done(`[${list.join(", ")}]${pointers.length ? "\n" + pointers.map((p) => `${p.name}=${p.index}`).join(" ") : ""}`);
      if (d.kind === "linked") return done(list.join(" -> "));
      return done(list.join(", "));
    }
    case "matrix": {
      if (parsed.kind !== "matrix") break;
      const rows = parsed.rows.map((row) => row.map((v) => ({ ...v })));
      const cols = Math.max(1, ...rows.map((x) => x.length));
      const [i, j] = rest.split(":").map(Number);
      const zero = (): Val => ({ text: "0", mark: "" });
      if (markTo !== null) rows[i][j].mark = markTo;
      else
        switch (action) {
          case "edit":
            if (!value.trim()) return needValue();
            rows[i][j] = { ...one(), mark: one().mark || rows[i][j].mark };
            break;
          case "row-below":
          case "add-row":
            rows.splice(action === "add-row" ? rows.length : i + 1, 0, Array.from({ length: cols }, zero));
            break;
          case "col-right":
          case "add-col":
            for (const row of rows.length ? rows : [[]]) row.splice(action === "add-col" ? row.length : j + 1, 0, zero());
            if (!rows.length) rows.push([zero()]);
            break;
          case "del-row":
            rows.splice(i, 1);
            break;
          case "del-col":
            for (const row of rows) row.splice(j, 1);
            break;
          default:
            return { error: "Acción no disponible." };
        }
      return done(rows.filter((row) => row.length).map((row) => row.map(fv).join(" ")).join("\n"));
    }
    case "binary":
    case "tree": {
      if (!("root" in parsed)) break;
      let root = parsed.root;
      const binary = d.kind === "binary";
      if (action === "add-root") {
        if (!value.trim()) return needValue();
        const v = one();
        root = { label: v.text, mark: v.mark, children: [] };
        return done(binary ? serializeBinary(root) : serializeTree(root));
      }
      const n = nodeAt(root, rest);
      if (!n) return { error: "Ese nodo ya no existe." };
      if (markTo !== null) n.mark = markTo;
      else
        switch (action) {
          case "edit": {
            if (!value.trim()) return needValue();
            const v = one();
            n.label = v.text;
            if (v.mark) n.mark = v.mark;
            break;
          }
          case "add-left":
          case "add-right": {
            if (!value.trim()) return needValue();
            const v = one();
            const side = action === "add-left" ? 0 : 1;
            const kids: (TNode | null)[] = [n.children[0] ?? null, n.children[1] ?? null];
            kids[side] = { label: v.text, mark: v.mark, children: [] };
            n.children = kids;
            break;
          }
          case "swap":
            n.children = [n.children[1] ?? null, n.children[0] ?? null];
            break;
          case "add-child": {
            if (!value.trim()) return needValue();
            const v = one();
            n.children.push({ label: v.text, mark: v.mark, children: [] });
            break;
          }
          case "add-sibling": {
            if (!value.trim()) return needValue();
            const v = one();
            const parent = nodeAt(root, parentPath(rest));
            if (!parent || rest === "") return { error: "La raíz no tiene hermanos." };
            parent.children.splice(lastIndex(rest) + 1, 0, { label: v.text, mark: v.mark, children: [] });
            break;
          }
          case "delete": {
            if (rest === "") {
              root = null;
              break;
            }
            const parent = nodeAt(root, parentPath(rest))!;
            if (binary) parent.children[lastIndex(rest)] = null;
            else parent.children.splice(lastIndex(rest), 1);
            if (parent.children.every((c) => !c)) parent.children = [];
            // Una raíz virtual (varias raíces) con una sola raíz real pasa a ser esa raíz.
            if (root && root.label === "" && root.children.length === 1) root = root.children[0];
            break;
          }
          default:
            return { error: "Acción no disponible." };
        }
      return done(binary ? serializeBinary(root) : serializeTree(root));
    }
    case "bst": {
      let seq = seqOf(d.src);
      const i = Number(rest);
      if (markTo !== null) {
        seq[i].mark = markTo;
        return done(seq.map(fv).join(" "));
      }
      switch (action) {
        case "add": {
          const add = vin();
          if (!add.length) return needValue();
          seq.push(...add);
          return done(seq.map(fv).join(" "));
        }
        case "delete":
        case "edit": {
          if (action === "edit" && !value.trim()) return needValue();
          seq = preorder(bstDelete(bstFrom(seq), i));
          if (action === "edit") seq.push({ ...one(), mark: one().mark || seqOf(d.src)[i].mark });
          return done(seq.map(fv).join(" "));
        }
      }
      return { error: "Acción no disponible." };
    }
    case "heap": {
      if (parsed.kind !== "heap") break;
      const max = d.opts?.variant === "max";
      const seq = seqOf(d.src);
      const i = Number(rest);
      if (markTo !== null) {
        seq[i].mark = markTo;
        return done(seq.map(fv).join(" "));
      }
      switch (action) {
        case "add": {
          const add = vin();
          if (!add.length) return needValue();
          return done([...seq, ...add].map(fv).join(" "));
        }
        case "extract":
        case "delete": {
          // Se escribe el arreglo del montículo: insertarlo en orden reproduce el mismo montículo.
          const h = (parsed.array ?? []).map((v) => ({ text: v.text, mark: v.mark, i: v.i }));
          if (!h.length) return { error: "El montículo está vacío." };
          const k = action === "extract" ? 0 : h.findIndex((v) => v.i === i);
          if (k < 0) return { error: "Ese nodo ya no existe." };
          const last = h.pop()!;
          if (k < h.length) {
            h[k] = last;
            siftDown(h, k, max);
            siftUp(h, k, max);
          }
          return done(h.map(fv).join(" "));
        }
      }
      return { error: "Acción no disponible." };
    }
    case "trie": {
      let words = lines(d.src).flatMap((l) => tokens(l.text)).map(mark).filter((w) => w.text);
      if (action === "add") {
        const add = tokens(value).map(mark).filter((w) => w.text);
        if (!add.length) return needValue();
        words.push(...add.filter((w) => !words.some((x) => x.text.toLowerCase() === w.text.toLowerCase())));
        return done(words.map(fv).join("\n"));
      }
      const { prefix, end } = triePrefix(parsed, rest);
      const hit = (w: Val) => (end && markTo !== null ? w.text.toLowerCase() === prefix : w.text.toLowerCase().startsWith(prefix));
      if (markTo !== null) words = words.map((w) => (hit(w) ? { ...w, mark: markTo } : w));
      else if (action === "del-word") words = words.filter((w) => w.text.toLowerCase() !== prefix);
      else if (action === "del-prefix") words = words.filter((w) => !w.text.toLowerCase().startsWith(prefix));
      else return { error: "Acción no disponible." };
      return done(words.map(fv).join("\n"));
    }
    case "graph": {
      if (parsed.kind !== "graph") break;
      let nodes = parsed.nodes.map((v) => ({ ...v }));
      let edges = parsed.edges.map((e) => ({ ...e }));
      const exists = (x: string) => nodes.some((v) => v.text === x);
      if (action === "add") {
        const v = one();
        if (!v.text) return needValue();
        if (exists(v.text)) return { error: `Ya existe el vértice «${v.text}».` };
        nodes.push(v);
      } else if (t === "g") {
        const name = rest;
        if (!exists(name)) return { error: "Ese vértice ya no existe." };
        if (markTo !== null) nodes = nodes.map((v) => (v.text === name ? { ...v, mark: markTo } : v));
        else if (action === "edit") {
          const v = one();
          if (!v.text) return needValue();
          if (v.text !== name && exists(v.text)) return { error: `Ya existe el vértice «${v.text}».` };
          nodes = nodes.map((x) => (x.text === name ? { ...x, text: v.text, mark: v.mark || x.mark } : x));
          edges = edges.map((e) => ({ ...e, from: e.from === name ? v.text : e.from, to: e.to === name ? v.text : e.to }));
        } else if (action === "delete") {
          nodes = nodes.filter((v) => v.text !== name);
          edges = edges.filter((e) => e.from !== name && e.to !== name);
        } else if (action === "connect") {
          const to = value;
          if (!exists(to)) return { error: "Elige un vértice de destino." };
          const directed = edges.length ? edges.filter((e) => e.directed).length * 2 >= edges.length : true;
          if (edges.some((e) => (e.from === name && e.to === to) || (!directed && !e.directed && e.from === to && e.to === name))) return { error: "Esa arista ya existe." };
          edges.push({ from: name, to, directed, mark: "" });
        } else return { error: "Acción no disponible." };
      } else if (t === "e") {
        const k = Number(rest);
        const e = edges[k];
        if (!e) return { error: "Esa arista ya no existe." };
        if (markTo !== null) e.mark = markTo;
        else if (action === "weight") e.weight = value.trim().replace(/[()]/g, "") || undefined;
        else if (action === "reverse") [e.from, e.to] = [e.to, e.from];
        else if (action === "toggle-dir") e.directed = !e.directed;
        else if (action === "delete") edges.splice(k, 1);
        else return { error: "Acción no disponible." };
      } else return { error: "Acción no disponible." };
      return done(serializeGraph(nodes, edges));
    }
    case "hash": {
      let es = hashEntries(d.src);
      const entry = (s: string) => {
        const m = /^(.+?)\s*(?::|=>|=|→|->)\s*(.*)$/.exec(s.trim());
        return { key: mark(m ? m[1] : s.trim()), value: m ? m[2].trim() : "" };
      };
      if (action === "add") {
        if (!value.trim()) return needValue();
        const e = entry(value);
        const cur = es.find((x) => x.key.text === e.key.text);
        if (cur) cur.value = e.value;
        else es.push(e);
      } else {
        const idx = es.findIndex((x) => x.key.text === rest);
        if (idx < 0) return { error: "Esa clave ya no existe." };
        if (markTo !== null) es[idx].key.mark = markTo;
        else if (action === "edit") {
          if (!value.trim()) return needValue();
          const e = entry(value);
          if (e.key.text !== rest && es.some((x) => x.key.text === e.key.text)) return { error: `Ya existe la clave «${e.key.text}».` };
          es[idx] = { key: { ...e.key, mark: e.key.mark || es[idx].key.mark }, value: e.value };
        } else if (action === "delete") es = es.filter((_, k) => k !== idx);
        else return { error: "Acción no disponible." };
      }
      return done(serializeHash(es));
    }
  }
  return { error: "Acción no disponible." };
}
