// Prueba de punta a punta de la sección Práctica y de las celdas de Python, en un navegador real.
// Requiere el servidor de la materia. Uso: node scripts/e2e-practica.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { entrarComo, prepararProfesor } from "./e2e-ayuda-sesion.mjs";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const URL = process.argv[2] ?? "http://localhost:5180/";
const OUT = process.argv[3] ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && errors.push(m.text()));

const abrir = async (id) => {
  await page.evaluate((x) => { location.hash = `#/practica/${x}`; }, id);
  await page.waitForSelector(".pr-editor");
};
const comprobar = async () => {
  await page.click("button:has-text('Comprobar')");
  await page.waitForSelector(".pr-resultado", { timeout: 90000 });
  return page.locator(".pr-resultado > strong").innerText();
};

try {
  await page.goto(URL);
  await prepararProfesor(page);
  await page.waitForTimeout(1500);
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.click("button:has-text('Todos los ejercicios')");
  await page.waitForSelector(".pr-unidad");
  const items = await page.locator(".pr-unidad .pr-item:not(a)").count();
  check("el profesor abre todos los ejercicios", items === 89, `${items} ejercicios`);
  check("hay 15 PDF para descargar", (await page.locator("a.pr-item").count()) === 15);
  await page.screenshot({ path: `${OUT}/practica-lista.png` });

  // Respuesta incorrecta y correcta.
  await abrir("u1-02");
  await page.fill(".pr-editor", 'print("hola")');
  check("una respuesta incorrecta no se aprueba", (await comprobar()) === "Todavía no");
  await page.screenshot({ path: `${OUT}/practica-incorrecto.png` });

  // Regla del curso: la salida correcta no basta.
  await abrir(process.env.CURSO ? "u2-04" : "u3-04");
  await page.fill(".pr-editor", `suma = 0
while True:
    entrada = input("Número: ")
    if entrada == "FIN":
        break
    suma = suma + float(entrada)
print(f"Suma: {suma}")`);
  const conBreak = await comprobar();
  const avisoBreak = await page.locator(".pr-resultado .pr-aviso").allInnerTexts();
  check("usar break se rechaza aunque la salida coincida", conBreak === "Todavía no" && avisoBreak.some((a) => a.includes("break")), avisoBreak.join(" "));

  // Variable externa.
  await abrir(process.env.CURSO ? "u3-08" : "u2-08");
  check("corregir empieza con el código dado", (await page.inputValue(".pr-editor")).startsWith("tasa = 0.15"));
  check("el código con variable externa se rechaza", (await comprobar()) === "Todavía no");

  // Bucle infinito.
  await abrir("u1-01");
  await page.fill(".pr-editor", "while True:\n    x = 1");
  const t0 = Date.now();
  await page.click("button:has-text('▶ Ejecutar')");
  await page.waitForSelector(".py-error", { timeout: 40000 });
  const txt = await page.locator(".py-error").innerText();
  check("un bucle infinito se detiene sin congelar la página", txt.includes("bucle infinito") && Date.now() - t0 < 30000, `${Math.round((Date.now() - t0) / 1000)} s`);

  // Todas las soluciones aprueban, como las escribiría un estudiante.
  const fallos = [];
  let probados = 0;
  for (const n of [1, 2, 3, 4, 5]) {
    const { HOJA } = await import(join(process.env.CURSO ?? join(homedir(), "Proyectos/fundamentos-programacion"), "pdf/hojas", `unidad-${n}.mjs`));
    for (const [i, e] of HOJA.ejercicios.entries()) {
      if (e.pregunta) continue;
      const id = `u${n}-${String(i + 1).padStart(2, "0")}`;
      await abrir(id);
      const texto = e.traza
        ? await page.evaluate(async (x) => {
            const d = await (await fetch("materia/ejercicios.json")).json();
            return d.unidades.flatMap((u) => u.ejercicios).find((y) => y.id === x).casos[0].esperada;
          }, id)
        : e.solucion;
      await page.fill(".pr-editor", texto);
      const r = await comprobar();
      probados++;
      if (r !== "¡Correcto!") fallos.push(`${id} ${e.titulo}: ${(await page.locator(".pr-resultado").innerText()).slice(0, 180)}`);
    }
  }
  check("todas las soluciones se aprueban en el navegador", fallos.length === 0, `${probados} ejercicios${fallos.length ? ": " + fallos.join(" | ") : ""}`);
  await page.screenshot({ path: `${OUT}/practica-pandas.png` });

  // El progreso sobrevive a una recarga.
  await page.reload();
  await page.waitForSelector(".sb-item");
  await page.waitForTimeout(1500);
  await page.evaluate(() => { location.hash = "#/practica"; });
  await page.waitForSelector(".pr-unidad");
  check("el progreso se conserva al recargar", (await page.locator(".pr-marca.resuelto").count()) === probados, `${await page.locator(".pr-marca.resuelto").count()} resueltos`);
  await page.screenshot({ path: `${OUT}/practica-progreso.png` });
  await abrir("u1-02");
  check("el código escrito se conserva", (await page.inputValue(".pr-editor")).includes("con_descuento"));
  await page.screenshot({ path: `${OUT}/practica-ejercicio.png` });

  // Celdas en las páginas de la materia.
  await page.click(".sb-item:has-text('Fundamentos de Programación')");
  await page.waitForSelector(".b-pagelink");
  await page.locator(".b-pagelink", { hasText: "Unidad 1" }).first().click();
  await page.waitForSelector(".py-cell");
  const celda = page.locator(".b-code:has(.py-cell)").first();
  await celda.locator("button:has-text('▶ Ejecutar')").click();
  await celda.locator(".py-salida").waitFor({ timeout: 60000 });
  const salida = await celda.locator(".py-salida").innerText();
  check("una celda de la guía se ejecuta", salida.includes("Ana <class 'str'>"), salida.split("\n")[0]);
  await celda.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/celda.png` });
  const conInput = page.locator(".b-code:has(.py-entradas)").first();
  await conInput.locator("textarea").fill("20");
  await conInput.locator("button:has-text('▶ Ejecutar')").click();
  await conInput.locator(".py-salida").waitFor({ timeout: 30000 });
  check("una celda con input() lee las entradas", (await conInput.locator(".py-salida").innerText()).includes("21"));

  // Lo que no debe ser público.
  const estado = (ruta) => page.evaluate(async (r) => { const x = await fetch(r); return `${x.status} ${x.headers.get("content-type")}`; }, ruta);
  const json = await page.evaluate(async () => (await fetch("materia/ejercicios.json")).text());
  check("el archivo público no contiene soluciones", !/"solucion"|"revisar"/.test(json) && !json.includes("con_descuento = total"));
  const fuera = await estado("materia/pdfs/../../generar.mjs");
  const profe = await estado("materia/../pdfs/Solo%20profesor/x.pdf");
  check("no se puede salir de la carpeta pública", !fuera.includes("javascript") && !fuera.startsWith("200 application/pdf") && !profe.includes("pdf"), `${fuera} · ${profe}`);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/practica-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
