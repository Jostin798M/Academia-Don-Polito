import { describe, expect, it } from "vitest";
import { markdownToOps } from "../markdown";
import type { Block } from "../types";
import type { SheetData } from "../../sheet/engine";
import type { StatData } from "../../stats/model";

// Los bloques creados por el importador, por id, a partir de sus operaciones.
function bloques(md: string) {
  const { ops, topIds } = markdownToOps(md, "pagina");
  const porId = new Map(ops.map((o) => [o.id, o.args as Block]));
  return { top: topIds.map((id) => porId.get(id)!), porId };
}

describe("importar apuntes con bloques ricos", () => {
  it("llamada con su texto y bloques adentro", () => {
    const { top, porId } = bloques(":::llamada 📌 **Idea clave.**\nLa media se mueve con los extremos.\n\n- uno\n- dos\n:::\n\nDespués");
    expect(top.map((b) => b.type)).toEqual(["callout", "text"]);
    expect(top[0].format.callout_icon).toBe("📌");
    expect(JSON.stringify(top[0].properties.title)).toContain("Idea clave.");
    // El primer párrafo se une al texto de la llamada; lo demás queda adentro.
    expect(JSON.stringify(top[0].properties.title)).toContain("se mueve con los extremos");
    expect(top[0].content.map((id) => porId.get(id)!.type)).toEqual(["bulleted_list", "bulleted_list"]);
  });

  it("desplegable anidado con una ecuación", () => {
    const { top, porId } = bloques(":::desplegable Ver solución\nPaso 1\n$$\n\\bar{x}=5\n$$\n:::llamada ✅\nListo\n:::\n:::");
    expect(top[0].type).toBe("toggle");
    expect(top[0].content.map((id) => porId.get(id)!.type)).toEqual(["text", "equation", "callout"]);
  });

  it("tabla con barras pasa a hoja de cálculo con encabezado y fórmulas", () => {
    const { top } = bloques("| Clase | f |\n|---|---|\n| 1 | 4 |\n| 2 | 6 |\n| Total | =SUMA(B2:B3) |");
    const h = top[0].properties.sheet as SheetData;
    expect(top[0].type).toBe("sheet");
    expect(h.headerRow).toBe(true);
    expect(h.rows).toBe(4);
    expect(h.cells.B4.v).toBe("=SUMA(B2:B3)");
  });

  it("gráfico estadístico con título, opciones y datos", () => {
    const { top } = bloques("```grafico histogram\ntitulo: Tiempos\nopciones: {\"normal\": false}\nTiempo\n12\n15.5\n9\n```");
    const g = top[0].properties.stat as StatData;
    expect(top[0].type).toBe("stat_chart");
    expect(g.kind).toBe("histogram");
    expect(g.title).toBe("Tiempos");
    expect(g.opts.normal).toBe(false);
    expect(g.table.cols).toEqual(["Tiempo"]);
    expect(g.table.rows.length).toBe(3);
  });

  it("un tipo de gráfico desconocido no rompe la importación", () => {
    const { top } = bloques("```grafico nada\na\n1\n```\nTexto");
    expect(top.map((b) => b.type)).toEqual(["text"]);
  });
});

describe("tablas con barras escapadas", () => {
  it("una barra escapada queda dentro de la celda", () => {
    const { ops, topIds } = markdownToOps("| A | P(D \\| B) |\n|---|---|\n| 1 | 2 |", "pagina");
    const b = ops.find((o) => o.id === topIds[0])!.args as Block;
    const h = b.properties.sheet as SheetData;
    expect(h.cols).toBe(2);
    expect(h.cells.B1.v).toBe("P(D | B)");
  });
});
