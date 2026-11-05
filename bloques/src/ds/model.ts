// Bloque «Estructura de datos»: un texto sencillo describe la estructura y se dibuja
// como SVG. Este módulo define los tipos, interpreta el texto y construye las
// estructuras derivadas (ABB por inserción, montículo, trie, tabla hash).

export type DSKind = "array" | "matrix" | "linked" | "stack" | "queue" | "binary" | "bst" | "heap" | "tree" | "trie" | "graph" | "hash";

/** Resaltados: `*` (azul), `+` (verde), `!` (rojo). */
export type Mark = "" | "hl" | "ok" | "bad";

export interface DSData {
  kind: DSKind;
  src: string;
  opts?: {
    /** Lista: "simple" | "doble" | "circular". Montículo: "min" | "max". */
    variant?: string;
    /** Tabla hash: número de cubetas. */
    buckets?: number;
    /** Árboles: mostrar los recorridos. */
    traversals?: boolean;
  };
}

export interface Val {
  text: string;
  mark: Mark;
  /** Posición en la secuencia del texto (ABB y montículo: orden de inserción). */
  i?: number;
}

export interface TNode {
  label: string;
  mark: Mark;
  /** En árboles binarios, `null` = hijo ausente (se reserva su hueco para distinguir izquierda y derecha). */
  children: (TNode | null)[];
  /** Trie: fin de palabra. */
  end?: boolean;
  /** ABB y montículo: posición del valor en la secuencia de inserción. */
  src?: number;
}

export interface GEdge {
  from: string;
  to: string;
  weight?: string;
  directed: boolean;
  mark: Mark;
}

export type Parsed =
  | { kind: "array"; values: Val[]; pointers: { name: string; index: number }[] }
  | { kind: "matrix"; rows: Val[][] }
  | { kind: "linked"; values: Val[]; variant: "simple" | "doble" | "circular" }
  | { kind: "stack" | "queue"; values: Val[] }
  | { kind: "binary" | "bst" | "heap" | "tree" | "trie"; root: TNode | null; array?: Val[]; traversals?: { name: string; seq: string[] }[] }
  | { kind: "graph"; nodes: Val[]; edges: GEdge[]; directed: boolean }
  | { kind: "hash"; buckets: { key: Val; value: string }[][]; numeric: boolean };

export interface ParseResult {
  data: Parsed | null;
  error?: { message: string; line?: number };
  warnings: string[];
}

export const KINDS: { kind: DSKind; label: string; short: string; glyph: string; aliases: string[] }[] = [
  { kind: "array", label: "Arreglo", short: "Arreglo", glyph: "[ ]", aliases: ["arreglo", "array", "vector", "lista"] },
  { kind: "matrix", label: "Matriz", short: "Matriz", glyph: "▦", aliases: ["matriz", "matrix", "2d", "tabla"] },
  { kind: "linked", label: "Lista enlazada", short: "Lista enlazada", glyph: "→", aliases: ["lista enlazada", "linked list", "nodos", "doble", "circular"] },
  { kind: "stack", label: "Pila", short: "Pila", glyph: "≡", aliases: ["pila", "stack", "lifo"] },
  { kind: "queue", label: "Cola", short: "Cola", glyph: "⇇", aliases: ["cola", "queue", "fifo"] },
  { kind: "binary", label: "Árbol binario", short: "Árbol binario", glyph: "⋔", aliases: ["árbol binario", "arbol binario", "binary tree", "leetcode"] },
  { kind: "bst", label: "Árbol binario de búsqueda", short: "ABB", glyph: "⋔", aliases: ["abb", "bst", "árbol de búsqueda", "binary search tree"] },
  { kind: "heap", label: "Montículo", short: "Montículo", glyph: "△", aliases: ["montículo", "monticulo", "heap", "cola de prioridad", "priority queue"] },
  { kind: "tree", label: "Árbol", short: "Árbol", glyph: "⊤", aliases: ["árbol", "arbol", "tree", "jerarquía", "n-ario"] },
  { kind: "trie", label: "Trie", short: "Trie", glyph: "T", aliases: ["trie", "árbol de prefijos", "prefijos"] },
  { kind: "graph", label: "Grafo", short: "Grafo", glyph: "◇", aliases: ["grafo", "graph", "red", "aristas", "vértices"] },
  { kind: "hash", label: "Tabla hash", short: "Tabla hash", glyph: "#", aliases: ["tabla hash", "hash", "hashmap", "diccionario", "mapa"] },
];

