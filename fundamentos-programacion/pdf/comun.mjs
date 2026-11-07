// Piezas comunes de los PDF: marca, estilos, texto en línea e impresión.
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "bloques", "package.json"));
const { chromium } = require("playwright-core");

export const MARCA = "Academia Don Polito - Jostin Mora";
export const MATERIA = "Fundamentos de Programación";

export const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const enLinea = (s) => {
  let negrita = false; // Una negrita puede contener código: «**Diferencia, `print` y `return`:**».
  return s.split(/(`[^`]+`)/).map((p) => {
    if (p.startsWith("`") && p.endsWith("`") && p.length > 1) return `<code>${esc(p.slice(1, -1))}</code>`;
    return esc(p).replace(/\*\*/g, () => ((negrita = !negrita) ? "<strong>" : "</strong>"));
  }).join("");
};

/** Mayúscula inicial tras las etiquetas, también después de «¿». */
export const frase = (s) => s.trim().replace(/^(¿?)(\p{L})/u, (_, a, b) => a + b.toUpperCase());


export const css = (c1, c2) => `
@page { size: A4; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font: 10.5pt/1.5 Inter, "Noto Sans", "Liberation Sans", sans-serif; color: #1f2733; }
code, pre { font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace; font-variant-ligatures: none; font-feature-settings: "liga" 0, "calt" 0; }
.portada { background: linear-gradient(120deg, ${c1}, ${c2}); color: #fff; border-radius: 10px; padding: 26px 30px 28px; }
.marca { font-size: 9.5pt; font-weight: 600; letter-spacing: .02em; opacity: .92; }
.materia { margin-top: 26px; font-size: 11pt; opacity: .92; }
.portada h1 { margin: 2px 0 0; font-size: 27pt; line-height: 1.15; font-weight: 700; }
.resumen { display: grid; grid-template-columns: 1.15fr 1fr; gap: 26px; margin: 18px 0 8px; padding-bottom: 14px; border-bottom: 1px solid #d8dee8; }
.resumen h2 { margin: 0 0 4px; font-size: 10.5pt; color: ${c1}; border: 0; padding: 0; }
.resumen p { margin: 0 0 12px; }
.resumen ul, .resumen ol { margin: 0; padding-left: 17px; }
.resumen li { margin-bottom: 2px; }
.resumen a { color: inherit; text-decoration: none; }
h2 { margin: 22px 0 8px; font-size: 14.5pt; line-height: 1.25; color: ${c1}; break-after: avoid; }
h1.seccion { break-before: page; margin: 0 0 6px; font-size: 19pt; color: ${c1}; }
p { margin: 0 0 8px; }
p.introduce, p:has(+ .ejemplo), p:has(+ ul) { break-after: avoid; }
ul { margin: 0 0 8px; padding-left: 18px; break-inside: avoid; }
:not(pre) > code { white-space: pre-wrap; font-size: .88em; background: #eef1f6; border-radius: 3px; padding: 1px 4px; color: #243b6b; }
.ejemplo { margin: 8px 0 11px; border: 1px solid #d8dee8; border-radius: 7px; overflow: hidden; break-inside: avoid; }
pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 9pt; line-height: 1.5; }
pre.fuente { background: #f6f8fb; padding: 10px 13px; }
.salida { border-top: 1px solid #d8dee8; background: #fff; padding: 7px 13px 9px; }
.salida span { display: block; font-size: 7.5pt; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: #5a6678; margin-bottom: 2px; }
.salida.error { background: #fdf3f2; }
.salida.error span, .salida.error pre { color: #a42a1f; }
aside { margin: 9px 0 11px; padding: 9px 13px; border-radius: 7px; break-inside: avoid; }
aside em { display: block; margin-top: 2px; font-size: 8.5pt; font-style: normal; color: #5a6678; }
.clave { background: #f3f5f9; }
.clave h3 { margin: 0 0 3px; font-size: 9pt; color: #3a4658; }
.clave ul { margin: 0; columns: 2; column-gap: 20px; font-size: 9.5pt; }
.clave li { break-inside: avoid; }
.aviso { background: #fff6e3; border-left: 3px solid #b7791f; border-radius: 0 7px 7px 0; }
.piensa { background: #e9f2fd; border-left: 3px solid #2563c9; border-radius: 0 7px 7px 0; }
.reto { background: #e8f6f1; border-left: 3px solid #0f766e; border-radius: 0 7px 7px 0; }
.regla { background: #f1edfb; border-left: 3px solid #6d4fc2; border-radius: 0 7px 7px 0; }
.respuestas h3 { margin: 12px 0 2px; font-size: 10.5pt; break-after: avoid; }
.respuestas small { font-weight: 400; color: #5a6678; margin-left: 5px; }
/* Resaltado de Python, legible también impreso en gris. */
.hljs-keyword, .hljs-literal { color: #8a2bb0; font-weight: 600; }
.hljs-built_in { color: #1553b6; }
.hljs-string { color: #1b7a43; }
.hljs-number { color: #b4530a; }
.hljs-comment { color: #667085; font-style: italic; }
.hljs-title, .hljs-function { color: #1553b6; }
.hljs-subst { color: #1f2733; }
`;

export async function imprimir(html, destino, etiqueta, { landscape = false } = {}) {
  const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
  const pagina = await nav.newPage();
  await pagina.setContent(html, { waitUntil: "load" });
  await pagina.evaluate(() => document.fonts.ready);
  const pie = `<div style="width:100%;font:8pt Inter,'Noto Sans','Liberation Sans',sans-serif;color:#5a6678;padding:0 17mm;display:flex;justify-content:space-between"><span>${MARCA}</span><span>${etiqueta} · Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;
  await pagina.pdf({
    path: destino, format: "A4", landscape, printBackground: true, tagged: true, outline: true,
    displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: pie,
    margin: { top: "16mm", bottom: "18mm", left: "17mm", right: "17mm" },
  });
  await nav.close();
}
