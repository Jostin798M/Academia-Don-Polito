// Genera la hoja de ejercicios de un tema: una versión para estudiantes y otra con soluciones.
// Cada solución se ejecuta de verdad; si falla, usa algo prohibido en la unidad o no da lo esperado, no se genera nada.
// Uso: node pdf/generar-hoja.mjs 8      (con PYTHON=ruta si hace falta otro intérprete)
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MARCA, MATERIA, css, esc, enLinea, imprimir } from "./comun.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..");
const hljs = createRequire(join(RAIZ, "..", "bloques", "package.json"))("highlight.js");
const numeroTema = Number(process.argv[2]);
const TEMA = JSON.parse(readFileSync(join(RAIZ, "fuente", "temario.json"), "utf8")).temas.find((t) => t.n === numeroTema);
if (!TEMA) throw new Error(`No existe el tema ${process.argv[2]}`);
const n = TEMA.unidad;
// Las hojas en PDF tienen ejercicios propios, más exigentes que los de la plataforma. Cada uno va al último tema que necesita.
const { HOJA: BASE } = await import(`./hojas/unidad-${n}.mjs`);
const { EJERCICIOS } = await import(`./hojas-pdf/unidad-${n}.mjs`);
const temaDe = (e) => Math.max(...[...e.tema.matchAll(/(\d+)\.\d+/g)].map((m) => Number(m[1])));
const ejerciciosDelTema = EJERCICIOS.filter((e) => temaDe(e) === numeroTema);
if (!ejerciciosDelTema.length) throw new Error(`El Tema ${numeroTema} no tiene ejercicios para su hoja`);
// La referencia solo trae lo que ya se vio: en la Unidad 1, las cadenas llegan en el Tema 4 y las listas en el 8.
const referenciaDelTema = BASE.referencia.filter(([t]) => n !== 1 || (t === "Cadenas" ? numeroTema >= 4 : t === "Listas" || t === "random" ? numeroTema >= 8 : t === "f-strings" ? numeroTema >= 3 : true));
// En la Unidad 2, los Temas 6 y 7 van antes de las listas y los bucles.
const antesDeBucles = n === 2 && numeroTema <= 7;
const referenciaVisible = antesDeBucles ? referenciaDelTema.filter(([t]) => t !== "Listas").map(([t, l]) => [t, l.filter((x) => !/\b(for|while)\b|range|enumerate|x in l/.test(x))]).filter(([, l]) => l.length) : referenciaDelTema;
const HOJA = { ...BASE, titulo: TEMA.titulo, referencia: referenciaVisible, ejercicios: ejerciciosDelTema, indicacion: `Reto del Tema ${numeroTema}. Usa solo lo visto hasta este tema. Estos ejercicios no están en la plataforma.` };

const ejecutar = (codigo, entradas, prohibir, archivos = {}) => {
  const cwd = mkdtempSync(join(tmpdir(), "hoja-"));
  for (const [nombre, contenido] of Object.entries(archivos)) writeFileSync(join(cwd, nombre), contenido);
  const r = spawnSync(process.env.PYTHON ?? "python3", ["-I", join(AQUI, "ejecutar.py")], {
    input: JSON.stringify({ codigo, entradas, prohibir }), encoding: "utf8", timeout: 20000, cwd,
  });
  rmSync(cwd, { recursive: true, force: true });
  if (r.status !== 0) throw new Error(`No se pudo ejecutar: ${r.stderr || r.error}`);
  return JSON.parse(r.stdout);
};

