// Prueba de punta a punta del bloque «Gráfico estadístico».
// Uso: node scripts/e2e-stats.mjs [url] [carpeta-capturas]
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
const page = await (await browser.newContext({ viewport: { width: 1300, height: 1000 }, permissions: ["clipboard-read", "clipboard-write"] })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const stat = () => page.evaluate(() => [...window.__bloques.store.records.block.values()].filter((b) => b.type === "stat_chart" && b.alive).map((b) => b.properties.stat)[0]);
const svgCount = (sel) => page.evaluate((sel) => document.querySelectorAll(`.stat-block .chart-svg svg ${sel}`).length, sel);
const pickKind = async (label) => {
  await page.click(".stat-block .ds-kind");
  await page.locator(".popover .menu-item", { has: page.locator(".menu-label", { hasText: new RegExp(`^${label}$`) }) }).first().click();
  await page.waitForTimeout(120);
};
const pasteInto = (sel, text) =>
  page.evaluate(
    ([sel, text]) => {
      const el = document.querySelector(sel);
      el.focus();
      const dt = new DataTransfer();
      dt.setData("text/plain", text);
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    },
    [sel, text],
  );

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Estadística", { delay: 8 });
  await page.keyboard.press("Enter");

  // Insertar un histograma desde el menú /.
  await page.keyboard.type("/histograma", { delay: 15 });
  await page.waitForSelector(".inline-menu .menu-item.active");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".stat-block .chart-svg svg");
  check("el menú / inserta un histograma con su tabla de datos abierta", (await stat()).kind === "histogram" && (await page.locator(".stat-grid").count()) === 1);
  const bars = await svgCount("path");
  check("dibuja las barras, la curva normal y la media", bars >= 5 && (await svgCount("polyline")) === 1 && (await page.locator(".stat-block svg text", { hasText: /x̄ = / }).count()) === 1, `${bars} barras`);

  // Resumen y tabla de frecuencias
  const n = await page.locator(".stat-panel[open] .stat-table tbody tr:first-child td").first().innerText();
  check("resumen estadístico (n = 30)", n === "30", n);
  await page.click(".stat-panel:has-text('Tabla de frecuencias') > summary");
  await page.waitForTimeout(150);
  const freq = await page.locator(".stat-table.freq tbody tr").allInnerTexts();
  const lastHi = freq.at(-1)?.split("\t").at(-1)?.trim();
  check("tabla de frecuencias con Fᵢ y Hᵢ que llegan al 100 %", freq.length >= 4 && lastHi === "100 %", `${freq.length} clases · última Hᵢ ${lastHi}`);

  // Tooltip
  await page.locator(".stat-chart").scrollIntoViewIfNeeded();
  const cb = await page.locator(".stat-chart").boundingBox();
  await page.mouse.move(cb.x + cb.width * 0.5, cb.y + cb.height * 0.6);
  await page.waitForTimeout(150);
  const tip = await page.locator(".chart-tooltip").innerText().catch(() => "");
  check("tooltip al pasar sobre una clase", /Frecuencia/.test(tip), tip.replace(/\s+/g, " "));

  // Pegar datos de Excel con un atípico: el diagrama de caja lo marca.
  await pickKind("Diagrama de caja");
  await page.click(".stat-data-bar button:has-text('Vaciar')");
  await pasteInto(".stat-grid thead input", "Notas\n5\n6\n7\n8\n6,5\n7,5\n30");
  await page.waitForTimeout(200);
  let st = await stat();
  check("pegar desde Excel reemplaza la tabla (con cabecera)", st.table.cols[0] === "Notas" && st.table.rows.length === 7, `${st.table.cols.join("|")} · ${st.table.rows.length} filas`);
  const extreme = await page.evaluate(() => [...document.querySelectorAll(".stat-block svg circle")].filter((c) => c.getAttribute("r") === "4.5").length);
  const notes = await page.locator(".stat-notes").innerText();
  check("el atípico extremo (30) se dibuja y se explica", extreme === 1 && /1 extremo/.test(notes), notes.replace(/\s+/g, " "));
  const atip = await page.locator(".stat-table tbody tr:has(th:text-is('Atípicos')) td").innerText();
  check("el resumen lista los atípicos", atip === "30", atip);

  // Editar una celda: el gráfico se actualiza.
  await page.fill('.stat-grid [data-cell="6:0"]', "9");
  await page.waitForTimeout(150);
  const none = await page.locator(".stat-table tbody tr:has(th:text-is('Atípicos')) td").innerText();
  check("al editar una celda se recalcula", none === "Ninguno", none);

  // Todos los tipos se dibujan con su ejemplo.
  const kinds = ["Histograma", "Diagrama de caja", "Violín", "Puntos", "Tallo y hojas", "Q-Q normal", "Polígono y ojiva", "Barras", "Pareto", "Sectores", "Dispersión", "Líneas"];
  const bad = [];
  for (const k of kinds) {
    await pickKind(k);
    await page.click(".stat-data-bar button:has-text('Ejemplo')");
    await page.waitForTimeout(100);
    const ok = (await page.locator(".stat-empty").count()) === 0 && (await svgCount("*")) > 10;
    if (!ok) bad.push(k);
    if (ok) await page.locator(".stat-block .chart-box").screenshot({ path: `${OUT}/stat-${k.replace(/\s+/g, "-")}.png` });
  }
  check("los 12 tipos se dibujan con su ejemplo", bad.length === 0, bad.join(", ") || "12/12");

  // Dispersión: recta de regresión y su interpretación.
  await pickKind("Dispersión");
  await page.click(".stat-data-bar button:has-text('Ejemplo')");
  await page.waitForTimeout(100);
  const eq = await page.evaluate(() => [...document.querySelectorAll(".stat-block svg text")].map((t) => t.textContent).find((t) => /R² = /.test(t)) ?? "");
  const interp = await page.locator(".stat-notes").innerText();
  check("dispersión con ecuación, r, R² e interpretación", /y = .*x/.test(eq) && /correlación fuerte positiva/.test(interp), eq);

  // Barras apiladas y ordenadas
  await pickKind("Barras");
  await page.click(".stat-data-bar button:has-text('Ejemplo')");
  await page.click(".stat-bar .ds-switch:has-text('Apiladas') .switch");
  await page.waitForTimeout(100);
  st = await stat();
  check("barras apiladas", st.opts.stacked === true && (await svgCount("path")) === 10);

  // Contar categorías: una sola columna de texto.
  await page.click(".stat-data-bar button:has-text('Vaciar')");
  await pasteInto(".stat-grid thead input", "Color\nrojo\nazul\nrojo\nverde\nrojo\nazul");
  await page.waitForTimeout(150);
  const freqNote = await page.locator(".stat-panel:has-text('Resumen') summary").count();
  const tickLabels = await page.evaluate(() => [...document.querySelectorAll(".stat-block svg text")].map((t) => t.textContent));
  check("una columna de texto se cuenta como frecuencias", tickLabels.includes("rojo") && tickLabels.includes("Frecuencia") && freqNote === 1, tickLabels.slice(0, 12).join(" "));

  // Título, tema oscuro, persistencia
  await page.fill(".stat-title", "Colores favoritos");
  await page.emulateMedia({ colorScheme: "dark" });
  await page.waitForTimeout(150);
  const darkFill = await page.evaluate(() => document.querySelector(".stat-block svg path")?.getAttribute("fill"));
  check("tema oscuro con su propia paleta", darkFill === "#3987e5", darkFill);
  await page.locator(".stat-block").screenshot({ path: `${OUT}/stat-oscuro.png` });
  await page.emulateMedia({ colorScheme: "light" });
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForSelector(".stat-block .chart-svg svg");
  st = await stat();
  check("persistencia tras recargar", st.kind === "bar" && st.title === "Colores favoritos" && st.table.rows.length === 6);

  // Markdown y PDF
  const md = await page.evaluate(async () => {
    const { actions: A } = window.__bloques;
    const m = await import("/src/core/markdown.ts");
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Estadística");
    return m.pageToMarkdown(p.id);
  });
  check("Markdown con los datos como tabla", /\| Color \|\n\| --- \|\n\| rojo \|/.test(md), JSON.stringify(md.slice(0, 80)));
  await pickKind("Diagrama de caja");
  if (!(await page.locator(".stat-data").count())) await page.click(".stat-bar .ds-act:has-text('Datos')");
  await page.click(".stat-data-bar button:has-text('Ejemplo')");
  await page.waitForTimeout(150);
  const pdf = await page.evaluate(async () => {
    const { pdf, actions } = window.__bloques;
    const p = actions.getSpace().pages.map((id) => actions.getBlock(id)).find((x) => actions.pageTitle(x) === "Estadística");
    return Array.from((await pdf.compilePage(p.id, pdf.DEFAULT_PDF_OPTIONS)).pdf);
  });
  writeFileSync(`${OUT}/estadistica.pdf`, Buffer.from(pdf));
  check("se exporta a PDF con el gráfico y el resumen", pdf.length > 5000, `${pdf.length} bytes`);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/stat-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
