// Exporta páginas a PDF en un navegador real y guarda los archivos para inspección.
// Uso: node scripts/pdf-check.mjs [url] [carpeta] ; requiere `npm run dev`.
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";

const URL = process.argv[2] ?? "http://localhost:5173/";
const OUT = process.argv[3] ?? "pdf-out";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const page = await (await browser.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(URL);
await page.waitForFunction(() => window.__bloques?.pdf);

// Página de estrés construida con las acciones del núcleo.
const ids = await page.evaluate(() => {
  const { actions: A, store } = window.__bloques;
  const page = A.createPage({ title: 'Estrés: "comillas", \\barras\\, #almohadillas y $dólares$ ]corchetes[', icon: "🧪" });
  A.setFormat(page.id, { page_cover: "gradient:4" });
  const add = (type, props = {}, format = {}, parent = page.id) => A.insertInside(parent, type, { properties: props, format });
  const lorem = "La maquetación tipográfica de calidad requiere respetar la retícula, controlar las líneas viudas y huérfanas, y dividir las palabras correctamente según el idioma. ";
  add("header", { title: [["1. Texto y formato"]] });
  add("text", { title: [["Texto con "], ["negrita", [["b"]]], [", "], ["cursiva", [["i"]]], [", "], ["código en línea", [["c"]]], [", "], ["rojo", [["h", "red"]]], [", "], ["fondo amarillo", [["h", "yellow_background"]]], [", "], ["un enlace", [["a", "https://typst.app"]]], [" y una ecuación "], ["⁍", [["e", "\\frac{a}{b} + \\sqrt{x^2+1}"]]], ["."]] });
  add("text", { title: [['Intento de inyección: #set page(fill: red) ] [ #pagebreak() "\\" ${ } <label> @ref `raw` *x* _y_']] });
  for (let i = 0; i < 6; i++) add("text", { title: [[lorem.repeat(3)]] });
  add("sub_header", { title: [["2. Listas"]] });
  const b1 = add("bulleted_list", { title: [["Primer elemento"]] });
  add("bulleted_list", { title: [["Anidado"]] }, {}, b1.id);
  add("bulleted_list", { title: [["Segundo elemento"]] });
  add("numbered_list", { title: [["Uno"]] });
  add("numbered_list", { title: [["Dos"]] });
  add("to_do", { title: [["Tarea hecha"]], checked: true });
  add("to_do", { title: [["Tarea pendiente"]], checked: false });
  const tg = add("toggle", { title: [["Desplegable CERRADO (debe salir expandido)"]] }, { toggle_open: false });
  add("text", { title: [["Contenido oculto del desplegable."]] }, {}, tg.id);
  add("quote", { title: [["Una cita larga. " + lorem]] });
  add("callout", { title: [["Llamada informativa con fondo azul."]] }, { callout_icon: "💡", block_color: "blue_background" });
  add("sub_header", { title: [["3. Código"]] });
  add("code", { title: [["const url = 'https://ejemplo.com/" + "a".repeat(180) + "';\nfunction suma(a: number, b: number) {\n  return a + b; // comentario\n}"]] }, { code_language: "typescript" });
  add("equation", { title: [["\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}"]] });
  add("equation", { title: [["\\badcommand{"]] });
  // Imagen generada (800×300)
  const cv = document.createElement("canvas");
  cv.width = 800; cv.height = 300;
  const g = cv.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 800, 300); grad.addColorStop(0, "#667eea"); grad.addColorStop(1, "#764ba2");
  g.fillStyle = grad; g.fillRect(0, 0, 800, 300); g.fillStyle = "#fff"; g.font = "bold 48px sans-serif"; g.fillText("Imagen de prueba", 200, 170);
  add("image", {}, { display_source: cv.toDataURL("image/png") });
  add("image", {}, { display_source: "https://imposible.invalid/foto.png" });
  add("bookmark", {}, { display_source: "https://typst.app/docs" });
  add("divider");
  add("table_of_contents");
  // BD en línea de 12 columnas y 40 filas
  const schema = { title: { name: "Nombre", type: "title" } };
  const names = ["Estado", "Prioridad", "Responsable", "Inicio", "Fin", "Horas", "Coste", "Hecho", "Etiquetas", "Notas", "Web"];
  const types = ["status", "select", "text", "date", "date", "number", "number", "checkbox", "multi_select", "text", "url"];
  const opts = (vals) => vals.map((v, i) => ({ id: "o" + v, value: v, color: ["green", "blue", "red", "orange"][i % 4], group: "todo" }));
  names.forEach((n, i) => { schema["p" + i] = { name: n, type: types[i], ...(["status", "select", "multi_select"].includes(types[i]) ? { options: opts(["Alta", "Media", "Baja", "Listo"]) } : {}), ...(i === 6 ? { number_format: "euro" } : {}) }; });
  const db = A.createDatabase({ inline: true, title: "Proyecto grande", parentId: page.id, schema });
  for (let r = 0; r < 40; r++) {
    A.addRow(db.collection_id, { title: [["Tarea número " + (r + 1)]], p0: "o" + ["Alta", "Listo"][r % 2], p1: "oMedia", p2: [["Persona " + r]], p3: { start: "2026-10-" + String(1 + (r % 28)).padStart(2, "0") }, p4: { start: "2026-11-01" }, p5: r * 1.5, p6: r * 120, p7: r % 3 === 0, p8: ["oAlta", "oBaja"], p9: [["Nota bastante larga para la fila " + r]], p10: "https://ejemplo.com/" + r });
  }
  // BD estrecha de 3 columnas
  const db2 = A.createDatabase({ inline: true, title: "Lista corta", parentId: page.id, schema: { title: { name: "Nombre", type: "title" }, x: { name: "Hecho", type: "checkbox" } } });
  for (let r = 0; r < 5; r++) A.addRow(db2.collection_id, { title: [["Elemento " + r]], x: r % 2 === 0 });
  return { stress: page.id, guide: A.getSpace().pages[0], tasks: A.getSpace().pages[1] };
});

async function exportPdf(id, opts, name) {
  const r = await page.evaluate(async ([id, opts]) => {
    const P = window.__bloques.pdf;
    try {
      const t = performance.now();
      const res = await P.compilePage(id, { ...P.DEFAULT_PDF_OPTIONS, ...opts });
      const b = res.pdf;
      let s = "";
      for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
      return { b64: btoa(s), ms: performance.now() - t, compileMs: res.ms };
    } catch (e) {
      return { err: String(e?.message ?? e) };
    }
  }, [id, opts]);
  if (r.err) {
    console.log(`✘ ${name}: ${r.err.slice(0, 1500)}`);
    return false;
  }
  writeFileSync(`${OUT}/${name}.pdf`, Buffer.from(r.b64, "base64"));
  console.log(`✔ ${name}.pdf (${Math.round(r.ms)} ms total, ${Math.round(r.compileMs)} ms compilación)`);
  return true;
}

const t0 = Date.now();
await page.evaluate(() => window.__bloques.pdf.preloadPdfEngine());
console.log(`motor listo en ${Date.now() - t0} ms`);
await exportPdf(ids.stress, {}, "estres");
await exportPdf(ids.guide, {}, "guia");
await exportPdf(ids.tasks, {}, "tareas");
await exportPdf(ids.stress, { paper: "us-letter", font: "serif", inkSaver: true, toc: true, margins: "wide" }, "estres-serif-tinta");
console.log(errors.length ? `errores: ${errors.join(" | ").slice(0, 1500)}` : "sin errores de consola");
await browser.close();
