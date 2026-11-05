// Filas del resumen estadístico y su interpretación en palabras (las usan el bloque y el PDF).

import { fmt } from "./render";
import type { Summary } from "./stats";

export const SUMMARY_ROWS: [string, (s: Summary) => string, string?][] = [
  ["n", (s) => String(s.n)],
  ["Media (x̄)", (s) => fmt(s.mean)],
  ["Mediana (Me)", (s) => fmt(s.median)],
  ["Moda", (s) => (s.mode.length ? (s.mode.length > 3 ? `${s.mode.slice(0, 3).map((v) => fmt(v)).join("; ")}…` : s.mode.map((v) => fmt(v)).join("; ")) : "—")],
  ["Desviación típica (s)", (s) => fmt(s.sd), "Muestral (n − 1)"],
  ["Varianza (s²)", (s) => fmt(s.variance), "Muestral (n − 1)"],
  ["Mínimo", (s) => fmt(s.min)],
  ["Q1", (s) => fmt(s.q1), "Primer cuartil (25 %)"],
  ["Q3", (s) => fmt(s.q3), "Tercer cuartil (75 %)"],
  ["Máximo", (s) => fmt(s.max)],
  ["Rango", (s) => fmt(s.range)],
  ["Rango intercuartílico (RIC)", (s) => fmt(s.iqr), "Q3 − Q1"],
  ["Coef. de variación", (s) => (Number.isFinite(s.cv) ? `${fmt(s.cv * 100, 1)} %` : "—"), "s / |x̄|"],
  ["Asimetría", (s) => fmt(s.skew, 3), "> 0: cola a la derecha · < 0: cola a la izquierda"],
  ["Curtosis", (s) => fmt(s.kurt, 3), "Exceso: > 0 más apuntada que la normal"],
  ["Atípicos", (s) => (s.outliers.length + s.extremes.length ? [...s.outliers, ...s.extremes].map((v) => fmt(v)).join("; ") : "Ninguno"), "Fuera de Q1 − 1,5·RIC y Q3 + 1,5·RIC"],
];

export function describeGroup(name: string, s: Summary): string {
  const parts: string[] = [];
  const out = s.outliers.length;
  const ext = s.extremes.length;
  if (out || ext) parts.push(`${out ? `${out} atípico${out > 1 ? "s" : ""} leve${out > 1 ? "s" : ""}` : ""}${out && ext ? " y " : ""}${ext ? `${ext} extremo${ext > 1 ? "s" : ""}` : ""}`);
  else parts.push("sin datos atípicos");
  if (Number.isFinite(s.skew)) parts.push(Math.abs(s.skew) < 0.5 ? "casi simétrica" : s.skew > 0 ? "asimétrica a la derecha (cola de valores altos)" : "asimétrica a la izquierda (cola de valores bajos)");
  if (Math.abs(s.mean - s.median) > 0.1 * (s.sd || 1)) parts.push(`la media (${fmt(s.mean)}) se aparta de la mediana (${fmt(s.median)})`);
  return `${name}: ${parts.join(", ")}.`;
}

