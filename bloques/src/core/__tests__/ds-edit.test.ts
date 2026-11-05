import { describe, expect, it } from "vitest";
import { applyDS, elementActions, elementText, globalActions } from "../../ds/edit";
import { EXAMPLES, KINDS, emptyDS, parse, type DSData, type DSKind, type Parsed, type TNode } from "../../ds/model";

/** Aplica una acción y devuelve el nuevo DSData (falla la prueba si hay error). */
function act(d: DSData, ref: string | null, action: string, value?: string): DSData {
  const r = applyDS(d, ref, action, value);
  if ("error" in r) throw new Error(r.error);
  const next = { ...d, src: r.src };
  expect(parse(next).error).toBeUndefined();
  return next;
}
const P = (d: DSData) => parse(d).data as Parsed;
const vals = (d: DSData) => (P(d) as Extract<Parsed, { values: unknown }>).values.map((v) => v.text);
const root = (d: DSData) => (P(d) as Extract<Parsed, { root: TNode | null }>).root;
const inorder = (n: TNode | null): string[] => (n ? [...inorder(n.children[0] ?? null), n.label, ...inorder(n.children[1] ?? null)] : []);
const ds = (kind: DSKind, src: string, opts?: DSData["opts"]): DSData => ({ kind, src, opts: { ...emptyDS(kind).opts, ...opts } });

describe("edición visual: listas", () => {
  it("arreglo: insertar, mover, punteros que se desplazan y eliminar", () => {
    let d = ds("array", "[1, 2, 3]\ni=0 j=2");
    d = act(d, "v:1", "before", "9, 8");
    expect(vals(d)).toEqual(["1", "9", "8", "2", "3"]);
    expect((P(d) as Extract<Parsed, { kind: "array" }>).pointers).toEqual([{ name: "i", index: 0 }, { name: "j", index: 4 }]);
    d = act(d, "v:0", "right");
    expect(vals(d)).toEqual(["9", "1", "8", "2", "3"]);
    d = act(d, "v:4", "delete");
    expect((P(d) as Extract<Parsed, { kind: "array" }>).pointers).toEqual([{ name: "i", index: 0 }]);
    d = act(d, "v:2", "pointer", "medio");
    d = act(d, "v:2", "mark:hl");
    expect(d.src).toBe("[9, 1, *8, 2]\ni=0 medio=2");
  });

  it("pila y cola", () => {
    let s = ds("stack", "1, 2");
    s = act(s, null, "add", "3");
    s = act(s, null, "pop");
    s = act(s, null, "pop");
    expect(vals(s)).toEqual(["1"]);
    let q = ds("queue", "a, b");
    q = act(q, null, "add", "c");
    q = act(q, null, "pop");
    expect(vals(q)).toEqual(["b", "c"]);
    expect("error" in applyDS(ds("stack", ""), null, "pop")).toBe(true);
  });

  it("lista enlazada al inicio y al final; valores con espacios entre comillas", () => {
    let d = ds("linked", "2 -> 3");
    d = act(d, null, "add-first", "1");
    d = act(d, null, "add", '"nodo final"');
    expect(vals(d)).toEqual(["1", "2", "3", "nodo final"]);
    expect(d.src).toBe('1 -> 2 -> 3 -> "nodo final"');
  });

  it("conserva los comentarios del principio", () => {
    const d = act(ds("array", "# mis datos\n1 2"), null, "add", "3");
    expect(d.src).toBe("# mis datos\n[1, 2, 3]");
  });
});

describe("edición visual: árboles", () => {
  it("binario: añadir hijos, intercambiar y eliminar subárbol, en formato «padre: hijos»", () => {
    let d = ds("binary", "1: 2, 3");
    d = act(d, "n:0", "add-right", "5");
    expect(d.src).toBe("1: 2, 3\n2: _, 5");
    d = act(d, "n:0", "swap");
    expect(root(d)!.children[0]!.children[0]!.label).toBe("5");
    d = act(d, "n:1", "add-left", "*7");
    expect(root(d)!.children[1]!.children[0]!.mark).toBe("hl");
    d = act(d, "n:0", "delete");
    expect(root(d)!.children[0]).toBeNull();
    expect(root(d)!.children[1]!.label).toBe("3");
  });

  it("binario con etiquetas repetidas se escribe por niveles", () => {
    let d = ds("binary", "[1, 1, 1]");
    d = act(d, "n:1", "add-left", "1");
    expect(d.src).toBe("[1, 1, 1, null, null, 1]");
    expect(root(d)!.children[1]!.children[0]!.label).toBe("1");
  });

  it("árbol general: hijo, hermano, renombrar y varias raíces", () => {
    let d = ds("tree", EXAMPLES.tree);
    d = act(d, "n:1", "add-child", "Recetas");
    d = act(d, "n:1", "add-sibling", "Tienda");
    d = act(d, "n:", "edit", "Portada");
    const r = root(d)!;
    expect(r.label).toBe("Portada");
    expect(r.children.map((c) => c!.label)).toEqual(["Productos", "Blog", "Tienda", "Contacto"]);
    expect(r.children[1]!.children[0]!.label).toBe("Recetas");
    expect(d.src).toContain("Portada: Productos, Blog, Tienda, Contacto");
    const e = act(ds("tree", ""), null, "add-root", "Raíz");
    expect(root(e)!.label).toBe("Raíz");
    expect(globalActions(ds("tree", "A"), P(ds("tree", "A")))).toEqual([]);
  });

  it("ABB: borrar un nodo con dos hijos usa el sucesor inorden", () => {
    let d = ds("bst", "50 30 70 20 40 60 80");
    d = act(d, "s:0", "delete");
    expect(root(d)!.label).toBe("60");
    expect(inorder(root(d))).toEqual(["20", "30", "40", "60", "70", "80"]);
    d = act(d, null, "add", "65 10");
    expect(inorder(root(d))).toEqual(["10", "20", "30", "40", "60", "65", "70", "80"]);
    const s = root(d)!.children[0]!.src!;
    d = act(d, `s:${s}`, "edit", "45");
    expect(inorder(root(d))).toEqual(["10", "20", "40", "45", "60", "65", "70", "80"]);
  });

  it("montículo: extraer la raíz y eliminar mantienen la propiedad", () => {
    let d = ds("heap", "15 3 17 10 84 19 6 22 9", { variant: "min" });
    d = act(d, null, "extract");
    const arr = () => (P(d) as Extract<Parsed, { array?: unknown }>).array!.map((v) => Number(v.text));
    expect(arr()[0]).toBe(6);
    d = act(d, `s:${(P(d) as Extract<Parsed, { array?: unknown }>).array![2].i}`, "delete");
    const a = arr();
    expect(a.length).toBe(7);
    for (let i = 1; i < a.length; i++) expect(a[(i - 1) >> 1]).toBeLessThanOrEqual(a[i]);
  });

  it("trie: añadir y eliminar palabras", () => {
    let d = ds("trie", "casa\ncama");
    d = act(d, null, "add", "cara, Casa");
    expect(d.src).toBe("casa\ncama\ncara");
    const acts = elementActions(d, P(d), "n:0.0.0.0");
    expect(acts[0].label).toBe("Eliminar «cama»");
    d = act(d, "n:0.0.0.0", "del-word");
    d = act(d, "n:0.0", "del-prefix");
    expect(root(d)).toBeNull();
  });
});