// Comprobar todos los ejercicios antes de generar nada.
const problemas = [];
for (const e of HOJA.ejercicios) {
  const prohibir = HOJA.prohibir.filter((p) => !(e.permitir ?? []).includes(p));
  const completo = e.llamadas ? `${e.solucion}\n\n${e.llamadas}` : e.solucion;
  if (e.pregunta) {
    if (e.dadoFalla && !ejecutar(e.dado, [], [], e.archivos).error) problemas.push(`${e.titulo}: el código dado debería fallar`);
    continue;
  }
  e.salidas = (e.casos ?? [{}]).map((c) => {
    const r = ejecutar(completo, c.entradas ?? [], prohibir, e.archivos);
    if (r.error) problemas.push(`${e.titulo}: ${r.error}`);
    if (r.reglas.length) problemas.push(`${e.titulo}: usa ${r.reglas.join(", ")}`);
    if (r.sobran.length) problemas.push(`${e.titulo}: sobran entradas ${r.sobran}`);
    return r.salida;
  });
  if (e.esperada && e.salidas[0] !== e.esperada) problemas.push(`${e.titulo}: salida distinta de la esperada: ${JSON.stringify(e.salidas[0])}`);
  if (e.depurar && !ejecutar(e.dado, [], [], e.archivos).error) problemas.push(`${e.titulo}: el código dado debería fallar`);
  if (e.refactor && ejecutar(e.dado, [], [], e.archivos).salida !== e.salidas[0]) problemas.push(`${e.titulo}: la versión reescrita no da la misma salida`);
}
if (problemas.length) throw new Error("Hoja no generada:\n- " + problemas.join("\n- "));

const py = (t) => `<pre class="fuente"><code>${hljs.highlight(t, { language: "python" }).value}</code></pre>`;
const panel = (rotulo, t) => `<div class="salida"><span>${rotulo}</span><pre>${esc(t.trimEnd())}</pre></div>`;
const NIVELES = ["Fácil", "Intermedio", "Avanzado"];
const COLOR = { Fácil: "#15803d", Intermedio: "#b45309", Avanzado: "#b91c1c" };

