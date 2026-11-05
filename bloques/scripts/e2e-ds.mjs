// Prueba de punta a punta del bloque «Estructura de datos».
// Uso: node scripts/e2e-ds.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";

const URL = process.argv[2] ?? "http://localhost:5173/";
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
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const pickKind = (k) => page.locator(".popover .menu-item", { has: page.locator(".menu-label", { hasText: new RegExp(`^${k}$`) }) }).first().click();
const svgTexts = (nth = 0) => page.evaluate((nth) => [...(document.querySelectorAll(".ds-view svg")[nth]?.querySelectorAll("text") ?? [])].map((t) => t.textContent), nth);
const ds = () =>
  page.evaluate(() => {
    const { store } = window.__bloques;
    return [...store.records.block.values()].filter((b) => b.type === "data_structure" && b.alive).map((b) => b.properties.ds);
  });
async function setSource(text) {
  if (!(await page.locator(".ds-src").count())) await page.click(".ds-bar .ds-act:has-text('Texto')");
  await page.click(".ds-src");
  await page.keyboard.press("Control+a");
  await page.keyboard.type(text, { delay: 4 });
  await page.waitForTimeout(150);
}

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Estructuras", { delay: 10 });
  await page.keyboard.press("Enter");

  // Insertar desde el menú /: el editor se abre con el ejemplo.
  await page.keyboard.type("/abb", { delay: 15 });
  await page.waitForSelector(".inline-menu .menu-item.active");
  const label = await page.locator(".inline-menu .menu-item.active").innerText();
  await page.keyboard.press("Enter");
  await page.waitForSelector(".ds-view svg");
  check("el menú / inserta un árbol de búsqueda", /búsqueda/i.test(label), label.replace(/\s+/g, " "));
  check("se abre en modo visual con el foco en «Insertar»", await page.evaluate(() => document.activeElement?.classList.contains("ds-add-input")));
  let t = await svgTexts();
  check("dibuja el ejemplo con sus recorridos", t.includes("50") && t.includes("35") && t.includes("Inorden"), t.slice(0, 6).join(" "));

  // Edición visual: insertar desde la barra, borrar y resaltar haciendo clic.
  await page.keyboard.type("45 90", { delay: 10 });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  t = await svgTexts();
  check("insertar valores desde la barra", t.includes("45") && t.includes("90"), (await ds())[0].src.split("\n").pop());
  await page.click('.ds-canvas [data-ref="s:0"]');
  await page.waitForSelector(".ds-float");
  const acts = await page.locator(".ds-float .ds-btn").allInnerTexts();
  await page.click(".ds-float .ds-btn.danger");
  await page.waitForTimeout(150);
  t = await svgTexts();
  check("clic en un nodo y «Eliminar» (borrado de ABB)", !t.includes("50") && t[0] === "60", `${acts.join(" | ")} → raíz ${t[0]}`);
  await page.click('.ds-canvas [data-ref^="s:"] >> nth=0');
  await page.click(".ds-float .ds-swatch.m-ok");
  await page.waitForTimeout(100);
  const green = await page.evaluate(() => document.querySelector('.ds-canvas [data-ref^="s:"] circle[stroke="#448361"]') !== null);
  check("resaltar en verde desde la barra flotante", green);
  await page.keyboard.press("Escape");
  check("Esc deselecciona", (await page.locator(".ds-float").count()) === 0);

  // Escribir valores propios (en el panel «Texto»)
  await setSource("5 3 8 1 4 *9");
  t = await svgTexts();
  const ino = t[t.indexOf("Inorden") + 1];
  check("al escribir se redibuja en vivo (inorden ordenado)", ino === "1 · 3 · 4 · 5 · 8 · 9", ino);
  check("estadísticas del árbol", t.some((x) => x === "6 nodos · altura 3"), t.at(-1));
  const hl = await page.evaluate(() => [...document.querySelectorAll(".ds-view svg circle")].some((c) => c.getAttribute("stroke") === "#2383e2"));
  check("el prefijo * resalta un nodo", hl);

  // Cambiar a montículo: se conservan los valores.
  await page.click(".ds-kind");
  await pickKind("Montículo");
  await page.waitForTimeout(150);
  t = await svgTexts();
  check("al cambiar a montículo se conservan los valores", (await ds())[0].kind === "heap" && t[0] === "1" && t.includes("Como arreglo (hijos de i: 2i+1 y 2i+2)"), t.slice(0, 4).join(" "));
  await page.click(".ds-bar .seg:has-text('Máximo')");
  await page.waitForTimeout(100);
  t = await svgTexts();
  check("montículo máximo", t[0] === "9", t[0]);

  // Error: se avisa y se mantiene el último dibujo correcto.
  await page.click(".ds-kind");
  await pickKind("Grafo");
  await setSource("A -> B : 2\nB ->");
  const err = await page.locator(".ds-msg.error").innerText();
  check("un texto con errores muestra la línea y conserva el dibujo", /Línea 2/.test(err) && (await page.locator(".ds-view svg").count()) === 1, err);
  await page.keyboard.type(" C", { delay: 10 });
  await page.waitForTimeout(120);
  t = await svgTexts();
  check("grafo con peso y dirección", t.includes("A") && t.includes("C") && t.includes("2") && t.some((x) => /dirigido/.test(x)), t.join(" "));

  // Grafo visual: añadir un vértice y conectarlo con el modo «Conectar con…».
  await page.fill(".ds-add-input", "D");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await page.click('.ds-canvas [data-ref="g:C"]');
  await page.click(".ds-float .ds-btn:has-text('Conectar con…')");
  const hint = await page.locator(".ds-hint").innerText();
  await page.click('.ds-canvas [data-ref="g:D"]');
  await page.waitForTimeout(120);
  check("conectar dos vértices haciendo clic", /destino/.test(hint) && /C -> D/.test((await ds())[0].src), (await ds())[0].src.replace(/\n/g, " · "));
  // Doble clic en un vértice: renombrarlo.
  await page.dblclick('.ds-canvas [data-ref="g:D"]');
  await page.waitForSelector(".ds-ask input");
  await page.fill(".ds-ask input", "Fin");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(120);
  check("doble clic para renombrar", /C -> Fin/.test((await ds())[0].src) && !/\bD\b/.test((await ds())[0].src), (await ds())[0].src.replace(/\n/g, " · "));
  // Esc cierra el panel de texto.
  await page.click(".ds-src");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(80);
  check("Esc cierra el panel de texto", (await page.locator(".ds-src").count()) === 0);

  // Pila: apilar y desapilar con botones.
  await page.click(".ds-kind");
  await pickKind("Pila");
  await page.waitForTimeout(80);
  const before = (await ds())[0].src;
  await page.fill(".ds-add-input", "99");
  await page.click(".ds-addbar button:has-text('Apilar')");
  await page.waitForTimeout(80);
  const pushed = (await ds())[0].src;
  await page.click(".ds-addbar button:has-text('Desapilar')");
  await page.click(".ds-addbar button:has-text('Desapilar')");
  await page.waitForTimeout(80);
  t = await svgTexts();
  check("apilar y desapilar", /99$/.test(pushed) && t.some((x) => /cima: /.test(x)) && !(await ds())[0].src.includes("99"), `${before.split("\n").pop()} → ${pushed.split("\n").pop()} → ${(await ds())[0].src.split("\n").pop()}`);

  // Todos los tipos se dibujan sin errores (desde el menú de tipo, con su ejemplo).
  const kinds = ["Arreglo", "Matriz", "Lista enlazada", "Pila", "Cola", "Árbol binario", "Árbol binario de búsqueda", "Montículo", "Árbol", "Trie", "Grafo", "Tabla hash"];
  const bad = [];
  for (const k of kinds) {
    await page.click(".ds-kind");
    await pickKind(k);
    if (!(await page.locator(".ds-src").count())) await page.click(".ds-bar .ds-act:has-text('Texto')");
    await page.click(".ds-link"); // Restaurar el ejemplo
    await page.waitForTimeout(80);
    const okK = (await page.locator(".ds-msg.error").count()) === 0 && (await page.evaluate(() => document.querySelectorAll(".ds-view svg *").length)) > 8;
    if (!okK) bad.push(k);
    await page.screenshot({ path: `${OUT}/ds-${k.replace(/\s+/g, "-")}.png`, clip: await page.locator(".ds-block").boundingBox() });
  }
  check("los 12 tipos se dibujan con su ejemplo", bad.length === 0, bad.join(", ") || "12/12");

  // Lista doble y circular
  await page.click(".ds-kind");
  await pickKind("Lista enlazada");
  await page.click(".ds-link");
  await page.click(".ds-bar .seg:has-text('Circular')");
  await page.waitForTimeout(80);
  t = await svgTexts();
  check("lista circular sin «null»", !t.includes("null") && t.some((x) => /circular/.test(x)));
  await page.click(".ds-bar .seg:has-text('Doble')");
  await page.waitForTimeout(80);
  t = await svgTexts();
  check("lista doble con cabeza, cola y dos «null»", t.includes("cabeza") && t.includes("cola") && t.filter((x) => x === "null").length === 2);

  // Deshacer
  await page.click(".ds-src");
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(100);
  check("Ctrl+Z deshace el último cambio", (await ds())[0].opts.variant === "circular", (await ds())[0].opts.variant);

  // Tema oscuro (sistema)
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForTimeout(150);
  const fill = await page.evaluate(() => document.querySelector(".ds-view svg rect:not([fill^='rgba'])")?.getAttribute("fill"));
  check("en tema oscuro usa su propia paleta", fill === "#2b2b2b", fill);
  await page.screenshot({ path: `${OUT}/ds-oscuro.png`, clip: await page.locator(".ds-block").boundingBox() });
  await page.emulateMedia({ colorScheme: "light" });

  // Persistencia, Markdown y PDF
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForSelector(".ds-view svg");
  check("persistencia tras recargar", (await ds())[0].kind === "linked");
  const md = await page.evaluate(async () => {
    const { actions: A } = window.__bloques;
    const m = await import("/src/core/markdown.ts");
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Estructuras");
    return m.pageToMarkdown(p.id);
  });
  check("Markdown con el texto de la estructura", md.includes("```estructura-linked\n"), JSON.stringify(md.slice(0, 60)));
  const pdf = await page.evaluate(async () => {
    const { pdf, actions } = window.__bloques;
    const p = actions.getSpace().pages.map((id) => actions.getBlock(id)).find((x) => actions.pageTitle(x) === "Estructuras");
    const r = await pdf.compilePage(p.id, pdf.DEFAULT_PDF_OPTIONS);
    return Array.from(r.pdf);
  });
  writeFileSync(`${OUT}/estructuras.pdf`, Buffer.from(pdf));
  check("se exporta a PDF", pdf.length > 3000, `${pdf.length} bytes`);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/ds-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