describe("edición visual: grafos, tablas y matrices", () => {
  it("grafo: añadir, conectar, peso, invertir, renombrar y eliminar", () => {
    let d = ds("graph", "A -> B");
    d = act(d, null, "add", "C");
    d = act(d, "g:B", "connect", "C");
    d = act(d, "e:1", "weight", "7");
    expect(d.src).toBe("A -> B\nB -> C(7)");
    d = act(d, "e:1", "reverse");
    d = act(d, "g:A", "edit", "Inicio");
    let g = P(d) as Extract<Parsed, { kind: "graph" }>;
    expect(g.edges).toEqual([
      { from: "Inicio", to: "B", weight: undefined, directed: true, mark: "" },
      { from: "C", to: "B", weight: "7", directed: true, mark: "" },
    ]);
    d = act(d, "e:0", "toggle-dir");
    d = act(d, "g:C", "mark:ok");
    g = P(d) as Extract<Parsed, { kind: "graph" }>;
    expect(g.edges[0].directed).toBe(false);
    expect(g.nodes.find((n) => n.text === "C")!.mark).toBe("ok");
    d = act(d, "g:B", "delete");
    g = P(d) as Extract<Parsed, { kind: "graph" }>;
    expect(g.edges).toEqual([]);
    expect(g.nodes.map((n) => n.text).sort()).toEqual(["C", "Inicio"]);
    expect("error" in applyDS(d, null, "add", "C")).toBe(true);
  });

  it("tabla hash: añadir, actualizar, editar y eliminar", () => {
    let d = ds("hash", "a: 1");
    d = act(d, null, "add", "b: 2");
    d = act(d, null, "add", "a: 5");
    expect(elementText(d, P(d), "k:a")).toBe("a: 5");
    d = act(d, "k:b", "edit", "c: 3");
    d = act(d, "k:a", "delete");
    expect(d.src).toBe("c: 3");
  });

  it("matriz: filas y columnas", () => {
    let d = ds("matrix", "1 2\n3 4");
    d = act(d, "c:0:0", "col-right");
    d = act(d, null, "add-row");
    expect(d.src).toBe("1 0 2\n3 0 4\n0 0 0");
    d = act(d, "c:1:1", "edit", "*9");
    d = act(d, "c:0:2", "del-col");
    d = act(d, "c:2:0", "del-row");
    expect(d.src).toBe("1 0\n3 *9");
  });

  it("todas las acciones de los ejemplos dejan un texto válido", () => {
    for (const k of KINDS) {
      const d = emptyDS(k.kind);
      const p = P(d);
      const refs = [...renderRefs(d)];
      expect(refs.length).toBeGreaterThan(0);
      for (const ref of refs) {
        for (const a of elementActions(d, p, ref)) {
          if (a.id === "connect") continue;
          const r = applyDS(d, ref, a.id, a.input ? "Z" : undefined);
          if ("error" in r) continue; // p. ej. mover más allá del extremo
          expect(parse({ ...d, src: r.src }).error, `${k.kind} ${ref} ${a.id}: ${r.src}`).toBeUndefined();
        }
        for (const m of ["mark:hl", "mark:"]) {
          const r = applyDS(d, ref, m);
          expect("src" in r, `${k.kind} ${ref} ${m}`).toBe(true);
        }
      }
    }
  });
});

import { renderDS } from "../../ds/render";
function renderRefs(d: DSData): Set<string> {
  const svg = renderDS(P(d), { interactive: true }).svg;
  return new Set([...svg.matchAll(/data-ref="([^"]*)"/g)].map((m) => m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")));
}
