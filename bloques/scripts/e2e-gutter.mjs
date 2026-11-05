// Los botones ⋮⋮ y ＋ de cada bloque deben poder alcanzarse con el ratón desde cualquier
// punto del bloque (también en columnas y con la ventana estrecha).
// Uso: node scripts/e2e-gutter.mjs [url] [carpeta-capturas]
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
const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const LONG = "Este es un párrafo largo que ocupa varias líneas para comprobar que los botones del bloque siguen visibles cuando el ratón llega desde la última línea y no solo desde la primera. ".repeat(3);

/** Rectángulos del bloque con texto que empieza por `start`: su contenido, su asa y su botón ＋. */
const rects = (start) =>
  page.evaluate((start) => {
    const row = [...document.querySelectorAll(".page-content .block-row")].find((r) => r.querySelector(":scope > .block-gutter") && r.querySelector(":scope > .block-main")?.textContent.startsWith(start));
    const r = (el) => {
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    };
    return row ? { main: r(row.querySelector(":scope > .block-main")), grip: r(row.querySelector(":scope > .block-gutter .grip")), plus: r(row.querySelector(":scope > .block-gutter .gutter-btn")) } : null;
  }, start);

/** Desde (x, y) dentro del bloque, en línea recta hasta el botón: ¿está visible y bajo el ratón al llegar? */
async function reach(from, btn) {
  await page.mouse.move(from.x, from.y);
  const tx = btn.x + btn.w / 2;
  const ty = btn.y + btn.h / 2;
  // Primero en horizontal (a la altura de partida) y luego en vertical: el camino más «humano».
  for (let i = 1; i <= 16; i++) await page.mouse.move(from.x + ((tx - from.x) * i) / 16, from.y);
  for (let i = 1; i <= 8; i++) await page.mouse.move(tx, from.y + ((ty - from.y) * i) / 8);
  await page.waitForTimeout(160); // transición de opacidad
  return page.evaluate(
    ([x, y]) => {
      const el = document.elementFromPoint(x, y)?.closest(".gutter-btn");
      const gutter = el?.closest(".block-gutter");
      return { hit: !!el, opacity: gutter ? getComputedStyle(gutter).opacity : "—" };
    },
    [tx, ty],
  );
}

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Botones", { delay: 8 });
  await page.keyboard.press("Enter");
  await page.keyboard.type("Primero corto", { delay: 4 });
  await page.keyboard.press("Enter");
  await page.keyboard.type(LONG, { delay: 0 });
  await page.keyboard.press("Enter");
  await page.keyboard.type("Uno", { delay: 4 });
  await page.keyboard.press("Enter");
  await page.keyboard.type("Dos en la columna derecha", { delay: 4 });
  await page.waitForTimeout(200);
  // Dos columnas: «Dos…» a la derecha de «Uno».
  await page.evaluate(async () => {
    const { actions: A } = window.__bloques;
    const C = await import("/src/core/columns.ts");
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Botones");
    const ids = p.content.map((id) => A.getBlock(id));
    const uno = ids.find((b) => b.properties.title?.[0]?.[0] === "Uno");
    const dos = ids.find((b) => b.properties.title?.[0]?.[0]?.startsWith("Dos"));
    C.dropBeside([dos.id], uno.id, "right");
  });
  await page.waitForTimeout(200);

  // 1. Desde la última línea de un párrafo largo hasta el asa (que está a la altura de la primera).
  let r = await rects("Este es un párrafo");
  let res = await reach({ x: r.main.x + 120, y: r.main.y + r.main.h - 8 }, r.grip);
  check("desde la última línea de un párrafo largo se llega al asa", res.hit && res.opacity === "1", `líneas: ${Math.round(r.main.h / 24)} · ${JSON.stringify(res)}`);
  res = await reach({ x: r.main.x + 300, y: r.main.y + r.main.h / 2 }, r.plus);
  check("y al botón ＋", res.hit && res.opacity === "1", JSON.stringify(res));
  await page.mouse.click(r.plus.x + r.plus.w / 2, r.plus.y + r.plus.h / 2);
  await page.waitForSelector(".inline-menu");
  check("el ＋ abre el menú de bloques", true);
  await page.keyboard.press("Escape");

  // 2. Bloque corto: el camino pasa por el hueco entre el bloque y los botones.
  r = await rects("Primero corto");
  res = await reach({ x: r.main.x + 40, y: r.main.y + r.main.h / 2 }, r.grip);
  check("bloque corto: no se ocultan al cruzar hacia ellos", res.hit && res.opacity === "1", JSON.stringify(res));

  // 3. Columna derecha: se llega a sus botones y el separador sigue funcionando desde la izquierda.
  r = await rects("Dos en la columna");
  res = await reach({ x: r.main.x + 60, y: r.main.y + r.main.h / 2 }, r.grip);
  check("en la columna derecha se llega al asa", res.hit && res.opacity === "1", JSON.stringify(res));
  const uno = await rects("Uno");
  await page.mouse.move(uno.main.x + 20, uno.main.y + uno.main.h / 2);
  const res2 = await page.locator(".b-col-resizer").boundingBox();
  for (let i = 1; i <= 12; i++) await page.mouse.move(uno.main.x + 20 + ((res2.x + res2.width / 2 - uno.main.x - 20) * i) / 12, uno.main.y + uno.main.h / 2);
  const onResizer = await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest(".b-col-resizer"), [res2.x + res2.width / 2, uno.main.y + uno.main.h / 2]);
  check("el separador de columnas se sigue alcanzando desde la columna izquierda", onResizer);

  // 4. Ventana estrecha (con ratón): los botones siguen ahí y dentro de la pantalla.
  await page.setViewportSize({ width: 600, height: 800 });
  await page.waitForTimeout(300);
  // En pantalla estrecha la barra lateral se abre por encima: se cierra tocando fuera.
  if (await page.locator(".sidebar-backdrop").isVisible().catch(() => false)) await page.mouse.click(590, 400);
  await page.waitForTimeout(300);
  r = await rects("Primero corto");
  res = await reach({ x: r.main.x + 30, y: r.main.y + r.main.h / 2 }, r.plus);
  check("con la ventana estrecha los botones siguen visibles y dentro de la pantalla", res.hit && res.opacity === "1" && r.plus.x >= 0, `＋ en x=${Math.round(r.plus.x)} · ${JSON.stringify(res)}`);
  await page.screenshot({ path: `${OUT}/botones-estrecho.png` });
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/botones-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
