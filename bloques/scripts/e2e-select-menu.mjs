// Botones de los bloques (también en columnas y bloques altos), selección de varios bloques
// y menú del clic derecho.
// Uso: node scripts/e2e-select-menu.mjs [url] [carpeta-capturas]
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
const page = await (await browser.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const rects = (start) =>
  page.evaluate((start) => {
    const row = [...document.querySelectorAll(".page-content .block-row")].find((r) => r.querySelector(":scope > .block-gutter") && r.querySelector(":scope > .block-main")?.textContent.startsWith(start));
    const r = (el) => {
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height, cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
    };
    return row ? { id: row.dataset.blockId, main: r(row.querySelector(":scope > .block-main")), grip: r(row.querySelector(":scope > .block-gutter .grip")) } : null;
  }, start);
async function glide(x1, y1, x2, y2, steps = 14) {
  await page.mouse.move(x1, y1);
  for (let i = 1; i <= steps; i++) await page.mouse.move(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
  await page.waitForTimeout(150);
}
const underIsGrip = (x, y) =>
  page.evaluate(([x, y]) => {
    const btn = document.elementFromPoint(x, y)?.closest(".gutter-btn.grip");
    return !!btn && getComputedStyle(btn.closest(".block-gutter")).opacity === "1";
  }, [x, y]);
const sel = () => page.evaluate(() => [...document.querySelectorAll(".block-row.selected > .block-main")].map((m) => m.textContent.slice(0, 12)));
const titles = () =>
  page.evaluate(() => {
    const { actions: A } = window.__bloques;
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Selección");
    return p.content.map((id) => A.getBlock(id)).filter((b) => b.alive && b.type === "text").map((b) => (b.properties.title ?? []).map((s) => s[0]).join(""));
  });

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Selección", { delay: 8 });
  for (const t of ["Alfa uno", "Beta dos", "Gamma tres", "Delta cuatro", "Épsilon cinco", "Izquierda", "Derecha"]) {
    await page.keyboard.press("Enter");
    await page.keyboard.type(t, { delay: 2 });
  }
  await page.evaluate(async () => {
    const { actions: A } = window.__bloques;
    const C = await import("/src/core/columns.ts");
    const M = await import("/src/canvas/model.ts");
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Selección");
    const bs = p.content.map((id) => A.getBlock(id));
    const izq = bs.find((b) => b.properties.title?.[0]?.[0] === "Izquierda");
    const der = bs.find((b) => b.properties.title?.[0]?.[0] === "Derecha");
    C.dropBeside([der.id], izq.id, "right");
    // Un bloque alto al final (lienzo de 900 px) para probar los botones al desplazarse.
    A.insertInside(p.id, "canvas", { properties: { canvas: { ...M.emptyCanvas(), height: 900 } } });
  });
  await page.waitForTimeout(300);

  // --- Botones ---
  let r = await rects("Izquierda");
  await glide(r.main.x - 140, r.main.cy, r.grip.cx, r.grip.cy);
  check("columna izquierda: se llega al asa viniendo desde el margen", await underIsGrip(r.grip.cx, r.grip.cy));
  r = await rects("Derecha");
  const iz = await rects("Izquierda");
  await glide(iz.main.x + 30, iz.main.cy, r.grip.cx, r.grip.cy);
  check("columna derecha: se llega al asa viniendo desde la columna izquierda", await underIsGrip(r.grip.cx, r.grip.cy));
  const rs = await page.locator(".b-col-resizer").boundingBox();
  await glide(iz.main.x + 30, iz.main.cy, rs.x + rs.width / 2, iz.main.cy);
  check(
    "el separador de columnas sigue en su franja",
    await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".b-col-resizer"), [rs.x + rs.width / 2, iz.main.cy]),
  );
  // Bloque alto desplazado: su parte de arriba queda fuera de la pantalla.
  await page.evaluate(() => {
    const cv = document.querySelector(".canvas-block").closest(".block-row");
    document.querySelector(".main-scroll").scrollBy(0, cv.getBoundingClientRect().top - 60 + 500);
  });
  await page.waitForTimeout(200);
  const tall = await page.evaluate(() => {
    const row = document.querySelector(".canvas-block").closest(".block-row");
    const m = row.querySelector(":scope > .block-main").getBoundingClientRect();
    const g = row.querySelector(":scope > .block-gutter .grip").getBoundingClientRect();
    return { top: m.top, mx: m.x + 40, my: Math.min(m.bottom, innerHeight) - 100, gx: g.x + g.width / 2 };
  });
  await glide(tall.mx, tall.my, tall.gx - 1, tall.my, 10);
  const stickyGrip = await page.evaluate(() => {
    const g = document.querySelector(".canvas-block").closest(".block-row").querySelector(":scope > .block-gutter .grip").getBoundingClientRect();
    return { y: Math.round(g.y), x: g.x + g.width / 2 };
  });
  await page.mouse.move(stickyGrip.x, stickyGrip.y + 10);
  await page.waitForTimeout(150);
  check("bloque alto desplazado: el asa acompaña al bloque y se puede pulsar", tall.top < 0 && stickyGrip.y >= 0 && (await underIsGrip(stickyGrip.x, stickyGrip.y + 10)), `inicio del bloque en y=${Math.round(tall.top)} · asa en y=${stickyGrip.y}`);
  await page.evaluate(() => document.querySelector(".main-scroll").scrollTo(0, 0));
  await page.waitForTimeout(200);

  // --- Selección de varios bloques ---
  const a = await rects("Alfa uno");
  const c = await rects("Gamma tres");
  await page.mouse.move(a.main.x + 20, a.main.cy);
  await page.mouse.down();
  await glide(a.main.x + 20, a.main.cy, c.main.x + 30, c.main.cy, 10);
  await page.mouse.up();
  let s = await sel();
  const txtSel = await page.evaluate(() => String(window.getSelection()));
  check("arrastrar desde un texto hasta otro bloque selecciona los bloques", s.join("|") === "Alfa uno|Beta dos|Gamma tres" && txtSel === "", `${s.join(" | ")} · texto seleccionado: «${txtSel}»`);
  await page.keyboard.down("Control");
  await page.mouse.move(c.main.x + 10, c.main.cy);
  const cg = await rects("Beta dos");
  await page.mouse.move(cg.main.x + 10, cg.main.cy);
  await page.mouse.click(cg.grip.cx, cg.grip.cy);
  await page.keyboard.up("Control");
  s = await sel();
  check("Ctrl+clic en el asa quita un bloque de la selección", s.join("|") === "Alfa uno|Gamma tres", s.join(" | "));
  const d = await rects("Delta cuatro");
  await page.mouse.click(a.main.x + 40, a.main.cy);
  await page.keyboard.down("Shift");
  await page.mouse.click(d.main.x + 40, d.main.cy);
  await page.keyboard.up("Shift");
  s = await sel();
  check("Mayús+clic selecciona el rango", s.join("|") === "Alfa uno|Beta dos|Gamma tres|Delta cuatro", s.join(" | "));

  // --- Clic derecho ---
  await page.mouse.click(c.main.x + 20, c.main.cy, { button: "right" });
  await page.waitForSelector(".popover .menu");
  let items = await page.locator(".popover .menu-item .menu-label").allInnerTexts();
  const head = await page.locator(".popover .menu-heading").first().innerText();
  check("clic derecho sobre una selección: menú para todos los bloques", head === "4 bloques" && items.includes("Eliminar") && items.includes("Duplicar"), `${head}: ${items.slice(0, 6).join(", ")}…`);
  await page.click(".popover .menu-item:has-text('Eliminar')");
  await page.waitForTimeout(150);
  check("«Eliminar» del menú borra los cuatro", (await titles()).join("|") === "Épsilon cinco", (await titles()).join(" | "));
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(150);

  // Con texto seleccionado: acciones de texto y formato.
  const b2 = await rects("Beta dos");
  await page.mouse.dblclick(b2.main.x + 12, b2.main.cy);
  await page.waitForTimeout(100);
  await page.mouse.click(b2.main.x + 12, b2.main.cy, { button: "right" });
  await page.waitForSelector(".popover .menu");
  items = await page.locator(".popover .menu-item .menu-label").allInnerTexts();
  check("con texto seleccionado aparecen cortar, copiar, pegar y formato", ["Cortar", "Copiar", "Pegar", "Negrita", "Cursiva", "Enlace…", "Convertir en"].every((x) => items.includes(x)), items.slice(0, 9).join(", "));
  await page.click(".popover .menu-item:has-text('Negrita')");
  await page.waitForTimeout(150);
  const bold = await page.evaluate(() => {
    const { actions: A } = window.__bloques;
    const b = [...window.__bloques.store.records.block.values()].find((x) => x.alive && x.properties.title?.some((s) => s[0] === "Beta"));
    return JSON.stringify(b?.properties.title);
  });
  check("«Negrita» del menú se aplica a la palabra", /\["Beta",\[\["b"\]\]\]/.test(bold), bold);

  // Bloque sin cursor: «Duplicar» y «Convertir en».
  await page.evaluate(() => document.activeElement?.blur());
  const e5 = await rects("Épsilon cinco");
  await page.mouse.click(e5.main.x + e5.main.w - 20, e5.main.cy, { button: "right" });
  await page.waitForSelector(".popover .menu");
  await page.click(".popover .menu-item:has-text('Duplicar')");
  await page.waitForTimeout(150);
  check("«Duplicar» desde el clic derecho", (await titles()).filter((t) => t === "Épsilon cinco").length === 2, (await titles()).join(" | "));

  // Fondo de la página y barra lateral
  await page.keyboard.press("Escape");
  await page.mouse.click(1240, 500, { button: "right" });
  await page.waitForSelector(".popover .menu");
  items = await page.locator(".popover .menu-item .menu-label").allInnerTexts();
  check("clic derecho en el fondo de la página", items.includes("Añadir un bloque") && items.includes("Deshacer"), items.join(", "));
  await page.keyboard.press("Escape");
  await page.click(".sb-item:has-text('Selección')", { button: "right" });
  await page.waitForSelector(".popover .menu");
  items = await page.locator(".popover .menu-item .menu-label").allInnerTexts();
  check("clic derecho en una página de la barra lateral", items.includes("Añadir a favoritos") && items.includes("Mover a la papelera"), items.join(", "));
  await page.keyboard.press("Escape");
  await page.screenshot({ path: `${OUT}/seleccion.png` });
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/seleccion-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
