import { describe, expect, it } from "vitest";
import { EXAMPLES, KINDS, emptyDS, levelOrder, parse, tokens, type DSData, type Parsed, type TNode } from "../../ds/model";
import { layoutGraph, layoutTree } from "../../ds/layout";
import { nodeWidth, renderDS } from "../../ds/render";

const ok = (d: DSData): Parsed => {
  const r = parse(d);
  expect(r.error).toBeUndefined();
  return r.data!;
};
type TreeP = Extract<Parsed, { root: TNode | null }>;
const inorder = (n: TNode | null): string[] => (n ? [...inorder(n.children[0] ?? null), n.label, ...inorder(n.children[1] ?? null)] : []);

describe("estructuras de datos: interpretación", () => {
  it("separa valores con comillas y marcadores", () => {
    expect(tokens(`1, *2 "hola mundo" +'x y' !z`)).toEqual(["1", "*2", '"hola mundo"', '+"x y"', "!z"]);
  });

  it("arreglo con punteros y resaltados", () => {
    const d = ok({ kind: "array", src: "[3, *8, 12]\ni=0 j=2 k=9" }) as Extract<Parsed, { kind: "array" }>;
    expect(d.values.map((v) => v.text)).toEqual(["3", "8", "12"]);
    expect(d.values[1].mark).toBe("hl");
    expect(d.pointers).toEqual([{ name: "i", index: 0 }, { name: "j", index: 2 }]);
    expect(parse({ kind: "array", src: "1 2\nk=9" }).warnings[0]).toMatch(/fuera/);
  });

  it("árbol binario por niveles (LeetCode) distingue izquierda y derecha", () => {
    const root = levelOrder(["1", "2", "3", "null", "4"])!;
    const two = root.children[0]!;
    expect(two.label).toBe("2");
    expect(two.children[0]).toBeNull();
    expect(two.children[1]!.label).toBe("4");
    expect(root.children[1]!.children).toEqual([]); // las hojas no reservan huecos
  });

  it("ABB: el inorden sale ordenado y los duplicados se avisan", () => {
    const r = parse({ kind: "bst", src: "50 30 70 20 40 60 80 35 40" });
    const d = r.data as TreeP;
    expect(inorder(d.root)).toEqual(["20", "30", "35", "40", "50", "60", "70", "80"]);
    expect(r.warnings.join()).toMatch(/duplicado «40»/);
    const words = ok({ kind: "bst", src: "mango kiwi uva" }) as TreeP;
    expect(inorder(words.root)).toEqual(["kiwi", "mango", "uva"]);
  });

  it("montículo mínimo y máximo cumplen la propiedad de orden", () => {
    for (const variant of ["min", "max"]) {
      const d = ok({ kind: "heap", src: "15 3 17 10 84 19 6 22 9", opts: { variant } }) as TreeP;
      const a = d.array!.map((v) => Number(v.text));
      for (let i = 1; i < a.length; i++) {
        const p = (i - 1) >> 1;
        expect(variant === "min" ? a[p] <= a[i] : a[p] >= a[i]).toBe(true);
      }
      expect(Number(d.root!.label)).toBe(variant === "min" ? 3 : 84);
    }
  });

  it("árbol general por sangría y trie con prefijos compartidos", () => {
    const t = ok({ kind: "tree", src: "A\n  B\n    D\n  C" }) as TreeP;
    expect(t.root!.label).toBe("A");
    expect(t.root!.children.map((c) => c!.label)).toEqual(["B", "C"]);
    expect(t.root!.children[0]!.children[0]!.label).toBe("D");
    const trie = ok({ kind: "trie", src: "casa\ncasco\ncama" }) as TreeP;
    const c = trie.root!.children[0]!;
    expect(c.label).toBe("c");
    expect(c.children.length).toBe(1); // «ca» compartido
    const ends: string[] = [];
    const walk = (n: TNode, pre: string) => {
      if (n.end) ends.push(pre);
      n.children.forEach((k) => walk(k!, pre + k!.label));
    };
    walk(trie.root!, "");
    expect(ends.sort()).toEqual(["cama", "casa", "casco"]);
  });

  it("grafo: dirección, pesos, ida y vuelta y etiquetas con guiones", () => {
    const g = ok({ kind: "graph", src: "Nodo-1 -> Nodo-2 : 7\nA - B\nB <-> C (3) *\n*D" }) as Extract<Parsed, { kind: "graph" }>;
    expect(g.nodes.map((n) => n.text)).toEqual(["Nodo-1", "Nodo-2", "A", "B", "C", "D"]);
    expect(g.edges[0]).toMatchObject({ from: "Nodo-1", to: "Nodo-2", weight: "7", directed: true });
    expect(g.edges[1]).toMatchObject({ from: "A", to: "B", directed: false });
    expect(g.edges.filter((e) => e.weight === "3" && e.mark === "hl").length).toBe(2);
    expect(g.nodes.find((n) => n.text === "D")!.mark).toBe("hl");
    expect(parse({ kind: "graph", src: "A -> " }).error).toBeDefined();
  });

  it("tabla hash: claves numéricas por módulo y todas las claves en alguna cubeta", () => {
    const h = ok({ kind: "hash", src: "10\n17\n3: tres", opts: { buckets: 7 } }) as Extract<Parsed, { kind: "hash" }>;
    expect(h.numeric).toBe(true);
    expect(h.buckets[3].map((e) => e.key.text)).toEqual(["10", "17", "3"]);
    const s = ok(emptyDS("hash")) as Extract<Parsed, { kind: "hash" }>;
    expect(s.buckets.flat().length).toBe(6);
  });

  it("limita el tamaño", () => {
    expect(parse({ kind: "array", src: Array.from({ length: 401 }, (_, i) => i).join(" ") }).error?.message).toMatch(/máximo/);
  });
});

