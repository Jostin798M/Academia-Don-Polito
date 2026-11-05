// Genera la guía de una unidad para estudiantes, en PDF, a partir de `paginas/` (código con su salida real).
// Uso: node pdf/generar-guia.mjs 1      (antes: python construir.py si cambió la fuente)
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { UNIDADES } from "./ajustes.mjs";
import { MARCA, MATERIA, css, esc, enLinea, frase, imprimir } from "./comun.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..");
const require = createRequire(join(RAIZ, "..", "bloques", "package.json"));
const hljs = require("highlight.js");


const n = Number(process.argv[2]);
const ajustes = UNIDADES[n];
if (!ajustes) throw new Error(`Sin ajustes para la unidad ${process.argv[2]}. Unidades: ${Object.keys(UNIDADES)}`);
const archivo = readdirSync(join(RAIZ, "paginas")).find((f) => f.startsWith(`0${n} `));
let md = readFileSync(join(RAIZ, "paginas", archivo), "utf8");

// 1. Adaptar el texto.
md = md.split(/^## Ejercicios$/m)[0]; // Los ejercicios tienen su propia hoja.
const unaVez = (viejo) => {
  const veces = md.split(viejo).length - 1;
  if (veces !== 1) throw new Error(`Se esperaba una vez (${veces}): ${viejo}`);
};
for (const s of ajustes.quitarSecciones ?? []) {
  const cabecera = `## ${s}\n`;
  unaVez(cabecera);
  const desde = md.indexOf(cabecera);
  const hasta = md.indexOf("\n## ", desde + cabecera.length);
  md = md.slice(0, desde) + md.slice(hasta + 1);
}
for (const t of ajustes.quitar) { unaVez(t); md = md.replace(t, ""); }
for (const [a, b] of ajustes.cambiar) { unaVez(a); md = md.replace(a, () => b); }
if (ajustes.quitarSecciones) {
  let k = 0;
  md = md.replace(/^## (\d+)\.\d+ /gm, (_, u) => `## ${u}.${++k} `);
}

// 2. Pasar el Markdown a bloques.
const bloques = [];
const lineas = md.split("\n");
for (let i = 0; i < lineas.length; i++) {
  const l = lineas[i];
  if (!l.trim() || l.trim() === "---") continue;
  const cerca = l.match(/^```(\w*)/);
  if (cerca) {
    const cuerpo = [];
    for (i++; !lineas[i].startsWith("```"); i++) cuerpo.push(lineas[i]);
    bloques.push({ t: "codigo", lang: cerca[1], texto: cuerpo.join("\n") });
    continue;
  }
  const h = l.match(/^(#{1,3}) (.+)/);
  if (h) { bloques.push({ t: "h" + h[1].length, texto: h[2] }); continue; }
  const li = l.match(/^- (.+)/);
  if (li) {
    const ult = bloques.at(-1);
    if (ult?.t === "lista") ult.items.push(li[1]);
    else bloques.push({ t: "lista", items: [li[1]] });
    continue;
  }
  bloques.push({ t: "p", texto: l });
}

const titulo = bloques.find((b) => b.t === "h1").texto.split(" · ")[1];
const objetivoB = bloques.find((b) => b.t === "p" && b.texto.startsWith("**Objetivo de la unidad:**"));
const objetivo = objetivoB.texto.replace("**Objetivo de la unidad:**", "").trim();
const iLogros = bloques.findIndex((b) => b.t === "p" && b.texto.startsWith("**Al terminar, el estudiante puede:**"));
const logros = bloques[iLogros + 1].items;
const temas = bloques.filter((b) => b.t === "h2");

// 3. Generar el cuerpo: las respuestas y la solución del reto se guardan para el final.
const codigo = (b) => {
  const html = b.lang === "python" ? hljs.highlight(b.texto, { language: "python" }).value : esc(b.texto);
  return `<pre class="fuente"><code>${html}</code></pre>`;
};
const cuerpo = [];
const respuestas = [];
let temaActual = "";
let destino = cuerpo;
let nPregunta = 0;

const empieza = (b, t) => b.t === "p" && b.texto.startsWith(t);
const principio = iLogros + 2;
for (let i = principio; i < bloques.length; i++) {
  const b = bloques[i];
  const sig = bloques[i + 1];
  if (b.t === "h2") {
    destino = cuerpo;
    temaActual = b.texto;
    cuerpo.push(`<h2>${enLinea(b.texto)}</h2>`);
  } else if (b.t === "codigo") {
    let html = codigo(b);
    let clase = "";
    const panel = bloques[i + 2];
    if (empieza(sig ?? {}, "Salida:") && panel?.t === "codigo") {
      html += `<div class="salida"><span>Salida</span><pre>${esc(panel.texto)}</pre></div>`;
      i += 2;
    } else if (empieza(sig ?? {}, "Error que muestra Python:") && panel?.t === "codigo") {
      html += `<div class="salida error"><span>Error que muestra Python</span><pre>${esc(panel.texto)}</pre></div>`;
      i += 2;
    } else clase = " solo";
    destino.push(`<div class="ejemplo${clase}">${html}</div>`);
  } else if (b.t === "lista") {
    destino.push(`<ul>${b.items.map((x) => `<li>${enLinea(x)}</li>`).join("")}</ul>`);
  } else if (empieza(b, "**Puntos clave")) {
    const items = sig.items;
    i++;
    cuerpo.push(`<aside class="clave"><h3>Puntos clave</h3><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></aside>`);
  } else if (empieza(b, "**Pregunta para la clase:**")) {
    nPregunta++;
    const q = b.texto.replace("**Pregunta para la clase:**", "").trim();
    const a = sig.texto.replace("**Respuesta esperada:**", "").trim();
    if (!empieza(sig, "**Respuesta esperada:**")) throw new Error("Pregunta sin respuesta: " + q);
    i++;
    cuerpo.push(`<aside class="piensa"><strong>Piensa · Pregunta ${nPregunta}.</strong> ${enLinea(frase(q))}<em>Respuesta al final de la guía.</em></aside>`);
    respuestas.push(`<h3>Pregunta ${nPregunta} <small>Tema ${esc(temaActual.split(" ")[0])}</small></h3>`, `<p>${enLinea(frase(a))}</p>`);
    destino = respuestas; // Lo que siga hasta el próximo tema es parte de la respuesta.
  } else if (empieza(b, "**Reto integrador:**")) {
    cuerpo.push(`<aside class="reto"><strong>Reto integrador.</strong> ${enLinea(frase(b.texto.replace("**Reto integrador:**", "")))}<em>Solución al final de la guía.</em></aside>`);
    respuestas.push(`<h3>Reto integrador <small>Tema ${esc(temaActual.split(" ")[0])}</small></h3>`);
    destino = respuestas;
  } else if (empieza(b, "**Practica:**")) {
    cuerpo.push(`<aside class="reto"><strong>Practica.</strong> ${enLinea(frase(b.texto.replace("**Practica:**", "")))}</aside>`);
  } else if (empieza(b, "**Regla del curso:**")) {
    destino.push(`<aside class="regla"><strong>Regla del curso.</strong> ${enLinea(frase(b.texto.replace("**Regla del curso:**", "")))}</aside>`);
  } else if (empieza(b, "**Error frecuente:**") || empieza(b, "**Otro error frecuente:**")) {
    const etiqueta = b.texto.startsWith("**Otro") ? "Otro error frecuente" : "Error frecuente";
    cuerpo.push(`<aside class="aviso"><strong>${etiqueta}.</strong> ${enLinea(frase(b.texto.replace(`**${etiqueta}:**`, "")))}</aside>`);
  } else if (b.t === "p") {
    destino.push(`<p${b.texto.trim().endsWith(":") ? ' class="introduce"' : ""}>${enLinea(b.texto)}</p>`);
  }
}

// 4. Documento.
const [c1, c2] = ajustes.colores;
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Guía de la Unidad ${n}: ${esc(titulo)}</title><meta name="author" content="${MARCA}"><style>${css(c1, c2)}</style></head><body>
<header class="portada">
  <div class="marca">${MARCA}</div>
  <div class="materia">${MATERIA} · Guía de la Unidad ${n}</div>
  <h1>${esc(titulo)}</h1>
</header>
<section class="resumen">
  <div>
    <h2>Objetivo</h2><p>${enLinea(objetivo.charAt(0).toUpperCase() + objetivo.slice(1))}</p>
    <h2>Al terminar esta guía podrás</h2><ul>${logros.map((l) => `<li>${enLinea(l)}</li>`).join("")}</ul>
  </div>
  <div>
    <h2>Temas</h2><ol style="list-style:none;padding:0">${temas.map((t) => `<li>${enLinea(t.texto)}</li>`).join("")}</ol>
  </div>
</section>
${cuerpo.join("\n")}
${respuestas.length ? `<section class="respuestas"><h1 class="seccion">Respuestas</h1><p>Intenta resolver cada pregunta antes de mirar aquí.</p>${respuestas.join("\n")}</section>` : ""}
</body></html>`;

// Control final: nada para el profesor, nada de NumPy y ningún Markdown sin convertir.
const visible = html.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<[^>]+>/g, " ");
const prohibido = visible.match(/web del curso|de la web|en clase|para la clase|el estudiante|los estudiantes|para el aula|respuesta esperada|numpy|\bnp\.|\bvectore?s?\b|\*\*/i);
if (prohibido) throw new Error(`Texto no apto para la guía: «${prohibido[0]}» … ${visible.slice(Math.max(0, prohibido.index - 60), prohibido.index + 60)}`);

// 5. Imprimir.
const SALIDA = join(RAIZ, "pdfs");
mkdirSync(SALIDA, { recursive: true });
const destinoPdf = join(SALIDA, `Guía Unidad ${n} - ${titulo}.pdf`);
await imprimir(html, destinoPdf, `Unidad ${n}`);
console.log(destinoPdf);
