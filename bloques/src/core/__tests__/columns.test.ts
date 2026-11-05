import { beforeEach, describe, expect, it } from "vitest";
import { store } from "../store";
import * as A from "../actions";
import { canDropBeside, columnRatios, createColumns, dropBeside, setColumnRatios } from "../columns";
import { pageToMarkdown } from "../markdown";

function reset() {
  for (const m of Object.values(store.records)) m.clear();
  // @ts-expect-error acceso a campos privados para aislar los tests
  store.undoStack = []; store.redoStack = [];
  A.ensureSpace();
}

const text = (pageId: string, t: string) => {
  const b = A.insertInside(pageId, "text");
  A.setTitle(b.id, [[t]]);
  store.breakUndoMerge();
  return b;
};
const kids = (id: string) => A.getBlock(id)!.content.map((c) => A.getBlock(c)!);
const titles = (id: string) => kids(id).map((b) => (b.type === "text" ? b.properties.title?.[0]?.[0] : b.type));

describe("columnas", () => {
  beforeEach(reset);

  it("soltar a la derecha crea dos columnas y Ctrl+Z lo deshace en un paso", () => {
    const p = A.createPage();
    const a = text(p.id, "A");
    text(p.id, "B");
    const c = text(p.id, "C");
    expect(dropBeside([c.id], a.id, "right")).toBe(true);
    const page = kids(p.id);
    expect(page.map((b) => b.type)).toEqual(["column_list", "text"]);
    const [left, right] = kids(page[0].id);
    expect(titles(left.id)).toEqual(["A"]);
    expect(titles(right.id)).toEqual(["C"]);
    expect(columnRatios(page[0])).toEqual([0.5, 0.5]);
    store.undo();
    expect(titles(p.id)).toEqual(["A", "B", "C"]);
  });

  it("soltar junto a un bloque de una columna añade otra columna y reparte el ancho", () => {
    const p = A.createPage();
    const a = text(p.id, "A");
    const b = text(p.id, "B");
    const c = text(p.id, "C");
    dropBeside([b.id], a.id, "right");
    dropBeside([c.id], a.id, "left");
    const list = kids(p.id)[0];
    expect(kids(list.id).map((col) => titles(col.id)[0])).toEqual(["C", "A", "B"]);
    const r = columnRatios(list);
    expect(r.reduce((x, y) => x + y)).toBeCloseTo(1);
    r.forEach((x) => expect(x).toBeCloseTo(1 / 3));
  });

  it("una columna vacía desaparece y una sola columna se deshace", () => {
    const p = A.createPage();
    const a = text(p.id, "A");
    const b = text(p.id, "B");
    const c = text(p.id, "C");
    dropBeside([b.id], a.id, "right");
    dropBeside([c.id], b.id, "right");
    const list = kids(p.id)[0];
    setColumnRatios(list.id, [0.5, 0.3, 0.2]);
    // Mover C fuera: su columna se elimina y las otras ocupan el hueco en proporción.
    A.moveBlock(c.id, list.id, "after");
    const r = columnRatios(A.getBlock(list.id)!);
    expect(r.length).toBe(2);
    expect(r[0]).toBeCloseTo(0.625);
    expect(r[1]).toBeCloseTo(0.375);
    // Borrar B deja una sola columna: la fila se deshace y A vuelve a la página.
    A.deleteBlocks([b.id]);
    expect(titles(p.id)).toEqual(["A", "C"]);
    expect(A.getBlock(list.id)!.alive).toBe(false);
    expect(A.getBlock(a.id)!.parent_id).toBe(p.id);
    store.undo();
    expect(kids(p.id)[0].type).toBe("column_list");
    expect(kids(kids(p.id)[0].id).length).toBe(2);
  });

  it("/2 columnas sustituye un bloque vacío y Mayús+Tab no saca de la columna", () => {
    const p = A.createPage();
    const empty = A.insertInside(p.id, "text");
    const first = createColumns(3, empty.id, empty.id)!;
    const list = kids(p.id)[0];
    expect(list.type).toBe("column_list");
    expect(kids(list.id).length).toBe(3);
    expect(A.getBlock(empty.id)!.alive).toBe(false);
    expect(A.outdent(first, p.id)).toBe(false);
  });

  it("no anida columnas dentro de columnas", () => {
    const p = A.createPage();
    const a = text(p.id, "A");
    const b = text(p.id, "B");
    const t = A.insertInside(p.id, "toggle");
    const inner = A.insertInside(t.id, "text");
    const d = text(p.id, "D");
    dropBeside([b.id], a.id, "right");
    A.moveBlock(t.id, a.id, "after"); // el desplegable entra en la primera columna
    expect(canDropBeside([d.id], inner.id)).toBe(false);
    const list = kids(p.id)[0];
    expect(canDropBeside([list.id], d.id)).toBe(true);
    expect(canDropBeside([list.id], a.id)).toBe(false);
    expect(canDropBeside([a.id], a.id)).toBe(false);
  });

  it("el Markdown recorre las columnas en orden", () => {
    const p = A.createPage({ title: "Doc" });
    const a = text(p.id, "Izquierda");
    const b = text(p.id, "Derecha");
    dropBeside([b.id], a.id, "right");
    expect(pageToMarkdown(p.id)).toContain("Izquierda\n\nDerecha");
  });
});
