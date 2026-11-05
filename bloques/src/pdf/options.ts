// Opciones de exportación a PDF (docs/PDF-EXPORT.md §7).

import { readPref, writePref } from "../ui/state";

export type Paper = "a4" | "us-letter" | "us-legal" | "a5";

export interface PdfOptions {
  paper: Paper;
  landscape: boolean;
  margins: "narrow" | "normal" | "wide";
  font: "page" | "sans" | "serif" | "mono";
  scale: number; // 0.85 – 1.2
  cover: boolean; // portada, icono
  properties: boolean; // propiedades de fila
  toc: boolean;
  expandToggles: boolean;
  subpages: boolean;
  dividerBreaks: boolean;
  header: boolean;
  pageNumbers: boolean;
  date: boolean;
  justify: boolean;
  inkSaver: boolean;
  backgrounds: boolean;
  /** Tablas demasiado anchas en una página apaisada propia. */
  landscapeWide: boolean;
}

/** Tamaños en puntos (ancho, alto) en vertical. */
export const PAPER: Record<Paper, [number, number]> = {
  a4: [595.28, 841.89],
  "us-letter": [612, 792],
  "us-legal": [612, 1008],
  a5: [419.53, 595.28],
};

export const MARGINS = {
  narrow: { x: 40, top: 46, bottom: 46 },
  normal: { x: 64, top: 64, bottom: 60 },
  wide: { x: 90, top: 80, bottom: 76 },
} as const;

export const DEFAULT_PDF_OPTIONS: PdfOptions = {
  paper: "a4",
  landscape: false,
  margins: "normal",
  font: "page",
  scale: 1,
  cover: true,
  properties: true,
  toc: false,
  expandToggles: true,
  subpages: false,
  dividerBreaks: false,
  header: true,
  pageNumbers: true,
  date: false,
  justify: true,
  inkSaver: false,
  backgrounds: true,
  landscapeWide: true,
};

export function loadPdfOptions(): PdfOptions {
  return { ...DEFAULT_PDF_OPTIONS, ...readPref<Partial<PdfOptions>>("pdfOptions", {}) };
}
export function savePdfOptions(o: PdfOptions) {
  writePref("pdfOptions", o);
}
