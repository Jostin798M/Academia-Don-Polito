// Imágenes: pegar, soltar y enlaces. Reúne lo que comparten el editor, la página y el
// bloque de imagen.

import * as A from "../../core/actions";
import { store } from "../../core/store";
import type { ID } from "../../core/types";
import { readAsDataURL } from "../files";
import { requestFocus, selectionAtom, toast } from "../state";

/** Tamaño máximo de un archivo de imagen que se acepta. */
const MAX_BYTES = 25 * 1024 * 1024;
/** A partir de este tamaño se reduce la imagen antes de guardarla en el espacio. */
const COMPRESS_FROM = 1.5 * 1024 * 1024;
const MAX_SIDE = 2560;

/** Archivos de imagen de un portapapeles o de un arrastre (también los de `items`, que usa WebKitGTK). */
export function imageFiles(dt: DataTransfer | null): File[] {
  if (!dt) return [];
  const files = [...dt.files].filter((f) => f.type.startsWith("image/"));
  if (files.length) return files;
  const out: File[] = [];
  for (const it of dt.items ?? []) {
    if (it.kind === "file" && it.type.startsWith("image/")) {
      const f = it.getAsFile();
      if (f) out.push(f);
    }
  }
  return out;
}

export const hasFiles = (dt: DataTransfer | null) => !!dt && [...dt.types].includes("Files");

/** Lee una imagen como data: URL; las grandes se reducen (WebP) para no inflar el espacio. */
export async function imageFileToSrc(file: File): Promise<string | null> {
  if (file.size > MAX_BYTES) {
    toast(`La imagen pesa ${(file.size / 1048576).toFixed(0)} MB; el máximo es 25 MB. Usa un enlace para imágenes tan grandes.`);
    return null;
  }
  const url = await readAsDataURL(file);
  if (file.size < COMPRESS_FROM || /gif|svg/.test(file.type)) return url;
  try {
    const img = await loadImage(url);
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const small = c.toDataURL("image/webp", 0.9);
    // Algunos motores no codifican WebP y devuelven PNG: se usa solo si de verdad ocupa menos.
    return small.startsWith("data:image/webp") && small.length < url.length ? small : url;
  } catch {
    return url;
  }
}

function loadImage(src: string, timeout = 12000): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    const t = setTimeout(() => rej(new Error("timeout")), timeout);
    img.onload = () => {
      clearTimeout(t);
      res(img);
    };
    img.onerror = () => {
      clearTimeout(t);
      rej(new Error("error"));
    };
    img.src = src;
  });
}

