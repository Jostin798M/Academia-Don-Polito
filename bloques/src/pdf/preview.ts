// Vista previa: el PDF final dibujado con PDF.js. Lo que se ve es exactamente lo
// que se guarda (incluidos emoji, fuentes y ecuaciones).

import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Descarga el worker de PDF.js para que quede en caché junto al resto del motor. */
export async function warmPreview() {
  await fetch(workerUrl).catch(() => {});
}

export interface PreviewDoc {
  pages: number;
  /** Tamaño de cada página en puntos. */
  sizes: { w: number; h: number }[];
  render(index: number, canvas: HTMLCanvasElement, cssWidth: number): Promise<void>;
  destroy(): void;
}

export async function openPreview(pdf: Uint8Array): Promise<PreviewDoc> {
  // PDF.js se queda con el búfer: se le pasa una copia para poder guardar el original.
  const task = pdfjs.getDocument({ data: pdf.slice() });
  const doc = await task.promise;
  const sizes: { w: number; h: number }[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const vp = (await doc.getPage(i)).getViewport({ scale: 1 });
    sizes.push({ w: vp.width, h: vp.height });
  }
  return {
    pages: doc.numPages,
    sizes,
    async render(index, canvas, cssWidth) {
      const page = await doc.getPage(index + 1);
      const base = page.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (cssWidth / base.width) * dpr });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${(cssWidth / base.width) * base.height}px`;
      await page.render({ canvas, viewport }).promise;
    },
    destroy() {
      void task.destroy();
    },
  };
}
