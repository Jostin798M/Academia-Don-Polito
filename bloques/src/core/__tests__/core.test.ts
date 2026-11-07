import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { applyOperation, invertOperation, type Operation } from "../ops";
import { store } from "../store";
import * as A from "../actions";
import { concat, fromMarkdown, normalize, plain, rangeHasMark, slice, toggleMark, toMarkdown } from "../richtext";
import { evaluateFormula } from "../formula";
import { aggregate, groupRows, queryView } from "../query";
import { markdownToOps, pageToMarkdown } from "../markdown";
import { IndexedDBPersistence } from "../../persistence/idb";
import type { Block } from "../types";

function reset() {
  for (const m of Object.values(store.records)) m.clear();
  // @ts-expect-error acceso a campos privados para aislar los tests
  store.undoStack = []; store.redoStack = [];
  A.ensureSpace();
}

describe("operaciones", () => {
  const rec = { id: "a", table: "block", content: ["x", "y"], properties: {}, format: {} } as unknown as Block;
  it("listAfter / listBefore / listRemove", () => {
    const op = (command: Operation["command"], args: unknown): Operation => ({ table: "block", id: "a", path: ["content"], command, args });
    expect((applyOperation(rec, op("listAfter", { id: "z", after: "x" })) as Block).content).toEqual(["x", "z", "y"]);
    expect((applyOperation(rec, op("listBefore", { id: "z" })) as Block).content).toEqual(["z", "x", "y"]);
    expect((applyOperation(rec, op("listAfter", { id: "x" })) as Block).content).toEqual(["y", "x"]);
    expect((applyOperation(rec, op("listRemove", { id: "x" })) as Block).content).toEqual(["y"]);
  });
  it("es inmutable y la inversa restaura", () => {
    const o: Operation = { table: "block", id: "a", path: ["properties", "title"], command: "set", args: [["hola"]] };
    const inv = invertOperation(rec, o);
    const next = applyOperation(rec, o)!;
    expect(rec.properties.title).toBeUndefined();
    expect(applyOperation(next, inv)).toEqual(rec);
  });
});

describe("store y acciones", () => {
  beforeEach(reset);
  it("crea páginas, deshace y rehace", () => {
    const p = A.createPage({ title: "Uno" });
    expect(A.getSpace().pages).toContain(p.id);
    store.undo();
    expect(A.getBlock(p.id)).toBeUndefined();
    expect(A.getSpace().pages).not.toContain(p.id);
    store.redo();
    expect(A.pageTitle(A.getBlock(p.id))).toBe("Uno");
  });
  it("agrupa la escritura en un solo paso de deshacer", () => {
    const p = A.createPage();
    const t = A.insertInside(p.id, "text");
    A.setTitle(t.id, [["h"]]);
    A.setTitle(t.id, [["ho"]]);
    A.setTitle(t.id, [["hol"]]);
    store.undo();
    expect(A.getBlock(t.id)!.properties.title).toBeUndefined();
  });
  it("indenta y desindenta con la semántica de Notion", () => {
    const p = A.createPage();
    const a = A.insertInside(p.id, "bulleted_list");
    const b = A.insertAfter(a.id, "bulleted_list")!;
    const c = A.insertAfter(b.id, "bulleted_list")!;
    expect(A.indent(b.id)).toBe(true);
    expect(A.getBlock(a.id)!.content).toEqual([b.id]);
    expect(A.indent(c.id)).toBe(true); // pasa a ser hijo de a, después de b
    expect(A.getBlock(a.id)!.content).toEqual([b.id, c.id]);
    // Desindentar b: c (hermano posterior) pasa a ser hijo de b
    expect(A.outdent(b.id, p.id)).toBe(true);
    expect(A.getBlock(p.id)!.content).toEqual([a.id, b.id]);
    expect(A.getBlock(b.id)!.content).toEqual([c.id]);
    expect(A.getBlock(c.id)!.parent_id).toBe(b.id);
  });
  it("convertir en conserva propiedades", () => {
    const p = A.createPage();
    const t = A.insertInside(p.id, "to_do", { properties: { checked: true, title: [["x"]] } });
    A.turnInto(t.id, "header");
    A.turnInto(t.id, "to_do");
    expect(A.getBlock(t.id)!.properties.checked).toBe(true);
  });
  it("papelera: borrar, restaurar y borrar definitivamente", () => {
    const p = A.createPage({ title: "P" });
    const sub = A.createPage({ parentId: p.id, title: "Sub" });
    A.deleteBlocks([p.id]);
    expect(A.trashedPages().map((b) => b.id)).toEqual([p.id]);
    A.restorePage(p.id);
    expect(A.getSpace().pages).toContain(p.id);
    A.deleteBlocks([p.id]);
    A.deletePermanently(p.id);
    expect(A.getBlock(p.id)).toBeUndefined();
    expect(A.getBlock(sub.id)).toBeUndefined();
  });
  it("duplica páginas con bases de datos", () => {
    const db = A.createDatabase({ inline: false, title: "Tareas" });
    A.addRow(db.collection_id!, { title: [["fila"]] });
    const [copy] = A.duplicateBlocks([db.id]);
    const c2 = A.getBlock(copy)!.collection_id!;
    expect(c2).not.toBe(db.collection_id);
    expect(A.collectionRows(c2)).toHaveLength(1);
  });
  it("mover dentro de sí mismo no hace nada", () => {
    const p = A.createPage();
    const c = A.createPage({ parentId: p.id });
    A.moveBlock(p.id, c.id, "inside");
    expect(A.getBlock(p.id)!.parent_table).toBe("space");
  });
});

