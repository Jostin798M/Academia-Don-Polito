import { beforeEach, describe, expect, it } from "vitest";
import * as A from "../actions";
import { store } from "../store";
import { arr, generateTypst, q } from "../../pdf/generate";
import { DEFAULT_PDF_OPTIONS } from "../../pdf/options";

function reset() {
  for (const m of Object.values(store.records)) m.clear();
  A.ensureSpace();
}

describe("generador Typst", () => {
  beforeEach(reset);

  it("escapa cadenas: el texto del usuario nunca se interpreta como código", () => {
    expect(q('a"b\\c\nd')).toBe('"a\\"b\\\\c\\nd"');
    const evil = '"); #set page(fill: red); ("';
    const p = A.createPage({ title: evil });
    A.insertInside(p.id, "text", { properties: { title: [[evil]] } });
    const { main } = generateTypst(p.id, DEFAULT_PDF_OPTIONS);
    // La única aparición de la secuencia peligrosa está escapada dentro de un literal.
    expect(main).not.toMatch(/(?<!\\)"\); #set page/);
    expect(main).toContain('\\"); #set page(fill: red); (\\"');
  });

  it("arrays de un elemento llevan coma final", () => {
    expect(arr(['"x"'])).toBe('("x",)');
    expect(arr([])).toBe("()");
    expect(arr(["a", "b"])).toBe("(a, b)");
  });

  it("expande desplegables cerrados y respeta la opción contraria", () => {
    const p = A.createPage({ title: "T" });
    const t = A.insertInside(p.id, "toggle", { properties: { title: [["cab"]] }, format: { toggle_open: false } });
    A.insertInside(t.id, "text", { properties: { title: [["oculto"]] } });
    expect(generateTypst(p.id, DEFAULT_PDF_OPTIONS).main).toContain('"oculto"');
    expect(generateTypst(p.id, { ...DEFAULT_PDF_OPTIONS, expandToggles: false }).main).not.toContain('"oculto"');
  });

  it("agrupa listas consecutivas y registra ecuaciones e imágenes", () => {
    const p = A.createPage({ title: "T" });
    A.insertInside(p.id, "bulleted_list", { properties: { title: [["a"]] } });
    A.insertInside(p.id, "bulleted_list", { properties: { title: [["b"]] } });
    A.insertInside(p.id, "equation", { properties: { title: [["x^2"]] } });
    A.insertInside(p.id, "image", { format: { display_source: "data:image/png;base64,AAAA" } });
    const g = generateTypst(p.id, DEFAULT_PDF_OPTIONS);
    expect(g.main.match(/list\(marker/g)).toHaveLength(1);
    expect(g.math).toEqual([{ id: "e1", tex: "x^2", display: true }]);
    expect(g.images).toHaveLength(1);
  });

  it("elige estrategia de tabla según el ancho", () => {
    const schema: Record<string, { name: string; type: "title" | "text" }> = { title: { name: "Nombre", type: "title" } };
    for (let i = 0; i < 3; i++) schema["t" + i] = { name: "Texto " + i, type: "text" };
    const narrow = A.createDatabase({ inline: false, title: "N", schema });
    A.addRow(narrow.collection_id!, { title: [["fila"]], t0: [["corto"]] });
    expect(generateTypst(narrow.id, DEFAULT_PDF_OPTIONS).main).toContain("db-table(");
    expect(generateTypst(narrow.id, DEFAULT_PDF_OPTIONS).main).not.toContain("page(flipped");

    const wide: Record<string, { name: string; type: "title" | "text" }> = { title: { name: "Nombre", type: "title" } };
    for (let i = 0; i < 30; i++) wide["t" + i] = { name: "Columna con nombre " + i, type: "text" };
    const big = A.createDatabase({ inline: false, title: "W", schema: wide });
    const row: Record<string, unknown> = { title: [["fila"]] };
    for (let i = 0; i < 30; i++) row["t" + i] = [["un texto bastante largo " + i]];
    A.addRow(big.collection_id!, row);
    // 30 columnas largas no caben ni en apaisado con 7 pt: fichas.
    expect(generateTypst(big.id, DEFAULT_PDF_OPTIONS).main).toContain("db-cards(");
  });

  it("incluye subpáginas como capítulos con enlaces internos", () => {
    const p = A.createPage({ title: "Raíz" });
    const sub = A.createPage({ parentId: p.id, title: "Hija" });
    A.insertInside(sub.id, "text", { properties: { title: [["contenido hija"]] } });
    const g = generateTypst(p.id, { ...DEFAULT_PDF_OPTIONS, subpages: true });
    expect(g.pageCount).toBe(2);
    expect(g.main).toContain("chapter-break()");
    expect(g.main).toContain(`link(label("p-${sub.id}")`);
    expect(generateTypst(p.id, DEFAULT_PDF_OPTIONS).main).not.toContain("contenido hija");
  });
});
