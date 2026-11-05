import { describe, expect, it } from "vitest";
import { frequencyTable, histogramBins, kde, normalInv, parseNum, qqPoints, quantile, regression, stemLeaf, summary } from "../../stats/stats";

describe("estadística descriptiva", () => {
  it("media, mediana, moda, varianza y cuartiles (tipo 7, como Excel y R)", () => {
    const s = summary([2, 4, 4, 4, 5, 5, 7, 9])!;
    expect(s.n).toBe(8);
    expect(s.mean).toBe(5);
    expect(s.median).toBe(4.5);
    expect(s.mode).toEqual([4]);
    expect(s.variance).toBeCloseTo(32 / 7, 10);
    expect(s.sdP).toBe(2);
    expect(s.q1).toBe(4);
    expect(s.q3).toBe(5.5);
    expect(s.iqr).toBe(1.5);
    expect(summary([1, 2, 3])!.mode).toEqual([]);
    expect(summary([])).toBeNull();
    expect(quantile([1, 2, 3, 4], 0.25)).toBe(1.75);
  });

  it("asimetría y curtosis como COEFICIENTE.ASIMETRIA y CURTOSIS de Excel", () => {
    const s = summary([3, 4, 5, 2, 3, 4, 5, 6, 4, 7])!;
    expect(s.skew).toBeCloseTo(0.359543, 5);
    expect(s.kurt).toBeCloseTo(-0.151799637, 5);
  });

  it("atípicos de Tukey: leves (1,5·RIC) y extremos (3·RIC), y bigotes", () => {
    const s = summary([1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 100])!;
    expect(s.q1).toBe(3.5);
    expect(s.q3).toBe(8.5);
    expect(s.upperFence).toBe(16);
    expect(s.outliers).toEqual([]);
    expect(s.extremes).toEqual([100]);
    expect(s.whiskerHi).toBe(15);
    const t = summary([10, 11, 12, 12, 13, 13, 14, 15, 18])!; // RIC 2: valla 17, extremo > 20
    expect(t.outliers).toEqual([18]);
    expect(t.extremes).toEqual([]);
    expect(t.whiskerHi).toBe(15);
  });

  it("clases del histograma: Sturges, ancho «bonito» y cada dato en su clase", () => {
    const data = Array.from({ length: 100 }, (_, i) => i + 0.5);
    const b = histogramBins(data, "sturges");
    expect(b.counts.reduce((a, c) => a + c, 0)).toBe(100);
    expect(b.width).toBe(20); // 99,5/8 ≈ 12,4 → 20 (paso «bonito»)
    expect(b.edges[0]).toBe(0);
    expect(histogramBins(data, "manual", 4).counts).toEqual([25, 25, 25, 25]);
    const ft = frequencyTable(histogramBins([1, 2, 2, 3, 3, 3], "manual", 2));
    expect(ft.at(-1)!.Fi).toBe(6);
    expect(ft.at(-1)!.Hi).toBeCloseTo(1);
    expect(ft[0].mark).toBe(1.5);
  });

  it("normal inversa, Q-Q y densidad", () => {
    expect(normalInv(0.975)).toBeCloseTo(1.959964, 5);
    expect(normalInv(0.5)).toBeCloseTo(0, 9);
    expect(normalInv(0.001)).toBeCloseTo(-3.090232, 5);
    const qq = qqPoints([3, 1, 2]);
    expect(qq.map((p) => p.v)).toEqual([1, 2, 3]);
    expect(qq[1].z).toBeCloseTo(0, 9);
    const d = kde([1, 2, 3, 4, 5], 50);
    const area = d.y.reduce((a, y, i) => (i ? a + ((y + d.y[i - 1]) / 2) * (d.x[i] - d.x[i - 1]) : a), 0);
    expect(area).toBeCloseTo(1, 2);
  });

  it("regresión lineal y correlación", () => {
    const r = regression([1, 2, 3, 4], [2, 4, 6, 8])!;
    expect(r.slope).toBe(2);
    expect(r.intercept).toBe(0);
    expect(r.r).toBeCloseTo(1, 12);
    expect(regression([1, 1], [2, 3])).toBeNull();
  });

  it("tallo y hojas", () => {
    const st = stemLeaf([12, 15, 21, 23, 23, 38]);
    expect(st.rows).toEqual([
      { stem: 1, leaves: [2, 5] },
      { stem: 2, leaves: [1, 3, 3] },
      { stem: 3, leaves: [8] },
    ]);
    expect(st.key).toBe("1 | 2 = 12");
  });

  it("números en formato español o inglés", () => {
    expect(parseNum("3,5")).toBe(3.5);
    expect(parseNum("1.234,5")).toBe(1234.5);
    expect(parseNum("1,234.5")).toBe(1234.5);
    expect(parseNum(" -2e3 ")).toBe(-2000);
    expect(parseNum("12%")).toBe(12);
    expect(parseNum("abc")).toBeNaN();
    expect(parseNum("")).toBeNaN();
  });
});

import { STAT_KINDS, categories, emptyStat, numericGroups, pairs, parsePasted } from "../../stats/model";
import { renderStat } from "../../stats/render";
import { DARK, LIGHT } from "../../sheet/chart";

describe("gráficos estadísticos: datos y dibujo", () => {
  it("pegar desde Excel: cabecera, tabuladores y decimales con coma", () => {
    const t = parsePasted("Grupo A\tGrupo B\n5,5\t6\n7\t\n")!;
    expect(t.cols).toEqual(["Grupo A", "Grupo B"]);
    expect(numericGroups(t).map((g) => g.values)).toEqual([[5.5, 7], [6]]);
    expect(parsePasted("Color\nrojo\nazul", true)!.cols).toEqual(["Color"]);
    expect(parsePasted("1;2\n3;4")!.rows).toEqual([["1", "2"], ["3", "4"]]);
  });

  it("categorías: series numéricas o recuento de una columna de texto", () => {
    expect(categories({ cols: ["Mes", "A"], rows: [["Ene", "3"], ["Feb", "5"]] })).toMatchObject({ labels: ["Ene", "Feb"], series: [{ name: "A", values: [3, 5] }], counted: false });
    expect(categories({ cols: ["Color"], rows: [["rojo"], ["azul"], ["rojo"]] })).toMatchObject({ labels: ["rojo", "azul"], series: [{ values: [2, 1] }], counted: true });
    expect(pairs({ cols: ["x", "y", "g"], rows: [["1", "2", "a"], ["2", "3", "b"], ["x", "1", "a"]] }).groups.map((g) => g.name)).toEqual(["a", "b"]);
  });

  it("los 12 tipos se dibujan en claro y oscuro, sin valores inválidos y con zonas de tooltip", () => {
    for (const k of STAT_KINDS) {
      for (const theme of [LIGHT, DARK]) {
        const r = renderStat(emptyStat(k.kind), theme);
        expect(r.empty, k.kind).toBeUndefined();
        expect(r.svg).not.toMatch(/NaN|Infinity|undefined/);
        if (k.kind !== "stem") expect(r.hits.length, k.kind).toBeGreaterThan(0);
      }
    }
    expect(renderStat({ ...emptyStat("box"), table: { cols: ["A"], rows: [["x"]] } }, LIGHT).empty).toBeTruthy();
  });

  it("escapa el texto de la tabla en el SVG", () => {
    const r = renderStat({ ...emptyStat("bar"), table: { cols: ["<b>", "v"], rows: [["<i>&", "1"]] } }, LIGHT);
    expect(r.svg).toContain("&lt;i&gt;&amp;");
    expect(r.svg).not.toContain("<i>");
  });
});