function documento(docente) {
  const [c1, c2] = HOJA.colores;
  let num = 0;
  const secciones = NIVELES.map((nivel) => {
    const lista = HOJA.ejercicios.filter((e) => e.nivel === nivel);
    if (lista.length === 0) return "";
    return `<h2 class="nivel" style="color:${COLOR[nivel]}">Nivel ${nivel.toLowerCase()}</h2>` + lista.map((e) => {
      num++;
      let cuerpo = `<p>${enLinea(e.enunciado)}</p>`;
      for (const [nombre, contenido] of Object.entries(e.archivos ?? {})) cuerpo += `<div class="ejemplo ejecucion">${panel(`Archivo ${nombre}`, contenido)}</div>`;
      if (e.dado) cuerpo += `<div class="ejemplo">${py(e.dado)}</div>`;
      if (e.traza && !docente) cuerpo += `<div class="ejemplo">${py(e.solucion)}</div>`;
      const conEjemplo = !e.traza && !e.depurar && !e.pregunta && !e.refactor;
      if (!docente && conEjemplo) cuerpo += `<div class="ejemplo ejecucion">${e.llamadas ? `<div class="uso">${py(e.llamadas)}</div>` : ""}${panel(e.llamadas ? "Salida" : "Ejemplo de ejecución", e.salidas[0])}</div>`;
      if (docente) {
        if (!e.pregunta) {
          const codigo = e.llamadas ? `${e.solucion}\n\n${e.llamadas}` : e.solucion;
          cuerpo += `<div class="ejemplo">${py(codigo)}${e.salidas.map((s, i) => panel(e.salidas.length > 1 ? `Salida, caso ${i + 1}` : "Salida", s)).join("")}</div>`;
        }
        cuerpo += `<aside class="revisar"><strong>${e.pregunta ? "Respuesta." : "Qué revisar."}</strong> ${enLinea(e.revisar)}</aside>`;
      }
      return `<article><h3>${num}. ${esc(e.titulo)} <small>${/^\d/.test(e.tema) ? "Tema " : ""}${esc(e.tema)}</small></h3>${cuerpo}</article>`;
    }).join("");
  }).join("");
  const referencia = HOJA.referencia.map(([t, l]) => `<div><strong>${esc(t)}</strong>${l.map((x) => `<code>${esc(x)}</code>`).join("")}</div>`).join("");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Hoja de ejercicios del Tema ${numeroTema}${docente ? " (soluciones)" : ""}</title><style>${css(c1, c2)}
.aviso-docente { margin: 12px 0 0; padding: 8px 13px; border-radius: 7px; background: #fdecea; color: #8f1d14; font-weight: 600; }
.indicaciones { margin: 14px 0 6px; }
.referencia { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 22px; margin: 8px 0 4px; padding: 11px 14px; background: #f3f5f9; border-radius: 7px; break-inside: avoid; }
.referencia h3 { grid-column: 1 / -1; margin: 0; font-size: 9.5pt; }
.referencia strong { display: block; font-size: 8.5pt; color: #3a4658; margin-bottom: 2px; }
.referencia code { display: inline-block; margin: 0 4px 3px 0; font-size: 7.6pt; background: #fff; }
h2.nivel { margin-top: 18px; padding-bottom: 3px; border-bottom: 2px solid currentColor; font-size: 13pt; }
article { break-inside: avoid; margin-bottom: 13px; }
article h3 { margin: 10px 0 3px; font-size: 11pt; break-after: avoid; }
article small { font-weight: 400; color: #5a6678; margin-left: 5px; font-size: 8.5pt; }
.ejecucion .salida { border-top: 0; background: #f6f8fb; }
.uso + .salida { border-top: 1px solid #d8dee8; background: #fff; }
.revisar { background: #e9f2fd; border-left: 3px solid #2563c9; border-radius: 0 7px 7px 0; font-size: 9.5pt; }
</style></head><body>
<header class="portada">
  <div class="marca">${MARCA}</div>
  <div class="materia">${MATERIA} · Hoja de ejercicios del Tema ${numeroTema}${docente ? " · Soluciones" : ""}</div>
  <h1>${esc(HOJA.titulo)}</h1>
</header>
${docente ? `<div class="aviso-docente">Versión para el profesor. No repartir a los estudiantes.</div>` : ""}
<p class="indicaciones">${enLinea(HOJA.indicacion)}</p>
${docente ? "" : `<section class="referencia"><h3>Funciones de referencia</h3>${referencia}</section>`}
${secciones}
</body></html>`;
}

const visible = (h) => h.replace(/<style>[\s\S]*?<\/style>/, "").replace(/<[^>]+>/g, " ");
const est = documento(false);
const doc = documento(true);
const fuga = visible(est).match(/qué revisar|respuesta\.|versión para el profesor|numpy|\*\*/i);
if (fuga) throw new Error(`Texto no apto en la hoja del estudiante: ${fuga[0]}`);
// Las soluciones solo pueden aparecer en la hoja del estudiante si el ejercicio es «¿qué imprime?».
for (const e of HOJA.ejercicios) {
  if (e.traza || e.pregunta) continue;
  // Ninguna línea propia de la solución puede aparecer entre los códigos que ve el estudiante.
  const mostrado = visible(est);
  const propias = e.solucion.split("\n").map((l) => l.trim()).filter((l) => l.length > 12 && !(e.dado ?? "").includes(l) && !(e.llamadas ?? "").includes(l) && !e.enunciado.includes(l.split(" = ")[1] ?? l));
  const filtrada = propias.find((l) => mostrado.includes(esc(l)));
  if (filtrada) throw new Error(`La hoja del estudiante muestra la solución de «${e.titulo}»: ${filtrada}`);
}

const carpeta = join(RAIZ, "pdfs");
const carpetaDocente = join(carpeta, "Solo profesor");
mkdirSync(carpetaDocente, { recursive: true });
const nombre = `Hoja de ejercicios Tema ${String(numeroTema).padStart(2, "0")} (Unidad ${n}) - ${HOJA.titulo.replace(":", " -")}`;
await imprimir(est, join(carpeta, `${nombre}.pdf`), `Hoja del Tema ${numeroTema}`);
await imprimir(doc, join(carpetaDocente, `${nombre} - Soluciones.pdf`), `Soluciones del Tema ${numeroTema}`);
console.log(`${HOJA.ejercicios.length} ejercicios comprobados.`);