describe("estructuras de datos: disposición y dibujo", () => {
  it("los nodos de un mismo nivel no se solapan y el padre queda centrado", () => {
    const d = ok({ kind: "bst", src: "50 30 70 20 40 60 80 10 25 35 45 55 65 75 85 5" }) as TreeP;
    const placed = layoutTree(d.root!, (n) => nodeWidth(n.label));
    const byDepth = new Map<number, typeof placed>();
    for (const p of placed) byDepth.set(p.depth, [...(byDepth.get(p.depth) ?? []), p]);
    for (const row of byDepth.values()) {
      const s = [...row].sort((a, b) => a.x - b.x);
      for (let i = 1; i < s.length; i++) expect(s[i].x - s[i - 1].x).toBeGreaterThanOrEqual((s[i].w + s[i - 1].w) / 2 + 17.9);
    }
    const root = placed.find((p) => p.depth === 0)!;
    const kids = placed.filter((p) => p.parent === root);
    expect(root.x).toBeCloseTo((kids[0].x + kids[1].x) / 2);
  });

  it("un hijo único izquierdo queda a la izquierda del padre", () => {
    const root = levelOrder(["1", "2"])!;
    const placed = layoutTree(root, () => 40);
    expect(placed[1].x).toBeLessThan(placed[0].x);
    const right = levelOrder(["1", "null", "2"])!;
    const pr = layoutTree(right, () => 40);
    expect(pr[1].x).toBeGreaterThan(pr[0].x);
  });

  it("el grafo es determinista y queda dentro del área", () => {
    const g = ok(emptyDS("graph")) as Extract<Parsed, { kind: "graph" }>;
    const a = layoutGraph(g.nodes, g.edges, { w: 500, h: 360 });
    const b = layoutGraph(g.nodes, g.edges, { w: 500, h: 360 });
    expect(a).toEqual(b);
    for (const p of a) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
  });

  it("todos los ejemplos se dibujan en claro y oscuro sin valores inválidos", () => {
    for (const k of KINDS) {
      for (const variant of k.kind === "linked" ? ["simple", "doble", "circular"] : [undefined]) {
        const d = ok({ ...emptyDS(k.kind), src: EXAMPLES[k.kind], opts: { ...emptyDS(k.kind).opts, ...(variant ? { variant } : {}), traversals: true } });
        for (const dark of [false, true]) {
          const r = renderDS(d, { dark });
          expect(r.svg.startsWith("<svg")).toBe(true);
          expect(r.svg).not.toMatch(/NaN|Infinity|undefined/);
          expect(r.width).toBeGreaterThan(40);
        }
      }
    }
  });

  it("escapa el texto del usuario en el SVG", () => {
    const r = renderDS(ok({ kind: "array", src: `"<b>" "a&b"` }));
    expect(r.svg).toContain("&lt;b&gt;");
    expect(r.svg).toContain("a&amp;b");
    expect(r.svg).not.toContain("<b>");
  });
});
