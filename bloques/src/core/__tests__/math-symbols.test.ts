import { describe, expect, it } from "vitest";
import katex from "katex";
import { MATH_GROUPS, insertTemplate, previewTex, searchSymbols } from "../../ui/editor/mathSymbols";

describe("símbolos matemáticos", () => {
  it("todos los símbolos y plantillas son TeX válido para KaTeX", () => {
    const all = MATH_GROUPS.flatMap((g) => g.symbols);
    expect(all.length).toBeGreaterThan(120);
    for (const s of all) expect(() => katex.renderToString(previewTex(s.tex), { throwOnError: true }), s.tex).not.toThrow();
    expect(new Set(all.map((s) => s.tex)).size).toBe(all.length);
  });

  it("insertar un símbolo en el cursor; con una letra detrás deja un espacio", () => {
    expect(insertTemplate("x = ", 4, 4, "\\alpha")).toEqual({ value: "x = \\alpha", caret: 10 });
    expect(insertTemplate("2x", 1, 1, "\\pi")).toEqual({ value: "2\\pi x", caret: 5 });
  });

  it("plantillas: el cursor va al primer hueco y la selección entra en él", () => {
    expect(insertTemplate("", 0, 0, "\\frac{#}{#}")).toEqual({ value: "\\frac{}{}", caret: 6 });
    // Con «a+b» seleccionado, va al numerador y el cursor salta al denominador.
    expect(insertTemplate("a+b", 0, 3, "\\frac{#}{#}")).toEqual({ value: "\\frac{a+b}{}", caret: 11 });
    expect(insertTemplate("x", 0, 1, "\\sqrt{#}")).toEqual({ value: "\\sqrt{x}", caret: 8 });
  });

  it("buscar por nombre sin tildes", () => {
    expect(searchSymbols("sigma").map((s) => s.tex)).toEqual(expect.arrayContaining(["\\sigma", "\\Sigma", "\\sum_{#}^{#}"]));
    expect(searchSymbols("raiz").map((s) => s.tex)).toEqual(["\\sqrt{#}", "\\sqrt[#]{#}"]);
    expect(searchSymbols("omega").map((s) => s.tex)).toEqual(["\\omega", "\\Omega"]);
  });
});
