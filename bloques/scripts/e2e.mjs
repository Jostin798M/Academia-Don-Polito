// Prueba de punta a punta en un navegador Chromium real (usa el ejecutable del sistema).
// Uso: node scripts/e2e.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const URL = process.argv[2] ?? "http://localhost:5173/";
const OUT = process.argv[3] ?? "e2e-shots";
const EXE = process.env.CHROME_PATH ?? "/usr/bin/brave";
mkdirSync(OUT, { recursive: true });

const errors = [];
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ["--no-sandbox"] });
const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, permissions: ["clipboard-read", "clipboard-write"] });
const page = await ctx.newPage();
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
const typeSlow = (t) => page.keyboard.type(t, { delay: 15 });

try {
  await page.goto(URL);
  await page.waitForSelector(".sidebar");
  await page.waitForSelector(".page-title");
  check("arranca y muestra la barra lateral", true);
  const sawIndicator = await page.waitForSelector(".engine-status", { timeout: 15000 }).then(() => true).catch(() => false);
  check("indicador de precarga del motor PDF al iniciar", sawIndicator);
  const sbTitles = await page.$$eval(".sb-title", (els) => els.map((e) => e.textContent));
  check("contenido inicial sembrado", sbTitles.includes("Primeros pasos") && sbTitles.includes("Tareas"), sbTitles.join(", "));
  await shot("01-inicio");

  // --- Editor ---
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await typeSlow("Página de prueba");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".page-content .block-row");
  await typeSlow("# Encabezado ");
  await typeSlow("Mi título");
  check("atajo # crea un H1", (await page.$$(".block-row.t-header")).length === 1);
  await page.keyboard.press("Enter");
  await typeSlow("- uno");
  check("atajo - crea viñeta", (await page.$$(".block-row.t-bulleted_list")).length === 1);
  await page.keyboard.press("Enter");
  await typeSlow("dos");
  await page.keyboard.press("Tab");
  const nested = await page.$$eval(".block-row.t-bulleted_list .block-children .block-row.t-bulleted_list", (e) => e.length);
  check("Tab anida el bloque", nested === 1);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter"); // vacío → desindenta
  await page.keyboard.press("Enter"); // vacío en raíz → pasa a texto
  const types = await page.$$eval(".page-content > .block-row, .page-content .block-row", (els) => els.map((e) => [...e.classList].find((c) => c.startsWith("t-"))));
  check("Enter en elemento vacío sale de la lista", types[types.length - 1] === "t-text", types.join(" "));
  await typeSlow("texto con **negrita** y `código`");
  const html = await page.evaluate(() => document.activeElement?.innerHTML ?? "");
  check("Markdown en línea aplica negrita y código", html.includes("<b>negrita</b>") && html.includes("<code>código</code>"), html);
  await page.keyboard.press("Enter");
  await typeSlow("[] tarea");
  await page.click(".block-row.t-to_do input[type=checkbox]");
  check("tarea marcable", await page.$eval(".block-row.t-to_do .b-todo", (e) => e.classList.contains("checked")));
  await shot("02-editor");

  // Menú /
  await page.click(".block-row.t-to_do .editable");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await typeSlow("/cita");
  await page.waitForSelector(".inline-menu");
  const firstItem = await page.$eval(".inline-menu .menu-item.active .menu-label", (e) => e.textContent);
  check("menú / filtra por consulta", firstItem === "Cita", firstItem ?? "");
  await shot("03-slash");
  await page.keyboard.press("Enter");
  check("menú / convierte el bloque", (await page.$$(".block-row.t-quote")).length === 1);
  await typeSlow("Una cita");

  // Deshacer
  const before = await page.$$eval(".block-row", (e) => e.length);
  await page.keyboard.press("Enter");
  await typeSlow("bloque temporal");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(100);
  const after = await page.$$eval(".block-row", (e) => e.length);
  check("Ctrl+Z deshace", after === before, `${before} → ${after}`);

  // Mención @ de otra página y clic para navegar
  await page.click(".block-row.t-quote .editable");
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await typeSlow("ver @Primeros");
  await page.waitForSelector(".inline-menu .menu-item");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".mention-page");
  check("mención @ inserta un enlace a página", (await page.$eval(".mention-page .mention-title", (e) => e.textContent)) === "Primeros pasos");
  // Ecuación en línea desde el menú /
  await typeSlow("/ecuación en l");
  await page.waitForSelector(".inline-menu");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".inline-eq .katex");
  check("ecuación en línea renderizada con KaTeX", true);

  // Base de datos en línea con el menú /
  await page.click(".page-bottom");
  await typeSlow("/tabla en");
  await page.waitForSelector(".inline-menu");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".database.inline .db-table");
  check("menú / inserta una tabla en línea", true);
  await page.click(".database.inline .db-new-row");
  await typeSlow("Fila 1");
  await page.keyboard.press("Enter");
  const firstCell = await page.$eval(".database.inline .db-td.title .prop-editable", (e) => e.textContent);
  check("añadir fila y escribir título", firstCell === "Fila 1", firstCell ?? "");
  await shot("04-bd-en-linea");

  // Persistencia: recargar
  const pageUrl = page.url();
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForSelector(".page-title");
  const titleAfter = await page.$eval(".page-title", (e) => e.textContent);
  const hasCell = await page.$$eval(".database.inline .db-td.title .prop-editable", (els) => els.map((e) => e.textContent));
  check("persistencia tras recargar (IndexedDB)", titleAfter === "Página de prueba" && hasCell.includes("Fila 1") && page.url() === pageUrl, `${titleAfter} / ${hasCell}`);

  // Base de datos de tareas: tablero, tabla, calendario
  await page.click(".sb-item:has-text('Tareas')");
  await page.waitForSelector(".board");
  const cols = await page.$$eval(".board-col", (e) => e.length);
  check("tablero agrupado por estado", cols === 4, `${cols} columnas`);
  await shot("05-tablero");
  // Arrastrar una tarjeta a "Listo"
  const card = page.locator(".board-col").nth(1).locator(".card").first();
  const cardTitle = await card.locator(".card-title").innerText();
  // Columnas contiguas y visibles: si el tablero se desplaza durante el gesto, el arrastre empieza en otra tarjeta.
  await card.dragTo(page.locator(".board-col").nth(2));
  await page.waitForTimeout(200);
  const doneTitles = await page.locator(".board-col").nth(2).locator(".card-title").allInnerTexts();
  check("arrastrar tarjeta cambia el estado", doneTitles.some((t) => t.includes(cardTitle.trim())), doneTitles.join(" | "));
  await page.click(".view-tab:has-text('Tabla')");
  await page.waitForSelector(".db-table");
  const formula = await page.$$eval(".db-td .formula", (els) => els.map((e) => e.textContent));
  check("fórmulas calculadas", formula.some((f) => f?.includes("✅")) && formula.some((f) => f?.includes("h")), formula.join(" | "));
  await shot("06-tabla");
  await page.click(".view-tab:has-text('Calendario')");
  await page.waitForSelector(".calendar");
  const calItems = await page.$$eval(".cal-item", (e) => e.length);
  check("calendario muestra elementos con fecha", calItems >= 1, `${calItems}`);
  await shot("07-calendario");

  // Abrir fila en vista lateral
  await page.click(".cal-item >> nth=0");
  await page.waitForSelector(".peek .row-props");
  check("vista lateral de fila con propiedades", true);
  await shot("08-peek");
  await page.click(".peek-bar button[title^='Cerrar']");

  // Filtro
  await page.click(".view-tab:has-text('Tabla')");
  await page.click(".view-tools button:has-text('Filtrar')");
  await page.click(".popover button:has-text('Añadir filtro')");
  await page.locator(".popover .filter-row select").first().selectOption({ label: "Estado" });
  await page.locator(".popover .filter-row select").nth(1).selectOption({ label: "es" });
  await page.locator(".popover .filter-row select").nth(2).selectOption({ label: "Listo" });
  await page.keyboard.press("Escape");
  const filtered = await page.$$eval(".db-td.title .prop-editable", (e) => e.length);
  check("filtro reduce filas", filtered >= 1 && filtered < 4, `${filtered} filas`);

  // Búsqueda
  await page.keyboard.press("Control+k");
  await page.waitForSelector(".search-modal input");
  await typeSlow("negrita");
  await page.waitForSelector(".search-item");
  const hit = await page.$eval(".search-item .search-title", (e) => e.textContent);
  check("búsqueda encuentra contenido", !!hit?.includes("Página de prueba"), hit ?? "");
  await shot("09-busqueda");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".page-title");

  // Volver a la página de prueba y seguir la mención
  await page.click(".sb-item:has-text('Página de prueba')");
  await page.waitForSelector(".mention-page");
  await page.click(".mention-page");
  await page.waitForFunction(() => document.querySelector(".page-title")?.textContent === "Primeros pasos");
  check("clic en la mención navega a la página", true);
  const backlinks = await page.$eval(".backlinks", (e) => e.textContent);
  check("retroenlace en la página mencionada", !!backlinks?.includes("2 retroenlaces"), backlinks ?? "");

  // Modo oscuro
  await page.keyboard.press("Control+Shift+L");
  await page.waitForTimeout(100);
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  check("Ctrl+Shift+L cambia el tema", theme === "dark" || theme === "light", theme ?? "");
  await page.click(".sb-item:has-text('Primeros pasos')");
  await page.waitForSelector(".b-callout");
  await shot("10-oscuro-guia");

  // Papelera
  await page.click(".sb-item:has-text('Página de prueba')", { button: "left" });
  await page.hover(".sb-item:has-text('Página de prueba')");
  await page.click(".sb-item:has-text('Página de prueba') .sb-btn[aria-label='Más']");
  await page.click(".menu-item:has-text('Mover a la papelera')");
  await page.click(".sb-row:has-text('Papelera')");
  await page.waitForSelector(".trash .menu-item");
  const trashed = await page.$$eval(".trash .menu-item .menu-label", (e) => e.map((x) => x.textContent));
  check("página en la papelera", trashed.some((t) => t?.includes("Página de prueba")), trashed.join(" | "));
  await page.click(".trash .menu-item button[title='Restaurar']");
  await page.keyboard.press("Escape");
  const restored = await page.$$eval(".sb-title", (e) => e.map((x) => x.textContent));
  check("restaurar desde la papelera", restored.includes("Página de prueba"));

  // Exportación a PDF desde la interfaz
  await page.click(".sb-item:has-text('Primeros pasos')");
  await page.waitForSelector(".b-callout");
  await page.click(".topbar button[title='Opciones de página']");
  await page.click(".menu-item:has-text('Exportar a PDF…')");
  await page.waitForSelector(".pdf-pages canvas.pdf-page", { timeout: 60000 });
  // Espera a que PDF.js haya dibujado la primera página (lienzo con tamaño real).
  await page.waitForFunction(() => (document.querySelector(".pdf-pages canvas")?.width ?? 0) > 300, null, { timeout: 30000 });
  const pdfPages = await page.$$eval(".pdf-pages canvas.pdf-page", (e) => e.length);
  check("vista previa del PDF con páginas", pdfPages >= 1, `${pdfPages} páginas`);
  await shot("12-pdf-dialogo");
  // Desplegables en modo oscuro: las opciones deben tener texto y fondo contrastados.
  const optionColors = await page.evaluate(() => {
    const sel = document.createElement("select");
    sel.innerHTML = "<option>x</option>";
    document.body.appendChild(sel);
    const cs = getComputedStyle(sel.options[0]);
    const r = { color: cs.color, bg: cs.backgroundColor, theme: document.documentElement.dataset.theme };
    sel.remove();
    return r;
  });
  const lum = (c) => {
    const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [l1, l2] = [lum(optionColors.color), lum(optionColors.bg)].sort((x, y) => y - x);
  const contrast = (l1 + 0.05) / (l2 + 0.05);
  check("opciones de desplegables legibles en modo oscuro", optionColors.theme === "dark" && contrast >= 7, `${optionColors.color} sobre ${optionColors.bg}, contraste ${contrast.toFixed(1)}:1`);
  await page.click(".pdf-field:has-text('Orientación') .seg:has-text('Apaisada')");
  await page.waitForFunction(() => {
    const c = document.querySelector(".pdf-pages canvas");
    return !!c && c.width > c.height && !document.querySelector(".pdf-busy");
  }, null, { timeout: 30000 }).then(() => check("cambiar opción actualiza la vista previa (apaisado)", true)).catch(() => check("cambiar opción actualiza la vista previa (apaisado)", false));
  const [download] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), page.click(".pdf-actions button:has-text('Guardar PDF')")]);
  const path = `${OUT}/exportado.pdf`;
  await download.saveAs(path);
  const head = (await import("node:fs")).readFileSync(path).subarray(0, 5).toString();
  check("Guardar PDF descarga un PDF válido", head === "%PDF-" && download.suggestedFilename() === "Primeros pasos.pdf", download.suggestedFilename());
  await page.click(".pdf-field:has-text('Orientación') .seg:has-text('Vertical')").catch(() => {});

  // Móvil
  await page.setViewportSize({ width: 390, height: 800 });
  await page.waitForTimeout(150);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check("sin desbordamiento horizontal en móvil", !overflow);
  await shot("11-movil");
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await shot("error");
}

const appErrors = await page.evaluate(() => window.__errors ?? []).catch(() => []);
check("sin errores en consola ni excepciones", errors.length === 0 && appErrors.length === 0, [...errors, ...appErrors].slice(0, 5).join(" || "));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas`);
process.exit(failed.length ? 1 : 0);