describe("texto enriquecido", () => {
  it("normaliza, corta y alterna marcas", () => {
    const rt = normalize([["Hola "], ["mundo"]]);
    expect(rt).toEqual([["Hola mundo"]]);
    const b = toggleMark(rt, 5, 10, ["b"]);
    expect(b).toEqual([["Hola "], ["mundo", [["b"]]]]);
    expect(rangeHasMark(b, 5, 10, "b")).toBe(true);
    expect(toggleMark(b, 5, 10, ["b"])).toEqual([["Hola mundo"]]);
    expect(plain(slice(b, 3, 7))).toBe("a mu");
    expect(concat([["a"]], [["b"]])).toEqual([["ab"]]);
  });
  it("Markdown de ida y vuelta", () => {
    const rt = fromMarkdown("**negrita** y *cursiva* con `código` y [enlace](https://x.com)");
    expect(toMarkdown(rt)).toBe("**negrita** y *cursiva* con `código` y [enlace](https://x.com)");
  });
});

describe("fórmulas", () => {
  const ctx = (props: Record<string, unknown>) => ({ id: "r", prop: (n: string) => (props[n] ?? null) as never });
  it("aritmética, lógica y métodos", () => {
    expect(evaluateFormula("1 + 2 * 3 ^ 2", ctx({}))).toBe(19);
    expect(evaluateFormula('if(prop("N") > 5, "alto", "bajo")', ctx({ N: 7 }))).toBe("alto");
    expect(evaluateFormula('prop("T").length()', ctx({ T: ["a", "b"] }))).toBe(2);
    expect(evaluateFormula('prop("T").map(current + "!").join(",")', ctx({ T: ["a", "b"] }))).toBe("a!,b!");
    expect(evaluateFormula("lets(a, 2, b, a * 3, a + b)", ctx({}))).toBe(8);
    expect(evaluateFormula('"x".upper() + repeat("-", 2)', ctx({}))).toBe("X--");
    expect(evaluateFormula("[3, 1, 2].sort().reverse()", ctx({}))).toEqual([3, 2, 1]);
    expect(evaluateFormula("true ? 1 : 2", ctx({}))).toBe(1);
  });
  it("fechas", () => {
    const d = new Date(2026, 0, 31);
    expect(evaluateFormula('dateAdd(prop("D"), 1, "months").month()', ctx({ D: d }))).toBe(3); // 31 ene + 1 mes = 3 mar
    expect(evaluateFormula('dateBetween(prop("A"), prop("B"), "days")', ctx({ A: new Date(2026, 0, 10), B: new Date(2026, 0, 1) }))).toBe(9);
    expect(evaluateFormula('formatDate(prop("D"), "YYYY-MM-DD")', ctx({ D: d }))).toBe("2026-01-31");
  });
  it("errores claros", () => {
    expect(() => evaluateFormula("foo(1)", ctx({}))).toThrow(/desconocida/);
    expect(() => evaluateFormula("1 +", ctx({}))).toThrow();
  });
});

