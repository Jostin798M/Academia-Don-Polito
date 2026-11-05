import { describe, expect, it } from "vitest";
import katex from "katex";
import { slashToFrac as f } from "../fractions";

describe("fracciones automáticas en ecuaciones", () => {
  it("n/b se escribe como fracción", () => {
    expect(f("n/b")).toBe("\\frac{n}{b}");
    expect(f("1/2 + 3/4")).toBe("\\frac{1}{2} + \\frac{3}{4}");
    expect(f("2x/3")).toBe("\\frac{2x}{3}");
    expect(f("dy/dx")).toBe("\\frac{dy}{dx}");
  });

  it("los paréntesis que rodean el operando se quitan", () => {
    expect(f("(a+b)/(c-d)")).toBe("\\frac{a+b}{c-d}");
    expect(f("{n+1}/2")).toBe("\\frac{n+1}{2}");
    expect(f("[a]/2")).toBe("\\frac{[a]}{2}");
  });

  it("exponentes, raíces y comandos forman parte del operando", () => {
    expect(f("x^2/2")).toBe("\\frac{x^2}{2}");
    expect(f("(a+b)^2/c")).toBe("\\frac{(a+b)^2}{c}");
    expect(f("\\sqrt{x}/2")).toBe("\\frac{\\sqrt{x}}{2}");
    expect(f("\\pi/4")).toBe("\\frac{\\pi}{4}");
    expect(f("e^{x/2}")).toBe("e^{\\frac{x}{2}}");
    expect(f("x_{i}/n")).toBe("\\frac{x_{i}}{n}");
  });

  it("los operadores y los espacios delimitan", () => {
    expect(f("-a/b")).toBe("-\\frac{a}{b}");
    expect(f("y = m/n \\cdot x")).toBe("y = \\frac{m}{n} \\cdot x");
    expect(f("\\sum_{i=1}^{n} i/n")).toBe("\\sum_{i=1}^{n} \\frac{i}{n}");
  });

  it("a/b/c se agrupa por la izquierda y // es una barra normal", () => {
    expect(f("a/b/c")).toBe("\\frac{\\frac{a}{b}}{c}");
    expect(f("a//b")).toBe("a/b");
    expect(f("/2")).toBe("/2");
  });

  it("no toca el texto ni lo que no tiene barras", () => {
    expect(f("\\text{km/h}")).toBe("\\text{km/h}");
    expect(f("\\frac{a}{b}")).toBe("\\frac{a}{b}");
    expect(f("\\left(a+b\\right)/2")).toBe("\\frac{\\left(a+b\\right)}{2}");
    expect(f("\\begin{matrix} a/b & c \\\\ d & e \\end{matrix}")).toBe("\\begin{matrix} \\frac{a}{b} & c \\\\ d & e \\end{matrix}");
  });

  it("el resultado es TeX válido para KaTeX", () => {
    for (const s of ["n/b", "(x+1)/(x-1)", "a/b/c", "\\int_0^1 x^2/2 \\, dx", "f'(x)/g(x)", "\\left[ a/b \\right]"]) {
      expect(() => katex.renderToString(f(s), { throwOnError: true })).not.toThrow();
    }
  });
});
