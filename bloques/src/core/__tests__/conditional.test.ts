import { describe, expect, it } from "vitest";
import { computeSheetWithEngine, type SheetData } from "../../sheet/engine";
import { computeConditional, type CFRule } from "../../sheet/conditional";
import { jsDateToSerial } from "../../sheet/values";

function run(cells: Record<string, string>, cf: CFRule[], theme: "light" | "dark" = "light") {
  const data: SheetData = { rows: 20, cols: 6, cells: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, { v }])), cf };
  const { computed, engine } = computeSheetWithEngine(data);
  return computeConditional(cf, computed, engine, theme);
}
const col = { A1: "10", A2: "50", A3: "30", A4: "-20", A5: "50" };

describe("formato condicional", () => {
  it("valor de la celda: mayor que, entre y operando con fórmula relativa", () => {
    const r = run({ ...col, B1: "20", B2: "60", B3: "10" }, [
      { id: "1", range: "A1:A5", type: "cell", op: "gt", v1: "25", style: { bg: "green" } },
      { id: "2", range: "A1:A3", type: "cell", op: "lt", v1: "=B1", style: { b: true } },
    ]);
    expect([...r.keys()].filter((k) => r.get(k)?.style?.bg === "green").sort()).toEqual(["A2", "A3", "A5"]);
    // =B1 se desplaza como en Excel: A1<B1 (10<20) y A2<B2 (50<60); A3 (30) no es < B3 (10).
    expect(r.get("A1")?.style?.b).toBe(true);
    expect(r.get("A2")?.style?.b).toBe(true);
    expect(r.get("A3")?.style?.b).toBeUndefined();
  });
  it("prioridad y detener si es verdadero", () => {
    const r = run(col, [
      { id: "1", range: "A1:A5", type: "cell", op: "gte", v1: "50", style: { bg: "red" }, stopIfTrue: true },
      { id: "2", range: "A1:A5", type: "cell", op: "gt", v1: "0", style: { bg: "blue", b: true } },
    ]);
    expect(r.get("A2")?.style).toEqual({ bg: "red" });
    expect(r.get("A3")?.style).toEqual({ bg: "blue", b: true });
  });
  it("duplicados, superiores y promedio", () => {
    const dup = run(col, [{ id: "1", range: "A1:A5", type: "dup", mode: "duplicate", style: { bg: "yellow" } }]);
    expect([...dup.keys()].sort()).toEqual(["A2", "A5"]);
    const top = run(col, [{ id: "1", range: "A1:A5", type: "top", n: 2, style: { b: true } }]);
    expect([...top.keys()].sort()).toEqual(["A2", "A5"]);
    const avg = run(col, [{ id: "1", range: "A1:A5", type: "average", mode: "below", style: { b: true } }]);
    expect([...avg.keys()].sort()).toEqual(["A1", "A4"]); // promedio 24
  });
  it("texto y fechas", () => {
    const today = new Date();
    const s = Math.floor(jsDateToSerial(today));
    const r = run({ A1: "Pendiente", A2: "Hecho", B1: "=HOY()", B2: String(s - 30) }, [
      { id: "1", range: "A1:A2", type: "text", op: "contains", text: "pend", style: { color: "red" } },
      { id: "2", range: "B1:B2", type: "date", period: "today", style: { b: true } },
    ]);
    expect(r.has("A1") && !r.has("A2")).toBe(true);
    expect(r.has("B1") && !r.has("B2")).toBe(true);
  });
  it("fórmula con referencias mixtas (=$B1>100)", () => {
    const r = run({ A1: "x", B1: "150", A2: "y", B2: "50" }, [{ id: "1", range: "A1:B2", type: "formula", formula: "=$B1>100", style: { bg: "green" } }]);
    expect([...r.keys()].sort()).toEqual(["A1", "B1"]);
  });
  it("barras con negativos, escalas e iconos", () => {
    const bars = run(col, [{ id: "1", range: "A1:A5", type: "bar" }]);
    const b4 = bars.get("A4")!.bar!;
    const b2 = bars.get("A2")!.bar!;
    // Eje en 0: -20..50 → eje al 28,6 %; la negativa va a la izquierda del eje.
    expect(b4.end).toBeCloseTo(20 / 70, 5);
    expect(b4.start).toBe(0);
    expect(b2.end).toBe(1);
    const sc = run(col, [{ id: "1", range: "A1:A5", type: "scale", scale: "diverging" }]);
    expect(sc.get("A3")!.fill).toBe("#f0efec"); // la mediana es el gris neutro
    const ic = run(col, [{ id: "1", range: "A1:A5", type: "icons", set: "arrows" }]);
    expect(ic.get("A2")!.icon!.glyph).toBe("▲");
    expect(ic.get("A4")!.icon!.glyph).toBe("▼");
  });
});