/** ¿Carga esta URL como imagen? */
export const probeImage = (src: string) => loadImage(src).then(() => true, () => false);

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico|heic)(\?.*)?(#.*)?$/i;

/** URL que con seguridad es una imagen (para convertir un pegado en un bloque de imagen). */
export function looksLikeImageUrl(text: string): boolean {
  const t = text.trim();
  if (/\s/.test(t)) return false;
  if (/^data:image\//i.test(t)) return true;
  if (!/^https?:\/\//i.test(t)) return false;
  try {
    return IMAGE_EXT.test(new URL(t).pathname);
  } catch {
    return false;
  }
}

/**
 * Convierte enlaces a *páginas* que muestran una imagen en el enlace directo a la imagen
 * (Google Imágenes, Imgur, Google Drive, Dropbox, GitHub, Wikimedia Commons…).
 */
export function directImageUrl(raw: string): string {
  let s = raw.trim().replace(/^<|>$/g, "");
  if (/^data:|^blob:/i.test(s)) return s;
  if (/^\/\//.test(s)) s = "https:" + s;
  if (!/^[a-z][\w+.-]*:/i.test(s)) s = "https://" + s;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return s;
  }
  const host = u.hostname.replace(/^www\./, "");
  // Redirecciones de Google: /imgres?imgurl=…, /url?url=…
  if (/(^|\.)google\.[a-z.]+$/.test(host)) {
    const inner = u.searchParams.get("imgurl") ?? u.searchParams.get("url") ?? u.searchParams.get("q");
    if (inner && /^https?:\/\//.test(inner)) return directImageUrl(inner);
  }
  // Imgur: imgur.com/ID → i.imgur.com/ID.png (los álbumes /a/ y /gallery/ no tienen imagen única).
  if (host === "imgur.com" && /^\/[A-Za-z0-9]{5,8}$/.test(u.pathname)) return `https://i.imgur.com${u.pathname}.png`;
  // Google Drive: archivo compartido → miniatura grande (requiere que el archivo sea público).
  const drive = /\/file\/d\/([\w-]+)/.exec(u.pathname) ?? (u.pathname === "/open" ? [null, u.searchParams.get("id")] : null);
  if (host === "drive.google.com" && drive?.[1]) return `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w2000`;
  // Dropbox: la vista previa (?dl=0) → el archivo (?raw=1).
  if (host === "dropbox.com") {
    u.searchParams.delete("dl");
    u.searchParams.set("raw", "1");
    return u.toString();
  }
  // GitHub: /usuario/repo/blob/rama/ruta → raw.githubusercontent.com
  const gh = host === "github.com" && /^\/([^/]+)\/([^/]+)\/blob\/(.+)$/.exec(u.pathname);
  if (gh) return `https://raw.githubusercontent.com/${gh[1]}/${gh[2]}/${gh[3]}`;
  // Wikimedia/Wikipedia: página «Archivo:»/«File:» → el archivo.
  const wiki = /wiki(?:media|pedia)\.org$/.test(host) && /\/wiki\/(?:File|Archivo|Fichier|Datei|Ficheiro|Image|Imagen):(.+)$/.exec(u.pathname);
  if (wiki) return `https://commons.wikimedia.org/wiki/Special:FilePath/${wiki[1]}`;
  if (host === "en.wikipedia.org" || host.endsWith(".wikipedia.org")) {
    const m = /#\/media\/(?:File|Archivo):(.+)$/.exec(u.hash);
    if (m) return `https://commons.wikimedia.org/wiki/Special:FilePath/${m[1]}`;
  }
  return u.toString();
}

/**
 * Inserta bloques de imagen. Con `replaceId` (un bloque vacío) la primera ocupa su lugar;
 * si no, van después de `afterId` o, sin él, al final de la página.
 */
export function insertImageBlocks(srcs: string[], where: { pageId: ID; afterId?: ID; replaceId?: ID; trailing?: boolean }): ID[] {
  const ids: ID[] = [];
  let after = where.afterId;
  for (const [i, src] of srcs.entries()) {
    if (i === 0 && where.replaceId) {
      store.transact([
        A.updateOp("block", where.replaceId, [], { type: "image" }),
        A.setOp("block", where.replaceId, ["properties", "title"], undefined),
        A.updateOp("block", where.replaceId, ["format"], { display_source: src }),
      ]);
      ids.push(where.replaceId);
      after = where.replaceId;
      continue;
    }
    const b = after ? A.insertAfter(after, "image", { format: { display_source: src } }) : A.insertInside(where.pageId, "image", { format: { display_source: src } });
    if (!b) continue;
    ids.push(b.id);
    after = b.id;
  }
  if (ids.length) {
    selectionAtom.set([ids[ids.length - 1]]);
    // Un párrafo vacío detrás para seguir escribiendo, como en Notion.
    const last = A.getBlock(ids[ids.length - 1]);
    const cont = last && last.parent_table === "block" ? A.getBlock(last.parent_id) : undefined;
    if (where.trailing !== false && cont && cont.content[cont.content.length - 1] === last!.id) {
      const t = A.insertAfter(last!.id, "text");
      if (t) requestFocus(t.id, 0);
    }
  }
  return ids;
}

/** Lee e inserta imágenes de archivos (pegar o soltar). */
export async function insertImageFiles(files: File[], where: { pageId: ID; afterId?: ID; replaceId?: ID; trailing?: boolean }): Promise<ID[]> {
  const srcs = (await Promise.all(files.map(imageFileToSrc))).filter((s): s is string => !!s);
  return srcs.length ? insertImageBlocks(srcs, where) : [];
}