export const kindLabel = (k: DSKind) => KINDS.find((x) => x.kind === k)?.label ?? k;

/** Ejemplo de partida de cada tipo (y su sintaxis, comentada con «#»). */
export const EXAMPLES: Record<DSKind, string> = {
  array: "# Valores separados por comas o espacios. * + ! resaltan.\n# Punteros en otra línea: nombre=índice\n[3, 8, *12, 17, 21, 34, 40]\ni=0 medio=3 j=6",
  matrix: "# Una fila por línea\n1 0 0 1\n0 *1 1 0\n0 1 +1 0\n1 0 0 1",
  linked: "# Nodos separados por ->, comas o espacios\n12 -> 7 -> *25 -> 3 -> 18",
  stack: "# De abajo arriba: el último es la cima\n5, 12, 8, *21",
  queue: "# Del frente al final\nAna, Luis, *Marta, Pedro",
  binary: "# padre: hijo izquierdo, hijo derecho  (_ = sin hijo)\n# También vale por niveles, como en LeetCode: [1, 2, 3, null, 4]\n1: 2, 3\n2: 4, _\n3: *5, 6\n4: _, 7",
  bst: "# Se insertan en orden en un árbol de búsqueda\n50 30 70 20 40 60 80 *35",
  heap: "# Se insertan en orden en el montículo\n15 3 17 10 84 19 6 22 9",
  tree: "# padre: hijos (también vale con sangría)\nInicio: Productos, Blog, Contacto\nProductos: *Portátiles, Móviles",
  trie: "# Una palabra por línea (o separadas por comas)\ncasa\ncasco\ncasta\ncama\n*cara",
  graph: "# vértice -> vecinos (dirigido) · vértice: vecinos (no dirigido) · (n) = peso\nA -> B(4), C(2)\nC -> B(1), D(8)\nB -> D(5)\n*D -> E(3)",
  hash: "# clave: valor (o solo la clave)\nmanzana: 3\nplátano: 7\n*cereza: 1\nkiwi: 4\nuva: 9\nmango: 2",
};

export const DEFAULT_OPTS: Record<DSKind, DSData["opts"]> = {
  array: {},
  matrix: {},
  linked: { variant: "simple" },
  stack: {},
  queue: {},
  binary: { traversals: false },
  bst: { traversals: true },
  heap: { variant: "min" },
  tree: { traversals: false },
  trie: {},
  graph: {},
  hash: { buckets: 7 },
};

export function emptyDS(kind: DSKind): DSData {
  return { kind, src: EXAMPLES[kind], opts: { ...DEFAULT_OPTS[kind] } };
}

// ---------------------------------------------------------------------------
// Interpretación del texto
// ---------------------------------------------------------------------------

class DSError extends Error {
  constructor(
    message: string,
    public line?: number,
  ) {
    super(message);
  }
}

/** Líneas útiles (sin comentarios «#» al inicio ni vacías), con su número (1…). */
export function lines(src: string): { text: string; n: number; raw: string }[] {
  return src
    .split(/\r?\n/)
    .map((raw, i) => ({ raw, text: raw.trim(), n: i + 1 }))
    .filter((l) => l.text && !l.text.startsWith("#") && !l.text.startsWith("//"));
}

export function mark(tok: string): Val {
  const m = /^([*+!])(.*)$/.exec(tok);
  const text = (m ? m[2] : tok).trim().replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1");
  return { text, mark: m ? (m[1] === "*" ? "hl" : m[1] === "+" ? "ok" : "bad") : "" };
}

