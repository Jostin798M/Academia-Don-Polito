/// <reference lib="webworker" />
// Worker de exportación: compilador Typst (WebAssembly), renderizador de vista previa,
// fuentes y MathJax. Todo fuera del hilo principal para no congelar la interfaz.

import { $typst, TypstSnippet } from "@myriaddreamin/typst.ts/contrib/snippet";
import compilerWasmUrl from "@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm?url";
import libTyp from "./lib.typ?raw";
import { pseudocodeSublimeSyntax } from "../code/pseudocode";
import type { WorkerRequest, WorkerResponse, MathMeta, ImageMeta } from "./protocol";

declare const self: DedicatedWorkerGlobalScope;
const post = (m: WorkerResponse, transfer: Transferable[] = []) => self.postMessage(m, transfer);

// ---------------------------------------------------------------------------
// Descarga con progreso
// ---------------------------------------------------------------------------

async function fetchBytes(url: string, onBytes: (n: number) => void): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No se pudo descargar ${url} (${res.status})`);
  if (!res.body) {
    const b = new Uint8Array(await res.arrayBuffer());
    onBytes(b.length);
    return b;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
    onBytes(value.length);
  }
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// MathJax (LaTeX → SVG), cargado bajo demanda
// ---------------------------------------------------------------------------

type TexToSvg = (tex: string, display: boolean) => { svg: string; meta: MathMeta };
let texToSvg: TexToSvg | null = null;

async function loadMathJax(): Promise<TexToSvg> {
  if (texToSvg) return texToSvg;
  const [{ mathjax }, { TeX }, { SVG }, { liteAdaptor }, { RegisterHTMLHandler }, { AllPackages }] = await Promise.all([
    import("mathjax-full/js/mathjax.js"),
    import("mathjax-full/js/input/tex.js"),
    import("mathjax-full/js/output/svg.js"),
    import("mathjax-full/js/adaptors/liteAdaptor.js"),
    import("mathjax-full/js/handlers/html.js"),
    import("mathjax-full/js/input/tex/AllPackages.js"),
  ]);
  const adaptor = liteAdaptor();
  RegisterHTMLHandler(adaptor);
  const doc = mathjax.document("", {
    InputJax: new TeX({ packages: AllPackages.filter((p: string) => p !== "bussproofs") }),
    // fontCache "none": cada SVG lleva sus propios trazos (autocontenido).
    OutputJax: new SVG({ fontCache: "none" }),
  });
  texToSvg = (tex, display) => {
    const node = doc.convert(tex, { display, em: 16, ex: 8, containerWidth: 1280 });
    const svgNode = adaptor.firstChild(node) as Parameters<typeof adaptor.outerHTML>[0];
    let svg = adaptor.outerHTML(svgNode);
    const error = svg.includes("data-mjx-error") || svg.includes("merror");
    const num = (attr: string) => Number(new RegExp(`${attr}="(-?[\\d.]+)ex"`).exec(svg)?.[1] ?? "0");
    const w = num("width");
    const h = num("height");
    const va = Number(/vertical-align:\s*(-?[\d.]+)ex/.exec(svg)?.[1] ?? "0");
    // Typst no entiende "ex": se fijan medidas relativas (la proporción la da el viewBox).
    svg = svg
      .replace(/\swidth="[^"]*"/, ` width="${(w * 10).toFixed(2)}"`)
      .replace(/\sheight="[^"]*"/, ` height="${(h * 10).toFixed(2)}"`)
      .replace(/\sstyle="[^"]*"/, "");
    if (!svg.includes('xmlns="http://www.w3.org/2000/svg"')) svg = svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
    return { svg, meta: { error, tex, h: h || 2, va } };
  };
  return texToSvg;
}

// ---------------------------------------------------------------------------
// Inicialización
// ---------------------------------------------------------------------------

let ready: Promise<void> | null = null;
const encoder = new TextEncoder();

function init(fontUrls: string[]): Promise<void> {
  if (ready) return ready;
  ready = (async () => {
    // Pesos aproximados para la barra de progreso (bytes reales se suman al llegar).
    const items = [
      { url: compilerWasmUrl, weight: 28_000_000 },
      ...fontUrls.map((url) => ({ url, weight: 400_000 })),
    ];
    const total = items.reduce((s, i) => s + i.weight, 0) + 1_500_000;
    let loaded = 0;
    const tick = (label: string) => (n: number) => {
      loaded += n;
      post({ type: "progress", loaded: Math.min(loaded, total), total, label });
    };
    const [compiler, ...fonts] = await Promise.all(items.map((i, k) => fetchBytes(i.url, tick(k === 0 ? "Motor de maquetación" : "Fuentes"))));
    await loadMathJax();
    tick("Ecuaciones")(1_500_000);
    $typst.setCompilerInitOptions({ getModule: () => compiler });
    $typst.use(TypstSnippet.disableDefaultFontAssets(), TypstSnippet.preloadFonts(fonts));
    // Compilación de calentamiento: instancia el WebAssembly y carga las fuentes.
    await $typst.pdf({ mainContent: "#set text(font: \"Inter\")\nBloques" });
  })();
  ready.catch(() => (ready = null));
  return ready;
}

// ---------------------------------------------------------------------------
// Compilación
// ---------------------------------------------------------------------------

let queue: Promise<unknown> = Promise.resolve();

async function compile(req: Extract<WorkerRequest, { type: "compile" }>) {
  await init(req.fontUrls);
  const t0 = performance.now();
  await $typst.resetShadow();
  await $typst.addSource("/lib.typ", libTyp);
  await $typst.mapShadow("/pseudocode.sublime-syntax", new TextEncoder().encode(pseudocodeSublimeSyntax()));

  const math: Record<string, MathMeta> = {};
  if (req.math.length) {
    const conv = await loadMathJax();
    for (const m of req.math) {
      try {
        const { svg, meta } = conv(m.tex, m.display);
        math[m.id] = meta;
        await $typst.mapShadow(`/eq/${m.id}.svg`, encoder.encode(svg));
      } catch {
        math[m.id] = { error: true, tex: m.tex, h: 2, va: 0 };
      }
    }
  }
  const images: Record<string, ImageMeta> = {};
  for (const img of req.images) {
    if (img.bytes && img.ext) {
      const path = `/img/${img.id}.${img.ext}`;
      await $typst.mapShadow(path, img.bytes);
      images[img.id] = { ok: true, path, src: img.src };
    } else {
      images[img.id] = { ok: false, path: "", src: img.src.startsWith("data:") ? "imagen incrustada" : img.src };
    }
  }
  await $typst.mapShadow("/meta.json", encoder.encode(JSON.stringify({ config: req.config, math, images })));

  const pdf = await $typst.pdf({ mainContent: req.main });
  if (!pdf) throw new Error("La compilación no produjo ningún PDF");
  const bytes = new Uint8Array(pdf);
  post({ type: "result", id: req.id, pdf: bytes, ms: performance.now() - t0 }, [bytes.buffer]);
}

function errorText(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "string") return e;
  try {
    return JSON.stringify(e);
  } catch {
    return String(e);
  }
}

self.onmessage = (ev: MessageEvent<WorkerRequest>) => {
  const req = ev.data;
  if (req.type === "init") {
    init(req.fontUrls).then(
      () => post({ type: "ready" }),
      (e) => post({ type: "init-error", message: errorText(e) }),
    );
    return;
  }
  // Las compilaciones se ejecutan de una en una, en orden.
  queue = queue.then(() => compile(req).catch((e) => post({ type: "error", id: req.id, message: errorText(e) })));
};
