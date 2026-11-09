// Prueba de la segunda materia: un curso de Estadística con su material, sus ejercicios numéricos y de opción,
// y un estudiante que solo ve lo de su curso. Fundamentos sigue igual en el mismo navegador.
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { apiPruebas, entrarComo, leerEstado, prepararProfesor } from "./e2e-ayuda-sesion.mjs";
const URL_B = process.argv[2] ?? "http://localhost:5187/";
const OUT = process.argv[3] ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const res = [];
const check = (n, ok, d = "") => { res.push(ok); console.log(`${ok ? "✔" : "✘"} ${n}${d ? ` — ${d}` : ""}`); };
const b = await chromium.launch({ executablePath: "/usr/bin/brave", headless: true });
const errores = [];
const nueva = async (op) => {
  const p = await (await b.newContext(op)).newPage();
  p.on("pageerror", (e) => errores.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && errores.push(m.text()));
  return p;
};
const page = await nueva({ viewport: { width: 1300, height: 900 } });
const crearCurso = async (materia, paralelo) => {
  await page.goto(URL_B + "#/cursos");
  await page.click("button:has-text('Nuevo curso')");
  if (materia) {
    await page.click(".hoja .sel-boton[aria-label='Materia del curso']");
    await page.click(`.sel-lista .sel-op:has-text('${materia}')`);
  }
  await page.fill(".hoja input[aria-label='Paralelo']", paralelo);
  await page.fill(".hoja input[aria-label='Periodo']", "2026");
  await page.click("button:has-text('Crear curso')");
  await page.waitForSelector(".cu-cab");
  return /#\/curso\/([\w-]+)/.exec(page.url())[1];
};
try {
  await page.goto(URL_B);
  await prepararProfesor(page);
  // Material del profesor: las dos materias con su propia página raíz.
  await page.waitForFunction(() => document.body.innerText.includes("Estadística · Espacio docente"), null, { timeout: 30000 }).catch(() => {});
  const barra = await page.locator(".sb-section, .sidebar").first().innerText();
  check("el profesor recibe el material de las dos materias", barra.includes("Estadística · Espacio docente") && barra.includes("Fundamentos de Programación"), barra.slice(0, 160).replace(/\n/g, " | "));
  const fp = await crearCurso(null, "FP 1");
  const est = await crearCurso("Estadística", "EST 1");
  const d = await leerEstado(page);
  check("el curso guarda su materia", d.datos.paralelos.find((p) => p.id === est)?.materiaId === "estadistica" && !d.datos.paralelos.find((p) => p.id === fp)?.materiaId);
  check("el nombre del curso sigue a la materia", (await page.locator(".cu-ruta").innerText()).startsWith("Estadística"));
  // Ejercicios del curso de Estadística
  await page.goto(`${URL_B}#/curso/${est}/ejercicios`);
  await page.waitForSelector(".pr-unidad h2");
  const temas = await page.locator(".pr-unidad h2").allInnerTexts();
  check("el curso de Estadística muestra sus temas", temas[0]?.includes("Datos, variables y tabulación") && !temas.some((x) => x.includes("Tipos de datos")), temas.slice(0, 2).join(" | "));
  await page.goto(`${URL_B}#/curso/${fp}/ejercicios`);
  await page.waitForSelector(".pr-unidad h2");
  const temasFp = await page.locator(".pr-unidad h2").allInnerTexts();
  check("y el de Fundamentos, los suyos", temasFp[0]?.includes("Tipos de datos"), temasFp[0]);
  // Ruta y recursos de la materia
  await page.goto(`${URL_B}#/curso/${est}/ruta`);
  await page.waitForSelector(".rt-nodo", { timeout: 20000 });
  const textoRuta = await page.locator(".pr-pagina").innerText();
  check("la ruta del curso de Estadística tiene sus 12 temas", textoRuta.includes("Regresión lineal múltiple") && !textoRuta.includes("Tipos de datos"));
  await page.goto(`${URL_B}#/curso/${est}/recursos`);
  await page.waitForSelector(".rc-recurso", { timeout: 20000 });
  const recursos = await page.locator(".rc-recurso a").evaluateAll((l) => l.map((a) => a.getAttribute("href")));
  check("recursos lista los PDF de Estadística", recursos.length === 14 && recursos.every((h) => h.includes("?m=estadistica")), String(recursos.length));
  const pdf = await page.evaluate(async (h) => (await fetch(h)).headers.get("content-type"), recursos[0]);
  check("y el PDF se descarga", pdf === "application/pdf", pdf);
  // Ejercicio numérico
  await page.goto(`${URL_B}#/practica/es1-08`);
  await page.waitForSelector(".pr-numericas input");
  check("un ejercicio de Estadística muestra su tabla de datos", (await page.locator(".pr-tabla td").count()) >= 10);
  const campos = page.locator(".pr-numericas input");
  check("tiene una casilla por literal", (await campos.count()) === 3);
  await campos.nth(0).fill("0,3");
  await campos.nth(1).fill("34");
  await campos.nth(2).fill("0.30");
  await page.click("button:has-text('Comprobar')");
  await page.waitForSelector(".pr-resultado");
  check("una respuesta parcialmente mal se marca por literal", (await page.locator(".pr-numerica.mal").count()) === 1 && (await page.locator(".pr-numerica.bien").count()) === 2, await page.locator(".pr-resultado").innerText());
  await campos.nth(1).fill("34");
  await campos.nth(1).fill("");
  await campos.nth(1).fill("34");
  await campos.nth(2).fill("32%");
  await page.click("button:has-text('Comprobar')");
  await page.waitForTimeout(400);
  check("acepta coma decimal y porcentaje", (await page.locator(".pr-resultado").innerText()).includes("¡Correcto!"), await page.locator(".pr-resultado").innerText());
  await page.screenshot({ path: `${OUT}/est-numerica.png` });
  // Opción
  await page.goto(`${URL_B}#/practica/es1-03`);
  await page.waitForSelector(".pr-opciones");
  await page.locator(".pr-opcion").nth(1).click();
  await page.click("button:has-text('Comprobar')");
  await page.waitForSelector(".pr-resultado");
  const mal = await page.locator(".pr-resultado").innerText();
  await page.locator(".pr-opcion").nth(0).click();
  await page.click("button:has-text('Comprobar')");
  await page.waitForTimeout(400);
  check("las preguntas de opción se corrigen en el servidor", mal.includes("Todavía no") && (await page.locator(".pr-resultado").innerText()).includes("¡Correcto!"));
  // Lo que ve un estudiante del curso de Estadística
  const d2 = await leerEstado(page);
  const curso = d2.datos.paralelos.find((p) => p.id === est);
  curso.estudiantes = [{ correo: "eva@example.com", nombre: "Eva", parciales: ["p1"] }];
  curso.temas = { 1: new Date(Date.now() - 86400000).toISOString() };
  await apiPruebas(page, "datos", d2.datos);
  const alumna = await nueva({ viewport: { width: 1300, height: 900 } });
  await alumna.goto(URL_B);
  await entrarComo(alumna, "eva@example.com");
  const material = await alumna.evaluate(async () => (await fetch("/materia/ejercicios.json?m=estadistica")).json());
  const caso = material.temas[0]?.ejercicios.find((e) => e.id === "es1-08")?.casos[0];
  check("al estudiante le llegan los ejercicios sin respuestas, con sus literales", !!caso && caso.valor === undefined && caso.tolerancia === undefined && !!caso.etiqueta, JSON.stringify(caso));
  const opcion = material.temas[0]?.ejercicios.find((e) => e.id === "es1-03");
  check("ni la opción correcta", opcion?.casos[0]?.correcta === undefined && opcion?.opciones?.length === 4, JSON.stringify(opcion?.casos));
  const deFp = await alumna.evaluate(async () => (await fetch("/materia/ejercicios.json")).json());
  check("y nada de Fundamentos, porque no está en ese curso", deFp.temas.length === 0, String(deFp.temas.length));
  const ajena = await alumna.evaluate(async () => (await fetch("/api/comprobar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: "u1-21", salidas: ["x"] }) })).status);
  check("no puede comprobar ejercicios de otra materia", ajena === 403, String(ajena));
  await alumna.goto(`${URL_B}#/curso/${est}/ejercicios`);
  await alumna.waitForSelector(".pr-unidad h2");
  check("el estudiante ve los ejercicios del tema publicado", (await alumna.locator(".pr-item").count()) > 5);
  await alumna.goto(`${URL_B}#/practica/es1-12`);
  await alumna.waitForSelector(".pr-numericas input");
  const c2 = alumna.locator(".pr-numericas input");
  for (const [i, v] of ["5", "5", "0.6", "55"].entries()) await c2.nth(i).fill(v);
  await alumna.click("button:has-text('Comprobar')");
  await alumna.waitForSelector(".pr-resultado");
  check("el estudiante resuelve un ejercicio numérico", (await alumna.locator(".pr-resultado").innerText()).includes("¡Correcto!"), await alumna.locator(".pr-resultado").innerText());
} catch (e) {
  check("sin excepción", false, e.message.split("\n").slice(0, 4).join(" / "));
  await page.screenshot({ path: `${OUT}/est-fallo.png` }).catch(() => {});
}
check("sin errores en la consola", errores.length === 0, errores.slice(0, 3).join(" | "));
console.log(`${res.filter(Boolean).length}/${res.length}`);
await b.close();
process.exit(res.every(Boolean) ? 0 : 1);