describe("consultas de BD", () => {
  beforeEach(reset);
  it("filtra, ordena, agrupa y calcula", () => {
    const db = A.createDatabase({
      inline: false,
      schema: {
        title: { name: "Nombre", type: "title" },
        n: { name: "Puntos", type: "number" },
        s: { name: "Estado", type: "select", options: [{ id: "o1", value: "A", color: "red" }, { id: "o2", value: "B", color: "blue" }] },
        f: { name: "Doble", type: "formula", formula: 'prop("Puntos") * 2' },
      },
    });
    const cid = db.collection_id!;
    A.addRow(cid, { title: [["x"]], n: 3, s: "o1" });
    A.addRow(cid, { title: [["y"]], n: 10, s: "o2" });
    A.addRow(cid, { title: [["z"]], n: 1 });
    const c = store.get("collection", cid)!;
    const v = store.get("collection_view", db.view_ids![0])!;
    const view = { ...v, query: { filter: { operator: "and" as const, filters: [{ property: "f", op: "gt" as const, value: 4 }] }, sort: [{ property: "n", direction: "descending" as const }] } };
    expect(queryView(c, view).map((r) => A.pageTitle(r))).toEqual(["y", "x"]);
    const groups = groupRows(A.collectionRows(cid), c, "s")!;
    expect(groups.map((g) => g.rows.length)).toEqual([1, 1, 1]);
    expect(aggregate(A.collectionRows(cid), c, "n", "sum")).toBe("14");
    expect(aggregate(A.collectionRows(cid), c, "s", "percent_not_empty")).toBe("66.7 %");
  });
});

describe("markdown", () => {
  beforeEach(reset);
  it("importa listas anidadas y exporta", () => {
    const p = A.createPage({ title: "Doc" });
    const { ops, topIds } = markdownToOps("# Título\n\n- uno\n  - dos\n- [x] hecho\n\n```js\nlet a = 1\n```\n\n---", p.id);
    store.transact([...ops, A.setOp("block", p.id, ["content"], topIds)]);
    const blocks = A.getBlock(p.id)!.content.map((id) => A.getBlock(id)!);
    expect(blocks.map((b) => b.type)).toEqual(["header", "bulleted_list", "to_do", "code", "divider"]);
    expect(blocks[1].content).toHaveLength(1);
    const md = pageToMarkdown(p.id);
    expect(md).toContain("- uno\n    - dos");
    expect(md).toContain("- [x] hecho");
    expect(md).toContain("```js\nlet a = 1\n```");
  });
});

describe("persistencia IndexedDB", () => {
  it("guarda y carga registros, y borra los eliminados", async () => {
    const p = new IndexedDBPersistence("test-db");
    const rec = { table: "space" as const, id: "s", data: { id: "s", table: "space", name: "x", pages: [], favorites: [], version: 1, alive: true, created_time: 0, last_edited_time: 0 } as never };
    await p.save([rec], [{ id: "t", time: 0, operations: [] }]);
    expect(await p.load()).toEqual([rec]);
    await p.save([{ table: "space", id: "s", data: null }], []);
    expect(await p.load()).toEqual([]);
  });
});

describe("potencia dentro de una negrita", () => {
  const texto = (md: string) => fromMarkdown(md).map((s) => s[0]).join("");
  const codigos = (md: string) => fromMarkdown(md).filter((s) => (s[1] ?? []).some((m) => m[0] === "c")).map((s) => s[0]);

  it("no confunde ** de código con el cierre de la negrita", () => {
    const md = "**`**` potencia:** `2 ** 3` da 8.";
    expect(texto(md)).toBe("** potencia: 2 ** 3 da 8.");
    expect(codigos(md)).toEqual(["**", "2 ** 3"]);
  });

  it("muestra expresiones con varias potencias", () => {
    expect(codigos("- **`2 ** 3 ** 2`:** Resultado: `512`".slice(2))).toEqual(["2 ** 3 ** 2", "512"]);
  });

  it("sigue leyendo la negrita normal", () => {
    const [primero] = fromMarkdown("**Hola** mundo");
    expect(primero[0]).toBe("Hola");
    expect((primero[1] ?? []).some((m) => m[0] === "b")).toBe(true);
  });
});

describe("Pizarras en los módulos", () => {
  it("una pizarra con «Tema 1» en el título no reemplaza al apunte del tema", async () => {
    const { apunteDeTema } = await import("../../ui/plataforma/modelo");
    const curso = { modulos: [{ id: "m", titulo: "Tema 1", publicado: true, items: [
      { id: "pz", tipo: "apunte", titulo: "Pizarra del Tema 1", pizarra: true },
      { id: "ap", tipo: "apunte", titulo: "Apunte del Tema 1" },
    ] }] } as never;
    expect(apunteDeTema(curso, 1, false)?.id).toBe("ap");
  });
});
