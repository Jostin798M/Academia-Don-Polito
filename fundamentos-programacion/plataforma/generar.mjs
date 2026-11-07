// Publica la materia para la plataforma: ejercicios sin soluciones y PDF para estudiantes.
// Las salidas esperadas se calculan con el mismo Python del navegador, para que coincidan al comprobar.
// Uso: node plataforma/generar.mjs
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..");
const BLOQUES = join(RAIZ, "..", "bloques");
const { chromium } = createRequire(join(BLOQUES, "package.json"))("playwright-core");
const RUNNER = readFileSync(join(BLOQUES, "src/python/runner.py"), "utf8");
const VERSION = /PYODIDE_VERSION = "([^"]+)"/.exec(readFileSync(join(BLOQUES, "src/python/protocol.ts"), "utf8"))[1];
const URL_PYODIDE = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`;

const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const pagina = await nav.newPage();
await pagina.goto("https://cdn.jsdelivr.net/robots.txt").catch(() => {});
await pagina.evaluate(async ({ url, runner }) => {
  const { loadPyodide } = await import(`${url}pyodide.mjs`);
  window.py = await loadPyodide({ indexURL: url });
  window.py.runPython(runner);
}, { url: URL_PYODIDE, runner: RUNNER });

const correr = (peticion) =>
  pagina.evaluate(async (p) => {
    await window.py.loadPackagesFromImports(`${p.codigo}\n${p.llamadas ?? ""}`);
    return JSON.parse(window.py.globals.get("_ejecutar")(JSON.stringify(p)));
  }, peticion);

const problemas = [];
const practica = [];
const fuentes = []; // Texto de las soluciones, para comprobar que no se publica.

const enunciados = [];
const referencias = new Map();
// Primero los ejercicios de práctica; después las tareas, que son otros enunciados con las mismas reglas.
for (const [n, prefijo, destino] of [1, 2, 3, 4, 5].map((x) => [x, "u", practica]).concat([1, 2, 3, 4, 5].map((x) => [x, "t", enunciados]))) {
  const { HOJA: HOJA_UNIDAD } = await import(join(RAIZ, "pdf", "hojas", `unidad-${n}.mjs`));
  const HOJA = prefijo === "u" ? HOJA_UNIDAD : { ...HOJA_UNIDAD, ejercicios: (await import(join(RAIZ, "pdf", "tareas", `unidad-${n}.mjs`))).TAREAS };
  const ejercicios = [];
  let k = 0;
  for (const e of HOJA.ejercicios) {
    k++;
    const id = `${prefijo}${n}-${String(k).padStart(2, "0")}`;
    const prohibir = HOJA.prohibir.filter((p) => !(e.permitir ?? []).includes(p));
    const reglas = { prohibir, sinUsar: e.sinUsar, exige: e.exige };
    const base = { id, nivel: e.nivel, tema: e.tema, titulo: e.titulo, enunciado: e.enunciado, llamadas: e.llamadas, archivos: e.archivos, masPractica: e.masPractica, ...reglas };

    if (e.pregunta) {
      ejercicios.push({ ...base, tipo: "pregunta", codigoDado: e.dado, casos: [] });
      continue;
    }
    if (!e.traza) fuentes.push({ id, e });
    const casos = [];
    for (const c of e.casos ?? [{}]) {
      const r = await correr({ codigo: e.solucion, llamadas: e.llamadas, entradas: c.entradas ?? [], archivos: e.archivos, ...reglas });
      const faltas = [...r.prohibidas, ...r.usadas, ...r.faltan];
      if (r.error) problemas.push(`${id} ${e.titulo}: ${r.error}`);
      if (faltas.length) problemas.push(`${id} ${e.titulo}: la solución no cumple ${faltas.join(", ")}`);
      if (r.sobran.length) problemas.push(`${id} ${e.titulo}: sobran entradas`);
      casos.push({ entradas: c.entradas ?? [], esperada: r.salida });
    }
    if (e.esperada && casos[0].esperada !== e.esperada) problemas.push(`${id} ${e.titulo}: salida distinta de la esperada`);
    if (e.depurar && !(await correr({ codigo: e.dado, archivos: e.archivos })).error) problemas.push(`${id}: el código dado debería fallar`);
    if (e.refactor && (await correr({ codigo: e.dado, archivos: e.archivos })).salida !== casos[0].esperada) problemas.push(`${id}: reescribirlo cambia la salida`);
    ejercicios.push({
      ...base,
      tipo: e.traza ? "traza" : "codigo",
      inicial: e.depurar || e.refactor ? e.dado : undefined,
      codigoDado: e.traza ? e.solucion : undefined,
      casos,
    });
  }
  destino.push(...ejercicios);
  referencias.set(n, HOJA_UNIDAD);
}

// Todo se publica por tema, en orden de clase. Los identificadores de los ejercicios no cambian: de ellos dependen el progreso y las entregas.
const { temas: TEMARIO } = JSON.parse(readFileSync(join(RAIZ, "fuente", "temario.json"), "utf8"));
const { referenciaDelTema } = await import(join(RAIZ, "pdf", "referencia.mjs"));
const temaDe = (e) => Math.max(...[...e.tema.matchAll(/(\d+)\.\d+/g)].map((m) => Number(m[1])));
const porId = new Map(practica.map((e) => [e.id, e]));
const entrada = (t, ejercicios) => ({ tema: t.n, titulo: t.titulo, indicacion: `Resuelve usando solo lo visto hasta el Tema ${t.n}.`, referencia: referenciaDelTema(referencias.get(t.origen), t.n, t.origen), ejercicios });
const temas = TEMARIO.map((t) => entrada(t, t.apartados.flatMap((a) => a.ejercicios).map((id) => {
  if (!porId.has(id)) throw new Error(`El temario pide ${id}, que no existe`);
  return porId.get(id);
}).concat(practica.filter((e) => e.masPractica && temaDe(e) === t.n))));
const asignados = new Set(temas.flatMap((t) => t.ejercicios.map((e) => e.id)));
for (const e of practica) if (!asignados.has(e.id)) throw new Error(`${e.id} no está en el temario`);
const bancoTareas = TEMARIO.map((t) => entrada(t, enunciados.filter((e) => temaDe(e) === t.n))).filter((t) => t.ejercicios.length);

// Banco de preguntas: la respuesta marcada se comprueba ejecutando el código.
const { BANCO } = await import(join(AQUI, "banco", "preguntas.mjs"));
const banco = [];
const limpiar = (t) => t.trimEnd();
for (const [i, q] of BANCO.entries()) {
  const id = `banco-${i + 1}`;
  const p = { id, tipo: q.tipo, enunciado: q.enunciado, tema: q.tema, codigoDado: q.codigoDado, comentarioCorrecto: q.comentarioCorrecto, comentarioIncorrecto: q.comentarioIncorrecto };
  if (q.opciones) p.opciones = q.opciones.map((o, j) => ({ id: `${id}-${j}`, texto: o.texto, correcta: !!o.correcta }));
  if (q.tipo === "vf") p.opciones = [{ id: `${id}-v`, texto: "Verdadero", correcta: q.correcta }, { id: `${id}-f`, texto: "Falso", correcta: !q.correcta }];
  if (q.aceptadas) p.aceptadas = q.aceptadas;
  if (q.tipo === "numerica") p.numerica = { modo: "exacta", valor: q.valor, margen: 0 };
  if (q.pares) { p.pares = q.pares; p.distractores = q.distractores; }
  if (q.verificar) {
    const r = await correr({ codigo: q.codigoDado });
    if (r.error) problemas.push(`${id}: el código da error: ${r.error}`);
    const salida = limpiar(r.salida);
    const marcada = q.tipo === "numerica" ? String(q.valor) : q.opciones.find((o) => o.correcta).texto;
    if (salida !== marcada) problemas.push(`${id}: la respuesta marcada es «${marcada}» y el programa imprime «${salida}»`);
    if (q.opciones && q.opciones.filter((o) => o.texto === salida).length !== 1) problemas.push(`${id}: la salida no coincide con una sola opción`);
  }
  if (q.tipo === "codigo") {
    const casos = [];
    for (const c of q.casos) {
      const r = await correr({ codigo: q.solucion, llamadas: q.llamadas, entradas: c.entradas ?? [], prohibir: q.prohibir });
      if (r.error || r.prohibidas.length) problemas.push(`${id}: la solución falla: ${r.error ?? r.prohibidas}`);
      casos.push({ entradas: c.entradas ?? [], esperada: r.salida });
    }
    p.codigo = { llamadas: q.llamadas, casos, prohibir: q.prohibir, solucion: q.solucion };
  }
  banco.push(p);
}
await nav.close();
if (problemas.length) throw new Error("No se publicó nada:\n- " + problemas.join("\n- "));

// PDF para estudiantes. La carpeta «Solo profesor» nunca se publica.
const publico = join(AQUI, "publico");
rmSync(join(publico, "pdfs"), { recursive: true, force: true }); // Un PDF retirado no debe seguir publicado.
mkdirSync(join(publico, "pdfs"), { recursive: true });
const pdfs = [];
for (const archivo of readdirSync(join(RAIZ, "pdfs")).filter((f) => f.endsWith(".pdf")).sort()) {
  copyFileSync(join(RAIZ, "pdfs", archivo), join(publico, "pdfs", archivo));
  pdfs.push({ titulo: archivo.replace(/\.pdf$/, "").replace(/^Hoja de ejercicios /, "").replace(/^Guía /, "").replace(/^Diapositivas /, ""), grupo: archivo.startsWith("Guía") ? "Guías" : archivo.startsWith("Diapositivas") ? "Diapositivas" : archivo.startsWith("Formulario") ? "Formularios" : "Hojas de ejercicios", archivo });
}

const titulosPractica = new Set(practica.map((e) => e.titulo));
for (const e of bancoTareas.flatMap((u) => u.ejercicios)) if (titulosPractica.has(e.titulo)) throw new Error(`La tarea «${e.titulo}» repite un ejercicio de práctica`);
const json = JSON.stringify({ version: VERSION, temas, bancoTareas, pdfs });
// Ninguna línea propia de una solución puede quedar en el archivo público.
const publicados = new Map([...practica, ...enunciados].map((x) => [x.id, JSON.stringify(x)]));
for (const { id, e } of fuentes) {
  const propio = publicados.get(id);
  const fuga = e.solucion.split("\n").map((l) => l.trim()).filter((l) => l.length > 12).find((l) => {
    const texto = JSON.stringify(l).slice(1, -1);
    return propio.includes(texto) && !(e.dado ?? "").includes(l) && !(e.llamadas ?? "").includes(l) && !e.enunciado.includes(l.split(" = ")[1] ?? l);
  });
  if (fuga) throw new Error(`La solución de ${id} aparece en el archivo público: ${fuga}`);
}
if (/"revisar"|"solucion"|Solo profesor/.test(json)) throw new Error("El archivo público contiene datos del profesor");
writeFileSync(join(publico, "ejercicios.json"), json);

// Solo para el profesor. En la nube irá en una tabla protegida; nunca debe publicarse como archivo.
const profesor = join(AQUI, "profesor");
mkdirSync(profesor, { recursive: true });
const soluciones = {};
for (const n of [1, 2, 3, 4, 5]) {
  const { HOJA } = await import(join(RAIZ, "pdf", "hojas", `unidad-${n}.mjs`));
  HOJA.ejercicios.forEach((e, i) => {
    soluciones[`u${n}-${String(i + 1).padStart(2, "0")}`] = { solucion: e.solucion, llamadas: e.llamadas, revisar: e.revisar };
  });
}
for (const n of [1, 2, 3, 4, 5]) {
  const { TAREAS } = await import(join(RAIZ, "pdf", "tareas", `unidad-${n}.mjs`));
  TAREAS.forEach((e, i) => {
    soluciones[`t${n}-${String(i + 1).padStart(2, "0")}`] = { solucion: e.solucion, llamadas: e.llamadas, revisar: e.revisar };
  });
}
writeFileSync(join(profesor, "soluciones.json"), JSON.stringify(soluciones));
writeFileSync(join(profesor, "banco.json"), JSON.stringify(banco));
console.log(`${banco.length} preguntas de banco verificadas.`);
console.log(`${bancoTareas.reduce((a, u) => a + u.ejercicios.length, 0)} tareas verificadas.`);
console.log(`${practica.length} ejercicios y ${pdfs.length} PDF publicados con Pyodide ${VERSION}.`);
