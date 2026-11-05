// Copiar y pegar bloques. Se copia como Markdown (legible en cualquier app) y con
// un tipo propio para que, al pegar dentro de Bloques, se conserve la estructura.

import { blocksToMarkdown } from "../../core/markdown";
import type { ID } from "../../core/types";
import { toast } from "../state";

export const BLOCKS_MIME = "application/x-bloques-markdown";

export async function copyBlocksToClipboard(ids: ID[], silent = false) {
  const md = blocksToMarkdown(ids);
  try {
    const ClipboardItemCtor = (window as unknown as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
    if (ClipboardItemCtor && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItemCtor({ "text/plain": new Blob([md], { type: "text/plain" }) })]);
    } else {
      await navigator.clipboard.writeText(md);
    }
    if (!silent) toast(ids.length > 1 ? `${ids.length} bloques copiados` : "Bloque copiado");
  } catch {
    toast("No se pudo acceder al portapapeles");
  }
}

/** Para eventos copy/cut nativos con bloques seleccionados. */
export function writeBlocksToEvent(e: ClipboardEvent, ids: ID[]) {
  const md = blocksToMarkdown(ids);
  e.clipboardData?.setData("text/plain", md);
  e.clipboardData?.setData(BLOCKS_MIME, md);
  e.preventDefault();
}

/**
 * «Pegar» desde un menú: lee el portapapeles del sistema (texto, HTML e imágenes) y lo entrega
 * como un pegado normal en `el`, así se aplican las mismas reglas que con Ctrl+V.
 */
export async function pasteInto(el: HTMLElement): Promise<boolean> {
  const dt = new DataTransfer();
  try {
    const items = await navigator.clipboard.read();
    for (const it of items)
      for (const type of it.types) {
        const blob = await it.getType(type);
        if (type.startsWith("image/")) dt.items.add(new File([blob], `imagen.${type.split("/")[1]}`, { type }));
        else if (type === "text/plain" || type === "text/html") dt.setData(type, await blob.text());
      }
  } catch {
    try {
      dt.setData("text/plain", await navigator.clipboard.readText());
    } catch {
      return false;
    }
  }
  el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  return true;
}
