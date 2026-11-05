// Prueba de punta a punta del bloque «Lienzo» en un navegador real.
// Uso: node scripts/e2e-canvas.mjs [url] [carpeta-capturas]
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

const scene = () =>
  page.evaluate(() => {
    const { store } = window.__bloques;
    const b = [...store.records.block.values()].filter((x) => x.type === "canvas" && x.alive).pop();
    return b ? b.properties.canvas : null;
  });
const els = async () => {
  const s = await scene();
  return s ? s.order.map((id) => s.els[id]) : [];
};
let box;
const at = (x, y) => [box.x + x, box.y + y];
async function drag(x1, y1, x2, y2, mods = []) {
  for (const m of mods) await page.keyboard.down(m);
  await page.mouse.move(...at(x1, y1));
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(...at(x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8));
  await page.mouse.up();
  for (const m of mods) await page.keyboard.up(m);
  await page.waitForTimeout(60);
}

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Pizarra", { delay: 10 });
  await page.keyboard.press("Enter");
  await page.keyboard.type("/lienzo", { delay: 12 });
  await page.waitForSelector(".inline-menu .menu-item.active");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".canvas-block canvas");
  check("menú / inserta un lienzo", true);
  box = await page.locator(".canvas-block canvas").boundingBox();
  await page.click(".canvas-block", { position: { x: 600, y: 300 } });

  // Rectángulo (R) y elipse (O) dibujados arrastrando
  await page.keyboard.press("r");
  await drag(230, 140, 390, 240);
  await page.keyboard.press("o");
  await drag(470, 150, 610, 250);
  let list = await els();
  check("rectángulo y elipse creados", list.length === 2 && list[0].type === "rectangle" && list[1].type === "ellipse", list.map((e) => `${e.type} ${Math.round(e.width)}×${Math.round(e.height)}`).join(", "));
  check("la herramienta vuelve a selección tras dibujar", await page.locator(".cv-tool[title^='Selección']").evaluate((e) => e.classList.contains("on")));

  // Flecha anclada del rectángulo a la elipse
  await page.keyboard.press("a");
  await drag(370, 190, 485, 200);
  list = await els();
  const arrow = list.find((e) => e.type === "arrow");
  check("flecha anclada a ambas formas", !!arrow?.startBinding && !!arrow?.endBinding, `${arrow?.startBinding?.elementId ? "inicio" : "-"} ${arrow?.endBinding?.elementId ? "fin" : "-"}`);

  // Mover el rectángulo: la flecha le sigue
  const before = arrow.x;
  await page.keyboard.press("v");
  await drag(300, 141, 300, 341); // borde superior del rectángulo (sin relleno: se toca por el trazo)
  list = await els();
  const rect = list.find((e) => e.type === "rectangle");
  const arrow2 = list.find((e) => e.type === "arrow");
  check("mover una forma arrastra sus flechas ancladas", rect.y > 300 && (arrow2.y !== arrow.y || arrow2.x !== before), `rect y=${Math.round(rect.y)}, flecha y ${Math.round(arrow.y)}→${Math.round(arrow2.y)}`);

  // Lápiz
  await page.keyboard.press("p");
  // (fuera del panel de propiedades, que ocupa la franja izquierda)
  await page.mouse.move(...at(260, 420));
  await page.mouse.down();
  for (let i = 0; i < 30; i++) await page.mouse.move(...at(260 + i * 8, 420 + Math.sin(i / 3) * 25));
  await page.mouse.up();
  await page.waitForTimeout(60);
  list = await els();
  const fd = list.find((e) => e.type === "freedraw");
  check("trazo a mano alzada", !!fd && fd.points.length > 20, `${fd?.points.length} puntos`);

  // Texto dentro de la elipse (doble clic)
  await page.keyboard.press("v");
  await page.mouse.dblclick(...at(540, 200));
  await page.waitForSelector(".cv-text-editor");
  await page.keyboard.type("Idea", { delay: 20 });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(80);
  list = await els();
  const txt = list.find((e) => e.type === "text");
  check("texto dentro de una forma", txt?.text === "Idea" && !!txt.containerId, `${txt?.text} en ${txt?.containerId ? "contenedor" : "suelto"}`);

  // Texto suelto con T
  await page.keyboard.press("t");
  await page.mouse.click(...at(560, 300));
  await page.waitForSelector(".cv-text-editor");
  // Con la máquina cargada el editor tarda un instante en recibir el foco.
  await page.waitForFunction(() => document.activeElement?.classList.contains("cv-text-editor"));
  await page.keyboard.type("Hola lienzo", { delay: 15 });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(80);
  check("texto libre", (await els()).some((e) => e.type === "text" && e.text === "Hola lienzo" && !e.containerId), (await els()).filter((e) => e.type === "text").map((e) => `«${e.text}»${e.containerId ? " (en forma)" : ""}`).join(", "));

  // Seleccionar la elipse y cambiar el color de trazo y el fondo
  await page.keyboard.press("v");
  await page.mouse.click(...at(609, 200));
  await page.waitForSelector(".cv-props");
  await page.click(".cv-props .cvp-group:has(.cvp-label:text('Trazo')) .cvp-swatch[title='#e03131']");
  await page.click(".cv-props .cvp-group:has(.cvp-label:text('Fondo')) .cvp-swatch[title='#a5d8ff']");
  list = await els();
  const ell = list.find((e) => e.type === "ellipse");
  check("cambiar trazo y fondo de la selección", ell.strokeColor === "#e03131" && ell.backgroundColor === "#a5d8ff", `${ell.strokeColor} / ${ell.backgroundColor}`);

  // Deshacer (historial de Bloques)
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(80);
  check("Ctrl+Z deshace el último cambio", (await els()).find((e) => e.type === "ellipse").backgroundColor === "transparent");

  // Selección por rectángulo y duplicado con Alt+arrastrar
  await page.keyboard.press("Escape");
  await drag(240, 370, 520, 455);
  const nSel = await page.evaluate(() => document.querySelectorAll(".cv-props").length);
  check("rectángulo de selección", nSel === 1);
  const count = (await els()).length;
  await page.keyboard.press("Escape");
  await page.mouse.click(...at(609, 200));
  // Se agarra por el trazo (a 45°), lejos de los tiradores de tamaño del borde.
  await drag(589, 165, 640, 290, ["Alt"]);
  check("Alt+arrastrar duplica", (await els()).length === count + 2, `${count} → ${(await els()).length} (forma + su texto)`);

  // Teclas: borrar y deshacer
  await page.keyboard.press("Delete");
  check("Supr elimina la selección", (await els()).length === count);
  await page.screenshot({ path: `${OUT}/lienzo.png` });

  // Modo oscuro: colores invertidos conservando el tono
  await page.keyboard.press("Control+Shift+L");
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/lienzo-oscuro.png` });
  await page.keyboard.press("Control+Shift+L");

  // Persistencia
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForSelector(".canvas-block canvas");
  check("persistencia tras recargar", (await els()).length === count);

  // Exportación SVG y PDF
  const svg = await page.evaluate(async () => {
    const m = await import("/src/canvas/render.ts");
    const { store } = window.__bloques;
    const b = [...store.records.block.values()].filter((x) => x.type === "canvas" && x.alive).pop();
    return m.sceneToSVG(b.properties.canvas, {})?.svg ?? "";
  });
  check("exportación SVG con trazos y texto", svg.startsWith("<svg") && svg.includes("Hola lienzo") && svg.includes("Idea") && (svg.match(/<path/g) ?? []).length >= 5, `${(svg.match(/<path/g) ?? []).length} trazados (uno por forma) y los textos`);
  const pdf = await page.evaluate(async () => {
    const { pdf, actions } = window.__bloques;
    const p = actions.getSpace().pages.map((id) => actions.getBlock(id)).find((x) => actions.pageTitle(x) === "Pizarra");
    const r = await pdf.compilePage(p.id, pdf.DEFAULT_PDF_OPTIONS);
    return r.pdf.length;
  });
  check("el lienzo se exporta a PDF", pdf > 5000, `${pdf} bytes`);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/lienzo-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
