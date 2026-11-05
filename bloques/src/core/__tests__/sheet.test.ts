import { describe, expect, it } from "vitest";
import { computeSheet, type SheetData } from "../../sheet/engine";
import { adjustFormulaForInsert, shiftFormula } from "../../sheet/parser";
import { formatValue } from "../../sheet/format";
import { dateToSerial, serialToDate, isError, ERROR_ES } from "../../sheet/values";

function sheet(cells: Record<string, string>, rows = 20, cols = 8): SheetData {
  return { rows, cols, cells: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, { v }])) };
}
function val(cells: Record<string, string>, key: string) {
  const c = computeSheet(sheet(cells)).get(key)?.value ?? null;
  return isError(c) ? ERROR_ES[c.code] : c;
}

describe("motor de fórmulas (comportamiento de Excel)", () => {
  it("precedencia, incluida la rareza -2^2 = 4", () => {
    expect(val({ A1: "=-2^2" }, "A1")).toBe(4);
    expect(val({ A1: "=2^3^2" }, "A1")).toBe(64); // ^ asociativo por la izquierda
    expect(val({ A1: "=1+2*3" }, "A1")).toBe(7);
    expect(val({ A1: "=50%*2" }, "A1")).toBe(1);
    expect(val({ A1: '="a"&1+1' }, "A1")).toBe("a2");
    expect(val({ A1: "=1+1=2" }, "A1")).toBe(true);
  });
  it("coerción y errores", () => {
    expect(val({ A1: '="3"+1' }, "A1")).toBe(4);
    expect(val({ A1: '="x"+1' }, "A1")).toBe("#¡VALOR!");
    expect(val({ A1: "=1/0" }, "A1")).toBe("#¡DIV/0!");
    expect(val({ A1: "=B1+1" }, "A1")).toBe(1); // vacío = 0
    expect(val({ A1: "=NOEXISTE(1)" }, "A1")).toBe("#¿NOMBRE?");
    expect(val({ A1: "=SI.ERROR(1/0;\"x\")" }, "A1")).toBe("x");
    expect(val({ A1: "=A2", A2: "=A1" }, "A1")).toBe("#¡CIRC!");
  });
  it("convenciones española e inglesa", () => {
    const cells = { A1: "1,5", A2: "2.5", A3: "=SUMA(A1;A2;1,5)", A4: "=SUM(A1,A2,1.5)", A5: "=SI(A1>1;\"sí\";\"no\")" };
    expect(val(cells, "A3")).toBe(5.5);
    expect(val(cells, "A4")).toBe(5.5);
    expect(val(cells, "A5")).toBe("sí");
  });
  it("agregados ignoran texto en rangos pero no en argumentos", () => {
    const cells = { A1: "1", A2: "x", A3: "3", A4: "VERDADERO", B1: "=SUMA(A1:A4)", B2: "=PROMEDIO(A1:A4)", B3: "=CONTAR(A1:A4)", B4: "=CONTARA(A1:A4)", B5: "=SUMA(1;VERDADERO)" };
    expect(val(cells, "B1")).toBe(4);
    expect(val(cells, "B2")).toBe(2);
    expect(val(cells, "B3")).toBe(2);
    expect(val(cells, "B4")).toBe(4);
    expect(val(cells, "B5")).toBe(2);
  });
  it("criterios con operadores y comodines", () => {
    const cells = { A1: "manzana", A2: "mandarina", A3: "pera", A4: "10", A5: "25", B1: '=CONTAR.SI(A1:A3;"man*")', B2: '=CONTAR.SI(A4:A5;">15")', B3: '=SUMAR.SI(A4:A5;"<>10")', B4: '=CONTAR.SI(A1:A3;"p?ra")' };
    expect(val(cells, "B1")).toBe(2);
    expect(val(cells, "B2")).toBe(1);
    expect(val(cells, "B3")).toBe(25);
    expect(val(cells, "B4")).toBe(1);
  });
  it("búsquedas BUSCARV exacta y aproximada, BUSCARX, INDICE/COINCIDIR", () => {
    const cells = { A1: "1", B1: "bajo", A2: "10", B2: "medio", A3: "100", B3: "alto", C1: "=BUSCARV(50;A1:B3;2)", C2: "=BUSCARV(50;A1:B3;2;FALSO)", C3: '=BUSCARX("medio";B1:B3;A1:A3)', C4: '=INDICE(B1:B3;COINCIDIR(100;A1:A3;0))' };
    expect(val(cells, "C1")).toBe("medio");
    expect(val(cells, "C2")).toBe("#N/D");
    expect(val(cells, "C3")).toBe(10);
    expect(val(cells, "C4")).toBe("alto");
  });
  it("fechas con el sistema 1900 (incluido el 29-feb-1900 ficticio)", () => {
    expect(dateToSerial(1900, 1, 1)).toBe(1);
    expect(dateToSerial(1900, 3, 1)).toBe(61);
    expect(serialToDate(60)).toMatchObject({ y: 1900, m: 2, d: 29 });
    expect(dateToSerial(2026, 1, 1)).toBe(46023);
    expect(val({ A1: "=FECHA(2026;1;31)", A2: "=FECHA.MES(A1;1)", A3: "=DIA(A2)" }, "A3")).toBe(28);
    expect(val({ A1: "15/03/2026", A2: '=SIFECHA(FECHA(2000;1;1);A1;"Y")' }, "A2")).toBe(26);
    expect(val({ A1: "=DIASEM(FECHA(2026;10;19))" }, "A1")).toBe(2); // lunes
  });
  it("matrices dinámicas: desbordamiento y #¡DESBORDAMIENTO!", () => {
    const r = computeSheet(sheet({ A1: "3", A2: "1", A3: "2", B1: "=ORDENAR(A1:A3)", C1: "=SUMA(B1:B3)" }));
    expect(r.get("B2")?.value).toBe(2);
    expect(r.get("B3")?.value).toBe(3);
    expect(r.get("C1")?.value).toBe(6);
    expect(val({ A1: "=SECUENCIA(3)", A2: "x" }, "A1")).toBe("#¡DESBORDAMIENTO!");
    expect(val({ A1: "1", A2: "2", B1: "=SUMAPRODUCTO(A1:A2*2)" }, "B1")).toBe(6);
  });
  it("estadística y finanzas", () => {
    const xs = { A1: "1", A2: "2", A3: "3", A4: "4", B1: "2", B2: "4", B3: "6", B4: "8.5" };
    expect(val({ ...xs, C1: "=MEDIANA(A1:A4)" }, "C1")).toBe(2.5);
    expect(Number(val({ ...xs, C1: "=DESVEST(A1:A4)" }, "C1"))).toBeCloseTo(1.290994, 5);
    expect(Number(val({ ...xs, C1: "=PENDIENTE(B1:B4;A1:A4)" }, "C1"))).toBeCloseTo(2.15, 5);
    expect(Number(val({ C1: "=PAGO(0,05/12;360;200000)" }, "C1"))).toBeCloseTo(-1073.64, 2);
    expect(Number(val({ A1: "-1000", A2: "300", A3: "400", A4: "500", C1: "=TIR(A1:A4)" }, "C1"))).toBeCloseTo(0.0889633947, 6);
  });
  it("copiar y rellenar desplaza referencias relativas; insertar filas las reescribe", () => {
    expect(shiftFormula("=A1+$B$1+B$2+$C3", 1, 1)).toBe("=B2+$B$1+C$2+$C4");
    expect(shiftFormula("=A1", -1, 0)).toBe("=#REF!");
    expect(shiftFormula("=SUMA(A1:A3)", 0, 2)).toBe("=SUMA(C1:C3)");
    expect(adjustFormulaForInsert("=SUMA(A1:A5)+B7", "row", 2, 1)).toBe("=SUMA(A1:A6)+B8");
    expect(adjustFormulaForInsert("=A3+A1", "row", 2, -1)).toBe("=#REF!+A1");
  });
  it("formatos al estilo español", () => {
    expect(formatValue(1234.5, { nf: "number" })).toBe("1.234,50");
    expect(formatValue(0.125, { nf: "percent", dec: 1 })).toBe("12,5 %");
    expect(formatValue(46023, { nf: "date" })).toBe("01/01/2026");
    expect(formatValue(2.5, undefined)).toBe("2,5");
  });
});
