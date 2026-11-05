// Prueba de punta a punta del panel del profesor y de la vista del estudiante (modo demostración).
// Requiere el servidor de la materia. Uso: node scripts/e2e-profesor.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { entrarComo, abrirCursoEnBarra, prepararProfesor } from "./e2e-ayuda-sesion.mjs";
import { mkdirSync, readFileSync } from "node:fs";

const URL = process.argv[2] ?? "http://localhost:5180/";
const OUT = process.argv[3] ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 950 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && errors.push(m.text()));
page.on("dialog", (d) => d.accept());
const tab = async (n) => {
  await abrirCursoEnBarra(page);
  await page.click(`.sb-curso-seccion:has-text('${n}')`);
  await page.waitForSelector(`.cu-cab h1:has-text('${n}')`);
};
const abrirCurso = async (nombre = "") => {
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.waitForSelector(".tb-tarjeta");
  await page.locator(".tb-tarjeta", { hasText: nombre }).locator(".tb-abrir").click();
  await page.waitForSelector(".cu-cab");
};
const verComo = (v) => entrarComo(page, v);
const fila = (t) => page.locator(".pf-tabla tbody tr", { hasText: t });

try {
  await page.goto(URL);
  await prepararProfesor(page);
  await page.waitForTimeout(1500);
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.waitForSelector(".tb");
  check("el tablero no ofrece datos de prueba", (await page.locator("text=datos de prueba").count()) === 0 && (await page.locator(".pf-demo").count()) === 0);

  // Crear un curso desde cero, sin datos de prueba.
  await page.click("button:has-text('Nuevo curso')");
  await page.fill(".hoja input[aria-label='Paralelo']", "Paralelo 1");
  await page.fill(".hoja input[aria-label='Periodo']", "2026");
  await page.click("button:has-text('Crear curso')");
  await page.waitForSelector(".cu-cab");
  await tab("Estudiantes");
  await page.fill(".py-entradas textarea", "Eva.Paz@example.com, Eva Paz\nmal-correo\nIvan Rio <ivan@example.com>\neva.paz@example.com");
  for (const p of ["Primer parcial", "Segundo parcial"]) await page.click(`.pa-nuevos button:has-text('${p}')`);
  await page.click("button:has-text('Crear cuentas')");
  await page.waitForSelector(".pf-tabla tbody tr:has-text('Eva Paz')");
  const aviso = await page.locator("[role=status]").first().innerText();
  check("la lista blanca agrega válidos, quita repetidos y separa inválidos", aviso.startsWith("2 agregados") && (await page.inputValue(".py-entradas textarea")) === "mal-correo", aviso);

  await tab("Ejercicios");
  await fila("Unidad 1").locator("button:has-text('Publicar ahora')").click();
  await tab("Tareas");
  await page.click("button:has-text('Nueva tarea')");
  await page.click(".pf-form button:has-text('Publicar')");
  check("una tarea incompleta no se publica", (await page.locator(".pf-form [role=alert]").innerText()).includes("título"));
  await page.fill(".hoja label:has-text('Título') input", "Práctica de cadenas");
  await page.click(".pf-form summary:has-text('Unidad 1')");
  await page.click(".pf-form label:has-text('Total de una compra')");
  await page.click(".pf-form label:has-text('Limpiar un texto')");
  await page.click(".pf-form button:has-text('Publicar')");
  await page.waitForSelector(".pf-tabla tbody tr:has-text('Práctica de cadenas')");
  check("la tarea queda abierta", (await fila("Práctica de cadenas").innerText()).includes("Abierta"));
  await page.screenshot({ path: `${OUT}/profesor-tareas.png` });

  // Estudiante: solo lectura, unidades publicadas y entrega.
  await verComo("eva.paz@example.com");
  await abrirCurso("Paralelo 1");
  await tab("Tareas");
  await page.waitForSelector(".pr-tareas");
  check("el estudiante ve su tarea", (await page.locator(".pr-tarea").innerText()).includes("Práctica de cadenas"));
  check("no ve el panel del profesor", (await page.locator(".sb-curso-seccion:has-text('Estudiantes')").count()) === 0);
  await tab("Ejercicios");
  const titulos = await page.locator(".pr-unidad h2").allInnerTexts();
  check("solo ve las unidades publicadas", titulos.some((t) => t.startsWith("Unidad 1")) && !titulos.some((t) => t.startsWith("Unidad 2")), titulos.join(" | "));
  await page.evaluate(() => { location.hash = "#/practica/u2-01"; });
  await page.waitForTimeout(400);
  check("no abre un ejercicio de una unidad oculta", (await page.locator(".pr-editor").count()) === 0);
  await page.evaluate(() => { location.hash = "#/curso/x"; });
  await abrirCurso("Paralelo 1");
  await tab("Tareas");
  await page.waitForSelector(".pr-tareas");
  await page.click(".pr-tarea .pr-item:has-text('Total de una compra')");
  await page.waitForSelector(".pr-entrega");
  await page.fill(".pr-editor", 'precio = float(input("Precio unitario: "))\ncantidad = int(input("Cantidad: "))\ntotal = precio * cantidad\nprint(f"Total: {total:.2f}")\nprint(f"Con 10% de descuento: {total * 0.9:.2f}")');
  await page.click(".pr-entrega button:has-text('Entregar')");
  await page.waitForSelector(".pr-entregado", { timeout: 90000 });
  check("la entrega correcta se califica sola", (await page.locator(".pr-entregado").innerText()).includes("nota 5"), await page.locator(".pr-entregado").innerText());
  await page.screenshot({ path: `${OUT}/estudiante-entrega.png` });

  // Profesor: calificaciones, revisión y comentario.
  await verComo("profesor");
  await abrirCurso("Paralelo 1");
  await tab("Calificaciones");
  check("la nota aparece en calificaciones", (await fila("Eva Paz").innerText()).includes("5"), (await fila("Eva Paz").innerText()).replace(/\s+/g, " "));
  await fila("Eva Paz").locator("td.der button").first().click();
  await page.waitForSelector(".pf-revision");
  await page.waitForFunction(() => document.querySelector(".pf-revision details"));
  const revision = page.locator(".pf-revision").first();
  check("el profesor ve la solución", (await revision.locator("details").count()) === 1);
  await revision.locator("button:has-text('Recalcular')").click();
  await revision.locator(".pf-meta:has-text('casos correctos')").waitFor({ timeout: 60000 });
  check("recalcular confirma el resultado", (await revision.locator(".pf-meta").innerText()).includes("2 de 2"), await revision.locator(".pf-meta").innerText());
  await revision.locator("input[type=number]").fill("99");
  check("no acepta una nota mayor al máximo", await revision.locator("button:has-text('Guardar')").isDisabled());
  await revision.locator("input[type=number]").fill("4");
  await revision.locator(".crece input").fill("Buen trabajo, revisa los nombres.");
  await revision.locator("button:has-text('Guardar')").click();
  await page.waitForSelector(".pf-guardado");
  await page.screenshot({ path: `${OUT}/profesor-revision.png` });
  await page.click("button:has-text('Volver al panel')");
  await page.waitForSelector(".pf-tabla");
  const [descarga] = await Promise.all([page.waitForEvent("download"), page.click("button:has-text('Descargar CSV')")]);
  const csv = readFileSync(await descarga.path(), "utf8");
  check("el CSV trae la nota del profesor", csv.includes("eva.paz@example.com,Eva Paz,4,4"), csv.split("\n")[1]?.trim());
  await page.screenshot({ path: `${OUT}/profesor-notas.png` });

  await verComo("eva.paz@example.com");
  await abrirCurso("Paralelo 1");
  await tab("Tareas");
  await page.waitForSelector(".pr-comentario");
  check("el estudiante ve el comentario y su nota", (await page.locator(".pr-tarea").innerText()).includes("Buen trabajo") && (await page.locator(".pr-tarea").innerText()).includes("4 de 10"));
  await verComo("profesor");

  // Datos de prueba: tienen una entrega correcta, una incorrecta y una por revisar.
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.evaluate(() => window.__bloques.cargarDemo());
  await abrirCurso("Paralelo demo A");
  await page.waitForSelector(".pf-datos");
  await page.screenshot({ path: `${OUT}/profesor-resumen.png` });
  check("los datos de prueba incluyen una revisión pendiente", (await page.locator(".pf-fila:has-text('Ana Demo')").count()) === 1);
  await page.reload();
  await page.waitForSelector(".sb-item");
  await page.waitForTimeout(1000);
  check("los datos se conservan al recargar", (await page.locator(".sb-curso-nombre:has-text('Fundamentos')").count()) === 1);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n").slice(0,3).join(" "));
  await page.screenshot({ path: `${OUT}/profesor-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
