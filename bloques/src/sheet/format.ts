// Visualización de valores con el formato de la celda (convenciones españolas).

import { ERROR_ES, generalNumber, isError, parseDateText, parseNumberText, serialToDate, type Scalar } from "./values";

export type NumberFormat = "general" | "number" | "currency" | "percent" | "date" | "datetime" | "text";

export interface CellFormat {
  b?: boolean;
  i?: boolean;
  s?: boolean;
  align?: "left" | "center" | "right";
  color?: string; // nombre de color de Bloques
  bg?: string;
  nf?: NumberFormat;
  dec?: number;
  cur?: "EUR" | "USD" | "MXN" | "GBP";
}

const pad = (n: number) => String(n).padStart(2, "0");
// En español, Intl no agrupa los números de 4 cifras (2850); Excel sí (2.850). "always" lo fuerza.
const GROUP = "always" as unknown as boolean;

export function formatDate(serial: number, withTime = false): string {
  const d = serialToDate(serial);
  const date = `${pad(d.d)}/${pad(d.m)}/${d.y}`;
  return withTime ? `${date} ${pad(d.h)}:${pad(d.min)}` : date;
}

/** Formato que Excel aplica solo al escribir: "50%" → porcentaje, "31/12/2026" → fecha. */
export function inferFormat(input: string): NumberFormat | undefined {
  const t = input.trim();
  if (/^-?[\d.,]+\s*%$/.test(t) && parseNumberText(t) !== null) return "percent";
  if (parseNumberText(t) === null && parseDateText(t) !== null) return /\d:\d/.test(t) ? "datetime" : "date";
  if (/^-?[\d.,]+\s*€$/.test(t)) return "currency";
  return undefined;
}

export function formatValue(v: Scalar, f: CellFormat | undefined, inferred?: NumberFormat): string {
  if (v === null) return "";
  if (isError(v)) return ERROR_ES[v.code];
  if (typeof v === "boolean") return v ? "VERDADERO" : "FALSO";
  if (typeof v === "string") return v;
  const nf = f?.nf ?? inferred ?? "general";
  const dec = f?.dec;
  switch (nf) {
    case "number":
      return v.toLocaleString("es", { minimumFractionDigits: dec ?? 2, maximumFractionDigits: dec ?? 2, useGrouping: GROUP });
    case "currency":
      return v.toLocaleString("es", { style: "currency", currency: f?.cur ?? "EUR", minimumFractionDigits: dec ?? 2, maximumFractionDigits: dec ?? 2, useGrouping: GROUP });
    case "percent":
      return `${(v * 100).toLocaleString("es", { minimumFractionDigits: dec ?? 0, maximumFractionDigits: dec ?? 2 })} %`;
    case "date":
      return formatDate(v);
    case "datetime":
      return formatDate(v, true);
    case "text":
    case "general":
    default:
      if (dec !== undefined) return v.toLocaleString("es", { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: false });
      return generalNumber(v).replace(".", ",");
  }
}

/** Números alineados a la derecha, texto a la izquierda, lógicos y errores centrados (como Excel). */
export function defaultAlign(v: Scalar): "left" | "right" | "center" {
  if (typeof v === "number") return "right";
  if (typeof v === "boolean" || isError(v)) return "center";
  return "left";
}
