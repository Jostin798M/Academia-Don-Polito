// API de exportación a PDF en el hilo principal: precarga de recursos con
// progreso, resolución de imágenes y compilación en el worker.

import type { ID } from "../core/types";
import { createAtom } from "../ui/state";
import { generateTypst, type ImageRequest } from "./generate";
import type { PdfOptions } from "./options";
import type { ImagePayload, WorkerRequest, WorkerResponse } from "./protocol";

const FONT_FILES = [
  "Inter-Regular.ttf",
  "Inter-Italic.ttf",
  "Inter-SemiBold.ttf",
  "Inter-SemiBoldItalic.ttf",
  "Inter-Bold.ttf",
  "Inter-BoldItalic.ttf",
  "LibertinusSerif-Regular.otf",
  "LibertinusSerif-Italic.otf",
  "LibertinusSerif-Bold.otf",
  "LibertinusSerif-BoldItalic.otf",
  "BloquesSymbols-Regular.ttf",
  "JetBrainsMono-Regular.ttf",
  "JetBrainsMono-Italic.ttf",
  "JetBrainsMono-Bold.ttf",
  "Twemoji.Mozilla.ttf",
  "Kalam-Regular.ttf",
  "DejaVuSans.ttf",
];

// Las rutas que empiezan por «/» son relativas a la raíz de la app; el resto, a pdf/fonts.
const fontUrls = () => FONT_FILES.map((f) => new URL(`${import.meta.env.BASE_URL}${f.startsWith("/") ? f.slice(1) : `pdf/fonts/${f}`}`, location.href).href);

export type EngineState =
  | { status: "idle" }
  | { status: "loading"; progress: number; label: string }
  | { status: "ready" }
  | { status: "error"; message: string };

export const engineAtom = createAtom<EngineState>({ status: "idle" });

let worker: Worker | null = null;
let readyPromise: Promise<void> | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (r: Extract<WorkerResponse, { type: "result" }>) => void; reject: (e: Error) => void }>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "bloques-pdf" });
  worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
    const m = ev.data;
    if (m.type === "progress") {
      engineAtom.set({ status: "loading", progress: m.loaded / m.total, label: m.label });
    } else if (m.type === "result" || m.type === "error") {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (!p) return;
      if (m.type === "result") p.resolve(m);
      else p.reject(new Error(m.message));
    }
  };
  worker.onerror = (e) => {
    engineAtom.set({ status: "error", message: e.message || "El motor de PDF falló" });
    for (const p of pending.values()) p.reject(new Error(e.message));
    pending.clear();
    worker?.terminate();
    worker = null;
    readyPromise = null;
  };
  return worker;
}

/**
 * Descarga (si hace falta) e inicializa el motor. Idempotente: se llama al arrancar
 * la app en segundo plano y otra vez, sin coste, al exportar.
 */
export function preloadPdfEngine(): Promise<void> {
  if (readyPromise) return readyPromise;
  const w = getWorker();
  if (engineAtom.get().status !== "ready") engineAtom.set({ status: "loading", progress: 0, label: "Preparando" });
  readyPromise = new Promise<void>((resolve, reject) => {
    const onMsg = (ev: MessageEvent<WorkerResponse>) => {
      if (ev.data.type === "ready") {
        w.removeEventListener("message", onMsg);
        engineAtom.set({ status: "ready" });
        resolve();
      } else if (ev.data.type === "init-error") {
        w.removeEventListener("message", onMsg);
        engineAtom.set({ status: "error", message: ev.data.message });
        readyPromise = null;
        reject(new Error(ev.data.message));
      }
    };
    w.addEventListener("message", onMsg);
    w.postMessage({ type: "init", fontUrls: fontUrls() } satisfies WorkerRequest);
  });
  // El visor de la vista previa (PDF.js) también se descarga y queda en caché.
  void import("./preview").then((m) => m.warmPreview()).catch(() => {});
  return readyPromise;
}

// ---------------------------------------------------------------------------
// Imágenes
// ---------------------------------------------------------------------------

const imageCache = new Map<string, Promise<Omit<ImagePayload, "id">>>();

function sniff(b: Uint8Array): ImagePayload["ext"] | "other" {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "gif";
  const head = new TextDecoder().decode(b.slice(0, 256)).trimStart();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return "svg";
  return "other";
}

/** Typst admite PNG, JPEG, GIF y SVG; el resto (WebP, AVIF, BMP…) se convierte a PNG. */
async function toPng(blob: Blob): Promise<Uint8Array> {
  const bmp = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bmp.width, bmp.height);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0);
  const png = await canvas.convertToBlob({ type: "image/png" });
  return new Uint8Array(await png.arrayBuffer());
}

function resolveImage(src: string): Promise<Omit<ImagePayload, "id">> {
  let p = imageCache.get(src);
  if (!p) {
    p = (async () => {
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        let bytes: Uint8Array = new Uint8Array(await blob.arrayBuffer());
        let ext = sniff(bytes);
        if (ext === "other") {
          bytes = await toPng(blob);
          ext = "png";
        }
        return { src, bytes, ext };
      } catch {
        // Sin conexión o bloqueada por CORS: el PDF muestra un recuadro con la URL.
        return { src };
      }
    })();
    imageCache.set(src, p);
    if (imageCache.size > 200) imageCache.delete(imageCache.keys().next().value!);
  }
  return p;
}

async function resolveImages(reqs: ImageRequest[]): Promise<ImagePayload[]> {
  return Promise.all(
    reqs.map(async (r) => {
      const img = await resolveImage(r.src);
      // Copia: los bytes se transfieren al worker y la caché debe conservar los suyos.
      return { id: r.id, src: r.src, ext: img.ext, bytes: img.bytes ? img.bytes.slice() : undefined };
    }),
  );
}

// ---------------------------------------------------------------------------
// Compilación
// ---------------------------------------------------------------------------

export interface CompileResult {
  pdf: Uint8Array;
  ms: number;
  title: string;
}

export async function compilePage(pageId: ID, opts: PdfOptions): Promise<CompileResult> {
  await preloadPdfEngine();
  const gen = generateTypst(pageId, opts);
  const images = await resolveImages(gen.images);
  const w = getWorker();
  const id = nextId++;
  const result = await new Promise<Extract<WorkerResponse, { type: "result" }>>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    const msg: WorkerRequest = { type: "compile", id, main: gen.main, config: gen.config, images, math: gen.math, fontUrls: fontUrls() };
    w.postMessage(msg, images.flatMap((i) => (i.bytes ? [i.bytes.buffer as ArrayBuffer] : [])));
  });
  return { pdf: result.pdf, ms: result.ms, title: gen.title };
}
