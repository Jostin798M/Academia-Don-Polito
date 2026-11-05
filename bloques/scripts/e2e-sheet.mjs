// Prueba de punta a punta del bloque de hoja de cálculo en un navegador real.
// Uso: node scripts/e2e-sheet.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const URL = process.argv[2] ?? "http://localhost:5173/";
const OUT = process.argv[3] ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const cell = (k) => page.locator(`.sheet [data-cell="${k}"]`).first();
// El formato de moneda usa espacios irrompibles: se normalizan para comparar.
const text = async (k) => (await cell(k).innerText()).replace(/\s+/g, " ").trim();
const type = (t) => page.keyboard.type(t, { delay: 12 });
/** Escribe una fila pulsando Tab entre celdas e Intro al final (keyboard.type no pulsa Tab). */
async function typeRow(values) {
  for (let i = 0; i < values.length; i++) {
    await type(values[i]);
    await page.keyboard.press(i === values.length - 1 ? "Enter" : "Tab");
  }
}

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  // --- Hoja de ejemplo: recálculo en cadena ---
  await page.click(".sb-item:has-text('Presupuesto')");
  await page.waitForSelector(".sheet .chart-card svg");
  check("fórmulas del ejemplo calculadas", (await text("D8")) === "4.220,00 €" && (await text("D10")) === "Mayo", `${await text("D8")} / ${await text("D10")}`);
  check("separador de miles como en Excel en español", (await text("B2")) === "2.850,00 €", await text("B2"));
  await cell("B2").click();
  check("barra de fórmulas muestra la celda activa", (await page.locator(".sheet .name-box").first().innerText()) === "B2");
  await type("100");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  check("escribir sobre una celda y recalcular dependientes", (await text("D2")) === "-2.040,00 €" && (await text("B8")) === "15.300,00 €", `${await text("D2")} · ${await text("B8")}`);
  await cell("B3").click();
  check("Intro baja a la fila siguiente", (await page.locator(".sheet .name-box").first().innerText()) === "B3");
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(100);
  check("Ctrl+Z deshace la edición de celda", (await text("B2")) === "2.850,00 €", await text("B2"));
  // Formato condicional del ejemplo
  check("barras de datos del ejemplo", (await page.$$(".sheet .cf-bar")).length === 6);
  check("iconos del ejemplo (forma, no solo color)", (await cell("E4").locator(".cf-icon").innerText()) === "▲" && (await cell("E5").locator(".cf-icon").innerText()) === "▼");
  check("resaltado de gastos > 2.400", await cell("C5").evaluate((e) => e.classList.contains("bg-red")) && !(await cell("C2").evaluate((e) => e.classList.contains("bg-red"))));
  // Nueva regla desde la interfaz: ingresos por encima del promedio en verde
  await cell("B2").click();
  await page.keyboard.down("Shift");
  await cell("B7").click();
  await page.keyboard.up("Shift");
  await page.click(".sheet .tb-btn[title='Formato condicional']");
  await page.waitForSelector(".cf-manager");
  await page.click(".cf-manager button:has-text('Nueva regla')");
  await page.click(".cf-types .chip:has-text('Respecto al promedio')");
  await page.click(".cf-preset[title^='Relleno verde']");
  await page.click(".cf-manager button:has-text('Guardar regla')");
  await page.waitForSelector(".cf-rule");
  const rules = await page.$$eval(".cf-rule .cf-rule-text span:first-child", (e) => e.map((x) => x.textContent));
  check("crear regla desde el gestor", rules[0] === "Por encima del promedio", rules.join(" | "));
  await page.keyboard.press("Escape");
  const green = await page.$$eval(".sheet td.bg-green", (e) => e.map((x) => x.dataset.cell).sort());
  check("regla aplicada: ingresos por encima del promedio", JSON.stringify(green) === JSON.stringify(["B4", "B6"]), green.join(","));
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(100);
  check("deshacer elimina la regla", (await page.$$(".sheet td.bg-green")).length === 0);
  await page.screenshot({ path: `${OUT}/sheet-ejemplo.png` });

  // --- Hoja nueva desde el menú / ---
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await type("Prueba de hoja");
  await page.keyboard.press("Enter");
  await type("/hoja de");
  await page.waitForSelector(".inline-menu .menu-item.active");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".sheet");
  check("menú / inserta una hoja de cálculo", (await page.$$(".sheet")).length === 1);
  await cell("A1").click();
  await typeRow(["Producto", "Precio", "Unidades"]);
  await typeRow(["Café", "2,5", "40"]);
  await typeRow(["Té", "1,8", "25"]);
  await typeRow(["Zumo", "3,2", "18"]);
  check("Tab y Intro navegan como en Excel", (await text("C4")) === "18" && (await text("B2")) === "2,5", `${await text("B2")} ${await text("C4")}`);
  // Fórmula con autocompletado y modo señalar
  await cell("D2").click();
  await type("=SUMAP");
  await page.waitForSelector(".ac-list .ac-item");
  const ac = await page.locator(".ac-list .ac-item .ac-name").first().innerText();
  check("autocompletado de funciones en español", ac === "SUMAPRODUCTO", ac);
  await page.keyboard.press("Tab");
  await page.waitForTimeout(50);
  const hint = await page.locator(".fn-hint").innerText().catch(() => "");
  check("ayuda con la sintaxis de la función", hint.includes("SUMAPRODUCTO(matriz1"), hint.slice(0, 60));
  // Modo señalar: arrastrar B2:B4 inserta el rango
  await cell("B2").hover();
  await page.mouse.down();
  await cell("B4").hover();
  await page.mouse.up();
  await type(";");
  await cell("C2").hover();
  await page.mouse.down();
  await cell("C4").hover();
  await page.mouse.up();
  await page.waitForTimeout(50);
  const formula = await page.locator(".sheet .cell-editor").inputValue();
  check("modo señalar inserta rangos con el ratón", formula === "=SUMAPRODUCTO(B2:B4;C2:C4", formula);
  const refsColored = await page.$$eval(".sheet td[style*='box-shadow']", (e) => e.length);
  check("referencias coloreadas mientras se edita", refsColored >= 6, `${refsColored} celdas`);
  await page.keyboard.press("Enter"); // cierra el paréntesis automáticamente
  await page.waitForTimeout(80);
  check("fórmula con paréntesis autocerrado", (await text("D2")) === "202,6", await text("D2"));
  if (process.env.DEBUG_SHEET) console.log(await page.evaluate(() => { const { store } = window.__bloques; const b = [...store.records.block.values()].filter((x) => x.type === "sheet" && x.alive).pop(); return JSON.stringify(Object.fromEntries(Object.entries(b.properties.sheet.cells).map(([k, v]) => [k, v.v]))); }));
  // Convención inglesa
  await cell("D3").click();
  await type('=IF(D2>200,"alto","bajo")\n');
  check("nombres y separadores en inglés", (await text("D3")) === "alto", await text("D3"));
  // Errores en español
  await cell("D4").click();
  await type("=1/0\n");
  check("errores con nombres en español", (await text("D4")) === "#¡DIV/0!", await text("D4"));
  // Columnas nuevas: botón "+" y Tab al final de la fila.
  await page.click(".sheet .sheet-add-col");
  await cell("E1").click();
  await page.keyboard.press("Tab");
  check("Tab en la última columna añade otra", (await page.$$(".sheet .col-head")).length === 6, `${(await page.$$(".sheet .col-head")).length} columnas`);
  // Controlador de relleno: serie 1, 2 → 3, 4, 5
  await cell("E1").click();
  await type("1\n2\n");
  await cell("E1").click();
  await page.keyboard.down("Shift");
  await cell("E2").click();
  await page.keyboard.up("Shift");
  const handle = page.locator(".sheet .fill-handle").first();
  const hb = await handle.boundingBox();
  await page.mouse.move(hb.x + 3, hb.y + 3);
  await page.mouse.down();
  await cell("E3").hover();
  await cell("E5").hover();
  await page.mouse.up();
  await page.waitForTimeout(100);
  check("relleno continúa la serie", (await text("E3")) === "3" && (await text("E5")) === "5", `${await text("E3")} ${await text("E4")} ${await text("E5")}`);
  // Relleno de fórmulas con referencias relativas
  await cell("F2").click();
  await type("=B2*C2\n");
  await cell("F2").click();
  const hb2 = await page.locator(".sheet .fill-handle").first().boundingBox();
  await page.mouse.move(hb2.x + 3, hb2.y + 3);
  await page.mouse.down();
  await cell("F4").hover();
  await page.mouse.up();
  await page.waitForTimeout(100);
  check("relleno de fórmula ajusta referencias", (await text("F4")) === "57,6" && (await text("F3")) === "45", `${await text("F3")} ${await text("F4")}`);
  // Barra de estado
  await cell("C2").click();
  await page.keyboard.down("Shift");
  await cell("C4").click();
  await page.keyboard.up("Shift");
  const status = await page.locator(".sheet-status").first().innerText();
  check("barra de estado con suma y promedio", status.includes("Suma: 83") && status.includes("Promedio: 27,6667"), status.replace(/\n/g, " · "));
  // Pegar desde Excel / Google Sheets (texto con tabulaciones)
  await cell("A6").click();
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData("text/plain", "Leche\t1,1\t30\nAgua\t0,6\t55");
    document.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true }));
  });
  await page.waitForTimeout(100);
  check("pegar texto con tabulaciones (desde Excel) y ampliar la hoja", (await text("A7")) === "Agua" && (await text("C7")) === "55", `${await text("A7")} ${await text("C7")}`);
  // Formato
  await cell("B2").click();
  await page.keyboard.down("Shift");
  await cell("B4").click();
  await page.keyboard.up("Shift");
  await page.locator(".sheet .sheet-nf select").first().selectOption("currency");
  check("formato de moneda", (await text("B3")) === "1,80 €", await text("B3"));
  await page.keyboard.press("Control+b");
  check("Ctrl+B pone negrita", await cell("B3").evaluate((e) => e.classList.contains("bold")));
  // Insertar fila: las fórmulas se reescriben
  await page.locator(".sheet .row-head").nth(2).click({ button: "right" });
  await page.click(".menu-item:has-text('Insertar fila encima')");
  await page.waitForTimeout(100);
  const moved = await page.evaluate(() => {
    const { store, actions } = window.__bloques;
    const b = [...store.records.block.values()].find((x) => x.type === "sheet" && x.alive && actions.pageTitle(actions.pageOf(x.id)) === "Prueba de hoja");
    return b.properties.sheet.cells.D2?.v; // la fórmula está encima de la fila insertada: no se mueve, su rango crece
  });
  check("insertar fila reescribe las fórmulas", moved === "=SUMAPRODUCTO(B2:B5;C2:C5)", moved ?? "");
  await page.keyboard.press("Control+z");
  // Gráfico
  await cell("A1").click();
  await page.keyboard.down("Shift");
  await cell("C4").click();
  await page.keyboard.up("Shift");
  await page.click(".sheet .tb-btn[title='Insertar gráfico']");
  await page.waitForSelector(".chart-builder .cb-preview svg");
  await page.click(".chart-builder .cb-type:has-text('Barras')");
  await page.fill(".chart-builder .cb-field:has-text('Título') input", "Unidades por producto");
  await page.click(".chart-builder button:has-text('Insertar gráfico')");
  await page.waitForSelector(".sheet .chart-card svg");
  check("insertar gráfico desde una selección", (await page.locator(".sheet .chart-title").first().innerText()) === "Unidades por producto");
  const svgBox = await page.locator(".sheet .chart-box").first().boundingBox();
  await page.mouse.move(svgBox.x + svgBox.width * 0.5, svgBox.y + svgBox.height * 0.35);
  await page.waitForSelector(".chart-tooltip", { timeout: 3000 }).catch(() => {});
  const tip = await page.locator(".chart-tooltip").innerText().catch(() => "");
  check("tooltip al pasar sobre el gráfico", tip.length > 0, tip.replace(/\n/g, " · "));
  await page.screenshot({ path: `${OUT}/sheet-nueva.png` });
  // Exportación
  const md = await page.evaluate(async () => {
    const { actions } = window.__bloques;
    const m = await import("/src/core/markdown.ts");
    const p = actions.getSpace().pages.map((id) => actions.getBlock(id)).find((b) => actions.pageTitle(b) === "Prueba de hoja");
    return m.pageToMarkdown(p.id);
  });
  check("exportación a Markdown con valores calculados", md.includes("| Producto | Precio | Unidades |") && md.includes("202,6"), md.split("\n").slice(2, 5).join(" / "));
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/sheet-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
