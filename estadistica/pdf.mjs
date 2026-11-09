// PDF de Estadística: formularios de cada parcial y una hoja de ejercicios por tema, sin respuestas.
// Lee lo que publicó generar.py y escribe en publico/materias/estadistica/pdfs. Después hay que volver a correr
// generar.py para que la lista de PDF entre en ejercicios.json.
// Uso: node pdf.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const BLOQUES = join(AQUI, "..", "bloques");
const req = createRequire(join(BLOQUES, "package.json"));
const katex = req("katex");
const { chromium } = req("playwright-core");
const { css, MARCA } = await import(pathToFileURL(join(AQUI, "..", "fundamentos-programacion", "pdf", "comun.mjs")).href);
const PUBLICO = join(AQUI, "..", "fundamentos-programacion", "plataforma", "publico", "materias", "estadistica");
const SALIDA = join(PUBLICO, "pdfs");
const KATEX_CSS = pathToFileURL(join(BLOQUES, "node_modules", "katex", "dist", "katex.min.css")).href;
const MATERIA = "Estadística · ESTG1034";

const { temas } = JSON.parse(readFileSync(join(PUBLICO, "ejercicios.json"), "utf8"));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const tex = (t, display = false) => katex.renderToString(t, { throwOnError: false, displayMode: display });
/** Texto con $fórmulas$, `código`, **negrita** y saltos de línea. */
const enLinea = (s) =>
  String(s)
    .split(/(\$[^$\n]+\$|`[^`]+`)/)
    .map((p) => {
      if (p.length > 2 && p.startsWith("$") && p.endsWith("$")) return tex(p.slice(1, -1));
      if (p.startsWith("`") && p.endsWith("`") && p.length > 1) return `<code>${esc(p.slice(1, -1))}</code>`;
      return esc(p).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
    })
    .join("");

const estilo = css("#0b3c6f", "#1f7a8c") + `
.formulas { columns: 2; column-gap: 26px; }
.bloque { break-inside: avoid; margin: 0 0 12px; padding: 9px 12px; border: 1px solid #d8dee8; border-radius: 7px; }
.bloque h3 { margin: 0 0 6px; font-size: 10pt; color: #0b3c6f; }
.bloque div { margin: 4px 0; }
.tema { break-before: auto; margin: 16px 0 8px; font-size: 13pt; color: #0b3c6f; border-bottom: 2px solid #1f7a8c; }
.ej { break-inside: avoid; margin: 0 0 14px; padding: 10px 13px; border: 1px solid #d8dee8; border-radius: 7px; }
.ej h3 { margin: 0 0 4px; font-size: 10.5pt; }
.ej h3 small { font-weight: 400; color: #5a6678; margin-left: 6px; }
.ej table { border-collapse: collapse; margin: 6px 0; font-size: 9.5pt; }
.ej th, .ej td { border: 1px solid #cfd6e0; padding: 3px 9px; text-align: center; }
.ej th { background: #eef2f8; }
.ej ol { margin: 4px 0 0; padding-left: 20px; }
.ej ol.op { list-style: upper-alpha; }
.linea { display: inline-block; min-width: 120px; border-bottom: 1px solid #9aa6b8; margin-left: 6px; }
.criticos td, .criticos th { border: 1px solid #cfd6e0; padding: 3px 10px; text-align: center; font-size: 9.5pt; }
.criticos { border-collapse: collapse; margin: 4px 0 0; }
`;

const portada = (titulo, subtitulo) => `<div class="portada"><div class="marca">${esc(MARCA)}</div><div class="materia">${esc(MATERIA)}</div><h1>${esc(titulo)}</h1>${subtitulo ? `<div class="materia">${esc(subtitulo)}</div>` : ""}</div>`;
const pagina = (cuerpo) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><link rel="stylesheet" href="${KATEX_CSS}"><style>${estilo}</style></head><body>${cuerpo}</body></html>`;

const CRITICOS = `<div class="bloque"><h3>Valores críticos frecuentes</h3><table class="criticos"><tr><th>Confianza</th><th>90 %</th><th>95 %</th><th>99 %</th></tr><tr><td>${tex("z_{\\alpha/2}")}</td><td>1,645</td><td>1,960</td><td>2,576</td></tr><tr><td>${tex("z_{\\alpha}")} (una cola)</td><td>1,282</td><td>1,645</td><td>2,326</td></tr></table></div>`;

function formulario(desde, hasta, titulo) {
  const bloques = temas
    .filter((t) => t.tema >= desde && t.tema <= hasta)
    .flatMap((t) => t.referencia.map(([nombre, lista]) => `<div class="bloque"><h3>Tema ${t.tema} · ${esc(nombre)}</h3>${lista.map((f) => `<div>${enLinea(f)}</div>`).join("")}</div>`))
    .join("");
  return pagina(`${portada(titulo, `Temas ${desde} a ${hasta}`)}<h2>Fórmulas</h2><div class="formulas">${bloques}${hasta >= 6 ? CRITICOS : ""}</div>`);
}

function hoja(t) {
  const ejercicios = t.ejercicios
    .map((e, i) => {
      const tabla = e.tabla ? `<table><tr>${e.tabla[0].map((c) => `<th>${enLinea(c)}</th>`).join("")}</tr>${e.tabla.slice(1).map((f) => `<tr>${f.map((c) => `<td>${enLinea(c)}</td>`).join("")}</tr>`).join("")}</table>` : "";
      const formula = e.formula ? `<div>${tex(e.formula, true)}</div>` : "";
      let pide = "";
      if (e.tipo === "numerica") pide = `<ol type="a">${e.casos.map((c) => `<li>${enLinea((c.etiqueta ?? "").replace(/^[a-z]\)\s*/, ""))}${c.unidad ? ` (${esc(c.unidad)})` : ""}<span class="linea"></span></li>`).join("")}</ol>`;
      else if (e.tipo === "opcion") pide = `<ol class="op">${(e.opciones ?? []).map((o) => `<li>${enLinea(o)}</li>`).join("")}</ol>`;
      else pide = `<p><em>Respuesta escrita: justifica e interpreta en el contexto.</em></p>`;
      return `<div class="ej"><h3>${i + 1}. ${esc(e.titulo)}<small>${esc(e.nivel)} · apartado ${esc(e.tema)}</small></h3><p>${enLinea(e.enunciado)}</p>${tabla}${formula}${pide}</div>`;
    })
    .join("");
  return pagina(`${portada(`Tema ${t.tema} · ${t.titulo}`, "Hoja de ejercicios")}<p style="margin-top:14px">${esc(t.indicacion)} Estos ejercicios también están en la plataforma, donde se corrigen al instante.</p>${ejercicios}`);
}

const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const tmp = join(AQUI, ".pdf-tmp");
mkdirSync(tmp, { recursive: true });
rmSync(SALIDA, { recursive: true, force: true });
mkdirSync(SALIDA, { recursive: true });
async function imprimir(html, nombre) {
  const archivo = join(tmp, "pagina.html");
  writeFileSync(archivo, html);
  const p = await nav.newPage();
  await p.goto(pathToFileURL(archivo).href, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: join(SALIDA, nombre), format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "15mm", right: "15mm" }, displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: `<div style="width:100%;font-size:7.5pt;color:#7a8597;text-align:center">${esc(MARCA)} · ${esc(MATERIA)} · <span class="pageNumber"></span>/<span class="totalPages"></span></div>` });
  await p.close();
}
await imprimir(formulario(1, 8, "Formulario del Primer Parcial"), "Formulario Primer Parcial - Estadística.pdf");
await imprimir(formulario(9, 12, "Formulario del Segundo Parcial"), "Formulario Segundo Parcial - Estadística.pdf");
for (const t of temas) await imprimir(hoja(t), `Hoja de ejercicios Tema ${String(t.tema).padStart(2, "0")} - ${t.titulo.replace(/[\\/:]/g, "-")}.pdf`);
await nav.close();
rmSync(tmp, { recursive: true, force: true });
console.log(`${2 + temas.length} PDF en ${SALIDA}`);