/** Separa valores por comas o espacios; respeta "comillas" (con su marcador delante: *"a b"). */
export function tokens(s: string): string[] {
  const out: string[] = [];
  for (const m of s.matchAll(/([*+!]?)(?:"([^"]*)"|'([^']*)'|([^\s,;"']+))/g)) {
    const quoted = m[2] ?? m[3];
    out.push(quoted !== undefined ? `${m[1]}"${quoted}"` : m[1] + m[4]);
  }
  return out;
}

const stripBrackets = (s: string) => s.replace(/^\s*[[({]\s*/, "").replace(/\s*[\])}]\s*$/, "");
export const isNull = (t: string) => /^(null|none|nil|#|_|-|∅|nulo)$/i.test(t);

export function values(text: string): Val[] {
  return tokens(stripBrackets(text)).map(mark);
}

/** Compara como números si ambos lo son; si no, como texto. */
export function cmp(a: string, b: string): number {
  const x = Number(a.replace(",", "."));
  const y = Number(b.replace(",", "."));
  if (a.trim() !== "" && b.trim() !== "" && Number.isFinite(x) && Number.isFinite(y)) return x - y;
  return a.localeCompare(b, "es");
}

export function parse(d: DSData): ParseResult {
  const warnings: string[] = [];
  try {
    const ls = lines(d.src);
    const data = parseKind(d, ls, warnings);
    return { data, warnings };
  } catch (e) {
    if (e instanceof DSError) return { data: null, error: { message: e.message, line: e.line }, warnings };
    throw e;
  }
}

const LIMIT = 400;

function parseKind(d: DSData, ls: ReturnType<typeof lines>, warnings: string[]): Parsed {
  switch (d.kind) {
    case "array": {
      const vals: Val[] = [];
      const pointers: { name: string; index: number }[] = [];
      for (const l of ls) {
        if (/^[\p{L}_][\p{L}\p{N}_]*\s*[=:]\s*-?\d+(\s*[,;]?\s*[\p{L}_][\p{L}\p{N}_]*\s*[=:]\s*-?\d+)*\s*$/u.test(l.text)) {
          for (const m of l.text.matchAll(/([\p{L}_][\p{L}\p{N}_]*)\s*[=:]\s*(-?\d+)/gu)) pointers.push({ name: m[1], index: Number(m[2]) });
        } else vals.push(...values(l.text));
      }
      for (const p of pointers) if (p.index < 0 || p.index >= vals.length) warnings.push(`El puntero «${p.name}» (${p.index}) está fuera del arreglo.`);
      cap(vals.length);
      return { kind: "array", values: vals, pointers: pointers.filter((p) => p.index >= 0 && p.index < vals.length) };
    }
    case "matrix": {
      let rows: Val[][];
      const joined = ls.map((l) => l.text).join("\n");
      if (/^\s*\[\s*\[/.test(joined)) {
        // [[1,2],[3,4]]
        rows = [...joined.matchAll(/\[([^[\]]*)\]/g)].map((m) => values(m[1]));
      } else rows = ls.map((l) => values(l.text));
      rows = rows.filter((r) => r.length);
      cap(rows.reduce((n, r) => n + r.length, 0));
      const w = Math.max(0, ...rows.map((r) => r.length));
      if (rows.some((r) => r.length !== w)) warnings.push("Las filas no tienen el mismo número de columnas; se completan con huecos.");
      return { kind: "matrix", rows };
    }
    case "linked": {
      const text = ls.map((l) => l.text).join(" ");
      const vals = (/->|→|<->|↔/.test(text) ? text.split(/<->|↔|->|→/).map((t) => t.trim()).filter(Boolean) : tokens(stripBrackets(text)))
        .filter((t) => !isNull(t))
        .map(mark);
      cap(vals.length);
      const v = (d.opts?.variant ?? (/<->|↔/.test(text) ? "doble" : "simple")) as "simple" | "doble" | "circular";
      return { kind: "linked", values: vals, variant: v };
    }
    case "stack":
    case "queue": {
      const vals = ls.flatMap((l) => values(l.text));
      cap(vals.length);
      return { kind: d.kind, values: vals };
    }
    case "binary": {
      let root: TNode | null;
      if (isParentFormat(ls)) root = parentFormat(ls, 2);
      else {
        const toks = ls.flatMap((l) => tokens(stripBrackets(l.text)));
        cap(toks.length);
        root = levelOrder(toks);
      }
      return { kind: "binary", root, traversals: d.opts?.traversals ? binaryTraversals(root) : undefined };
    }
    case "bst": {
      const vals = ls.flatMap((l) => values(l.text)).filter((v) => !isNull(v.text)).map((v, i) => ({ ...v, i }));
      cap(vals.length);
      let root: TNode | null = null;
      for (const v of vals) {
        if (!root) {
          root = leaf(v);
          continue;
        }
        let cur = root;
        for (;;) {
          const c = cmp(v.text, cur.label);
          if (c === 0) {
            warnings.push(`Se ignoró el duplicado «${v.text}».`);
            if (v.mark) cur.mark = v.mark;
            break;
          }
          const side = c < 0 ? 0 : 1;
          const next = cur.children[side];
          if (!next) {
            cur.children[side] = leaf(v);
            break;
          }
          cur = next;
        }
      }
      if (root) prune(root);
      return { kind: "bst", root, traversals: d.opts?.traversals ? binaryTraversals(root) : undefined };
    }
    case "heap": {
      const vals = ls.flatMap((l) => values(l.text)).filter((v) => !isNull(v.text)).map((v, i) => ({ ...v, i }));
      cap(vals.length);
      const max = d.opts?.variant === "max";
      const h: Val[] = [];
      for (const v of vals) {
        h.push(v);
        let i = h.length - 1;
        while (i > 0) {
          const p = (i - 1) >> 1;
          const c = cmp(h[i].text, h[p].text);
          if (max ? c > 0 : c < 0) {
            [h[i], h[p]] = [h[p], h[i]];
            i = p;
          } else break;
        }
      }
      const build = (i: number): TNode | null => (i < h.length ? { label: h[i].text, mark: h[i].mark, src: h[i].i, children: [build(2 * i + 1), build(2 * i + 2)] } : null);
      const root = build(0);
      if (root) prune(root);
      return { kind: "heap", root, array: h, traversals: d.opts?.traversals ? binaryTraversals(root) : undefined };
    }
    case "tree": {
      if (!ls.length) return { kind: "tree", root: null };
      if (isParentFormat(ls)) {
        const root = parentFormat(ls, Infinity);
        return { kind: "tree", root, traversals: d.opts?.traversals ? generalTraversals(root) : undefined };
      }
      const indent = (raw: string) => {
        const m = /^[\t ]*(?:[-*•]\s+)?/.exec(raw.replace(/\t/g, "  "))!;
        const lead = /^[\t ]*/.exec(raw.replace(/\t/g, "  "))![0].length;
        return { lead, text: raw.replace(/\t/g, "  ").slice(m[0].length).trim() };
      };
      const items = ls.map((l) => ({ ...indent(l.raw), n: l.n }));
      cap(items.length);
      const roots: TNode[] = [];
      const stack: { lead: number; node: TNode }[] = [];
      for (const it of items) {
        const v = mark(it.text);
        const node: TNode = { label: v.text, mark: v.mark, children: [] };
        while (stack.length && stack[stack.length - 1].lead >= it.lead) stack.pop();
        if (stack.length) stack[stack.length - 1].node.children.push(node);
        else roots.push(node);
        stack.push({ lead: it.lead, node });
      }
      const root = roots.length === 1 ? roots[0] : { label: "", mark: "" as Mark, children: roots };
      return { kind: "tree", root, traversals: d.opts?.traversals ? generalTraversals(root) : undefined };
    }
    case "trie": {
      const words = ls.flatMap((l) => tokens(l.text)).map(mark).filter((w) => w.text);
      cap(words.reduce((n, w) => n + w.text.length, 0));
      const root: TNode = { label: "", mark: "", children: [] };
      for (const w of words) {
        let cur = root;
        for (const ch of [...w.text.toLowerCase()]) {
          let next = cur.children.find((c) => c!.label === ch) as TNode | undefined;
          if (!next) {
            next = { label: ch, mark: "", children: [] };
            cur.children.push(next);
          }
          if (w.mark) next.mark = w.mark;
          cur = next;
        }
        if (cur !== root) cur.end = true;
      }
      const sortRec = (n: TNode) => {
        n.children.sort((a, b) => a!.label.localeCompare(b!.label, "es"));
        n.children.forEach((c) => sortRec(c!));
      };
      sortRec(root);
      return { kind: "trie", root: words.length ? root : null };
    }
    case "graph": {
      const nodes = new Map<string, Val>();
      const edges: GEdge[] = [];
      const addNode = (v: Val) => {
        const cur = nodes.get(v.text);
        if (!cur) nodes.set(v.text, v);
        else if (v.mark) cur.mark = v.mark;
      };
      for (const l of ls) {
        // A -> B, C(4)   ·   A - B   ·   A: B, C   ·   A <-> B : 3 *
        // Las flechas pueden ir pegadas (A->B); el guion simple, con espacios (A - B), para no partir «Nodo-1».
        const m = /^(.+?)(\s*(?:<->|<-|->|↔|→|←)\s*|\s+(?:--|—|-)\s+|\s*:\s+|:(?=\S))(.*)$/.exec(l.text);
        if (!m || !m[3].trim()) {
          if (/<->|<-|->|↔|→|←|\s--?\s|^--?\s|\s--?$|:\s*$/.test(l.text)) throw new DSError("Falta un extremo de la arista.", l.n);
          for (const t of tokens(l.text)) addNode(mark(t));
          continue;
        }
        const a = mark(m[1]);
        if (!a.text) throw new DSError("Falta un extremo de la arista.", l.n);
        addNode(a);
        const op = m[2].trim();
        // Varios destinos separados por comas; cada uno con su peso «(4)» o «: 4» y su marca.
        for (const item of splitTop(m[3])) {
          const it = /^(.+?)(?:\s*(?::|\(|\[)\s*([^)\]]*?)\s*[)\]]?)?\s*([*+!])?$/.exec(item.trim());
          if (!it) continue;
          const b = mark(it[1]);
          if (!b.text) throw new DSError("Falta un extremo de la arista.", l.n);
          addNode(b);
          const em: Mark = it[3] === "*" ? "hl" : it[3] === "+" ? "ok" : it[3] === "!" ? "bad" : "";
          const weight = it[2]?.trim() || undefined;
          if (op === "<-" || op === "←") edges.push({ from: b.text, to: a.text, weight, directed: true, mark: em });
          else if (op === "<->" || op === "↔") {
            edges.push({ from: a.text, to: b.text, weight, directed: true, mark: em });
            edges.push({ from: b.text, to: a.text, weight, directed: true, mark: em });
          } else edges.push({ from: a.text, to: b.text, weight, directed: op === "->" || op === "→", mark: em });
        }
      }
      cap(nodes.size * 4);
      if (nodes.size > 60) throw new DSError("El grafo tiene más de 60 vértices; divídelo en varios bloques.");
      return { kind: "graph", nodes: [...nodes.values()], edges, directed: edges.some((e) => e.directed) };
    }
    case "hash": {
      const n = Math.max(1, Math.min(31, Math.round(d.opts?.buckets ?? 7)));
      const entries = ls.map((l) => {
        const m = /^(.+?)\s*(?::|=>|=|→|->)\s*(.*)$/.exec(l.text);
        return { key: mark(m ? m[1] : l.text), value: m ? m[2].trim() : "" };
      });
      cap(entries.length);
      const numeric = entries.length > 0 && entries.every((e) => /^-?\d+$/.test(e.key.text));
      const buckets: { key: Val; value: string }[][] = Array.from({ length: n }, () => []);
      const seen = new Set<string>();
      for (const e of entries) {
        if (seen.has(e.key.text)) {
          warnings.push(`La clave «${e.key.text}» está repetida; se actualiza su valor.`);
          for (const b of buckets) for (const x of b) if (x.key.text === e.key.text) x.value = e.value;
          continue;
        }
        seen.add(e.key.text);
        buckets[hashOf(e.key.text, n, numeric)].push(e);
      }
      return { kind: "hash", buckets, numeric };
    }
  }
}

/** Separa por comas que no estén dentro de paréntesis o comillas. */
export function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote = "";
  let cur = "";
  for (const ch of s) {
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if ((ch === "," || ch === ";") && depth === 0) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

/** ¿Está el árbol escrito como «padre: hijos»? (ninguna línea sangrada y alguna con «:»). */
function isParentFormat(ls: { text: string; raw: string }[]): boolean {
  return ls.some((l) => /^[^:]+:/.test(l.text) && !/^\s*\[/.test(l.text)) && ls.every((l) => !/^\s+/.test(l.raw));
}

/**
 * Árbol escrito como «padre: hijo1, hijo2» (una línea por padre). Con `max = 2` es binario:
 * «_» o «null» deja vacío el hueco izquierdo o derecho. La raíz es el nodo que no es hijo de nadie.
 */
function parentFormat(ls: { text: string; n: number }[], max: number): TNode | null {
  const nodes = new Map<string, TNode>();
  const order: string[] = [];
  const parentOf = new Map<string, string>();
  const get = (v: Val): TNode => {
    let n = nodes.get(v.text);
    if (!n) {
      n = { label: v.text, mark: v.mark, children: [] };
      nodes.set(v.text, n);
      order.push(v.text);
    } else if (v.mark) n.mark = v.mark;
    return n;
  };
  for (const l of ls) {
    const m = /^([^:]+):\s*(.*)$/.exec(l.text);
    const head = mark(m ? m[1] : l.text);
    if (!head.text) throw new DSError("Falta el nombre del nodo padre.", l.n);
    const p = get(head);
    if (!m) continue;
    const kids = splitTop(m[2].replace(/^\(\s*|\s*\)$/g, ""));
    if (kids.length > max) throw new DSError(`«${head.text}» tiene ${kids.length} hijos; en un árbol binario son como máximo 2 (izquierdo, derecho).`, l.n);
    if (p.children.some(Boolean)) throw new DSError(`Los hijos de «${head.text}» ya se indicaron en otra línea.`, l.n);
    const slots: (TNode | null)[] = [];
    for (const k of kids) {
      if (isNull(k)) {
        slots.push(null);
        continue;
      }
      const v = mark(k);
      if (v.text === head.text) throw new DSError(`«${v.text}» no puede ser hijo de sí mismo.`, l.n);
      const prev = parentOf.get(v.text);
      if (prev && prev !== head.text) throw new DSError(`«${v.text}» aparece como hijo de «${prev}» y de «${head.text}»; en un árbol cada nodo tiene un solo padre.`, l.n);
      parentOf.set(v.text, head.text);
      slots.push(get(v));
    }
    if (max === 2) {
      while (slots.length < 2) slots.push(null);
      p.children = slots.some(Boolean) ? slots : [];
    } else p.children = slots.filter((x): x is TNode => !!x);
  }
  cap(nodes.size);
  // Ciclos: subiendo por los padres no se puede volver al mismo nodo.
  for (const name of order) {
    const seen = new Set<string>();
    for (let c: string | undefined = name; c; c = parentOf.get(c)) {
      if (seen.has(c)) throw new DSError(`Hay un ciclo que pasa por «${c}»: un árbol no puede tener ciclos.`);
      seen.add(c);
    }
  }
  const roots = order.filter((n) => !parentOf.has(n)).map((n) => nodes.get(n)!);
  if (!roots.length) return null;
  if (roots.length === 1) return roots[0];
  if (max === 2) throw new DSError(`Hay ${roots.length} raíces (${roots.map((r) => r.label).join(", ")}); un árbol binario tiene una sola.`);
  return { label: "", mark: "", children: roots };
}

function cap(n: number) {
  if (n > LIMIT) throw new DSError(`Hay ${n} elementos; el máximo para dibujar es ${LIMIT}.`);
}

const leaf = (v: Val): TNode => ({ label: v.text, mark: v.mark, src: v.i, children: [null, null] });

/** Quita los huecos de los nodos sin hijos (las hojas no reservan sitio). */
function prune(n: TNode) {
  if (n.children.every((c) => !c)) n.children = [];
  else n.children.forEach((c) => c && prune(c));
}

/** Árbol binario a partir del orden por niveles de LeetCode: [1, 2, 3, null, 4]. */
export function levelOrder(toks: string[]): TNode | null {
  if (!toks.length || isNull(toks[0])) return null;
  const first = mark(toks[0]);
  const root: TNode = { label: first.text, mark: first.mark, children: [null, null] };
  const queue = [root];
  let i = 1;
  while (queue.length && i < toks.length) {
    const node = queue.shift()!;
    for (const side of [0, 1]) {
      if (i >= toks.length) break;
      const t = toks[i++];
      if (!isNull(t)) {
        const v = mark(t);
        const c: TNode = { label: v.text, mark: v.mark, children: [null, null] };
        node.children[side] = c;
        queue.push(c);
      }
    }
  }
  prune(root);
  return root;
}

export function hashOf(key: string, n: number, numeric: boolean): number {
  if (numeric) return ((Number(key) % n) + n) % n;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.codePointAt(0)!) % 1_000_000_007;
  return h % n;
}

function binaryTraversals(root: TNode | null): { name: string; seq: string[] }[] {
  const pre: string[] = [];
  const ino: string[] = [];
  const post: string[] = [];
  const kid = (n: TNode, i: number) => n.children[i] ?? null;
  const walk = (n: TNode | null) => {
    if (!n) return;
    pre.push(n.label);
    walk(kid(n, 0));
    ino.push(n.label);
    walk(kid(n, 1));
    post.push(n.label);
  };
  walk(root);
  return [
    { name: "Preorden", seq: pre },
    { name: "Inorden", seq: ino },
    { name: "Postorden", seq: post },
    { name: "Por niveles", seq: levels(root) },
  ];
}

function generalTraversals(root: TNode | null): { name: string; seq: string[] }[] {
  const pre: string[] = [];
  const post: string[] = [];
  const walk = (n: TNode | null) => {
    if (!n) return;
    if (n.label) pre.push(n.label);
    n.children.forEach(walk);
    if (n.label) post.push(n.label);
  };
  walk(root);
  return [
    { name: "Preorden", seq: pre },
    { name: "Postorden", seq: post },
    { name: "Por niveles", seq: levels(root).filter(Boolean) },
  ];
}

function levels(root: TNode | null): string[] {
  const out: string[] = [];
  const q = root ? [root] : [];
  while (q.length) {
    const n = q.shift()!;
    out.push(n.label);
    for (const c of n.children) if (c) q.push(c);
  }
  return out;
}

/** Altura (número de niveles) y número de nodos de un árbol. */
export function treeStats(root: TNode | null): { nodes: number; height: number } {
  if (!root) return { nodes: 0, height: 0 };
  let nodes = 0;
  const h = (n: TNode): number => {
    nodes++;
    return 1 + Math.max(0, ...n.children.filter((c): c is TNode => !!c).map(h));
  };
  const height = h(root);
  return { nodes, height };
}
