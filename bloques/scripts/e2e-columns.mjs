// Prueba de punta a punta de las columnas de bloques en un navegador real.
// Uso: node scripts/e2e-columns.mjs [url] [carpeta-capturas]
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

/** Estructura de la página: «cols[Uno|Tres,Dos] Cuatro». */
const layout = () =>
  page.evaluate(() => {
    const { actions: A } = window.__bloques;
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Columnas");
    const txt = (b) => (b.properties.title ?? []).map((s) => s[0]).join("");
    const alive = (ids) => ids.map((id) => A.getBlock(id)).filter((b) => b && b.alive);
    return alive(p.content)
      .map((b) => (b.type === "column_list" ? `cols[${alive(b.content).map((c) => alive(c.content).map(txt).join(",")).join("|")}]` : txt(b)))
      .join(" ");
  });
const ratios = () =>
  page.evaluate(() => [...document.querySelectorAll(".b-columns > .b-column")].map((c) => Math.round(c.clientWidth - parseFloat(getComputedStyle(c).paddingLeft))));

/** Rectángulos del asa y del contenido del bloque cuyo texto es exactamente `text`. */
const rects = (text) =>
  page.evaluate((text) => {
    const ed = [...document.querySelectorAll(".page-content .editable")].find((e) => e.textContent === text);
    const row = ed?.closest(".block-row");
    if (!row) return null;
    const r = (el) => {
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    };
    return { grip: r(row.querySelector(":scope > .block-gutter .grip")), main: r(row.querySelector(":scope > .block-main")) };
  }, text);

/** Arrastra el bloque `from` por su asa hasta el punto (fx, fy) relativo al bloque `to` (fracciones). */
async function dragBlock(from, to, fx, fy) {
  const a = await rects(from);
  await page.mouse.move(a.main.x + 10, a.main.y + a.main.h / 2);
  await page.mouse.move(a.grip.x + a.grip.w / 2, a.grip.y + a.grip.h / 2);
  await page.mouse.down();
  const b = await rects(to);
  const tx = typeof fx === "string" ? b.main.x + parseFloat(fx) : b.main.x + b.main.w * fx; // "36" = píxeles
  const ty = b.main.y + b.main.h * fy;
  for (let i = 1; i <= 10; i++) await page.mouse.move(a.grip.x + ((tx - a.grip.x) * i) / 10, a.grip.y + ((ty - a.grip.y) * i) / 10);
  await page.waitForTimeout(60);
  await page.mouse.up();
  await page.waitForTimeout(120);
}

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Columnas", { delay: 10 });
  await page.keyboard.press("Enter");
  for (const [i, t] of ["Uno", "Dos", "Tres", "Cuatro"].entries()) {
    if (i) await page.keyboard.press("Enter");
    await page.keyboard.type(t, { delay: 8 });
  }
  await page.waitForTimeout(150);
  check("página con cuatro bloques", (await layout()) === "Uno Dos Tres Cuatro", await layout());

  // Soltar «Tres» en el borde derecho de «Uno»: dos columnas.
  await dragBlock("Tres", "Uno", 0.95, 0.5);
  check("soltar en el borde derecho crea dos columnas", (await layout()) === "cols[Uno|Tres] Dos Cuatro", await layout());
  const w2 = await ratios();
  check("las dos columnas tienen el mismo ancho", w2.length === 2 && Math.abs(w2[0] - w2[1]) <= 2, w2.join(" / "));

  // Soltar «Dos» a la izquierda de «Tres» (que ya está en una columna): tercera columna en medio.
  await dragBlock("Dos", "Tres", 0.02, 0.5);
  check("soltar junto a un bloque en columna añade otra columna", (await layout()) === "cols[Uno|Dos|Tres] Cuatro", await layout());

  // Arrastrar el primer separador 120 px a la derecha.
  const before = await ratios();
  const res = await page.locator(".b-col-resizer").first().boundingBox();
  await page.mouse.move(res.x + res.width / 2, res.y + 10);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(res.x + res.width / 2 + i * 20, res.y + 10);
  await page.mouse.up();
  await page.waitForTimeout(100);
  const after = await ratios();
  check("el separador cambia el ancho de las columnas vecinas", after[0] - before[0] > 100 && before[1] - after[1] > 100 && Math.abs(after[2] - before[2]) <= 2, `${before.join("/")} → ${after.join("/")}`);
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(100);
  const undone = await ratios();
  check("Ctrl+Z restaura los anchos", undone.every((w, i) => Math.abs(w - before[i]) <= 2), undone.join("/"));

  // Escribir dentro de una columna: Enter crea el bloque en la misma columna.
  const uno = await rects("Uno");
  await page.mouse.click(uno.main.x + 12, uno.main.y + uno.main.h / 2);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Uno bis", { delay: 8 });
  await page.waitForTimeout(100);
  check("Enter dentro de una columna sigue en la columna", (await layout()) === "cols[Uno,Uno bis|Dos|Tres] Cuatro", await layout());
  await page.keyboard.press("Shift+Tab");
  await page.waitForTimeout(80);
  check("Mayús+Tab no saca el bloque de la columna", (await layout()) === "cols[Uno,Uno bis|Dos|Tres] Cuatro", await layout());

  // Sacar «Dos» de la fila (debajo de «Cuatro»): su columna desaparece.
  await dragBlock("Dos", "Cuatro", "36", 0.9);
  check("una columna vacía desaparece", (await layout()) === "cols[Uno,Uno bis|Tres] Cuatro Dos", await layout());

  // Eliminar «Tres» desde el menú del bloque: con una sola columna, la fila se deshace.
  const tres = await rects("Tres");
  await page.mouse.move(tres.main.x + 10, tres.main.y + tres.main.h / 2);
  await page.mouse.click(tres.grip.x + tres.grip.w / 2, tres.grip.y + tres.grip.h / 2);
  await page.click(".menu-item:has-text('Eliminar')");
  await page.waitForTimeout(100);
  check("con una sola columna la fila se deshace", (await layout()) === "Uno Uno bis Cuatro Dos", await layout());
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await page.waitForTimeout(100);
  check("Ctrl+Z recupera las columnas en un paso", (await layout()) === "cols[Uno,Uno bis|Tres] Cuatro Dos", await layout());

  // Menú /: 3 columnas al final de la página.
  const dos = await rects("Dos");
  await page.mouse.click(dos.main.x + 12, dos.main.y + dos.main.h / 2);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("/3 columnas", { delay: 12 });
  await page.waitForSelector(".inline-menu .menu-item.active");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  await page.keyboard.type("Alfa", { delay: 8 });
  await page.waitForTimeout(100);
  check("/3 columnas crea tres columnas con el foco en la primera", (await layout()) === "cols[Uno,Uno bis|Tres] Cuatro Dos cols[Alfa||]", await layout());

  // Soltar en el hueco bajo una columna corta: va al final de esa columna.
  const cols = await page.locator(".b-columns").first().locator(":scope > .b-column").nth(1).boundingBox();
  const a = await rects("Cuatro");
  await page.mouse.move(a.main.x + 10, a.main.y + a.main.h / 2);
  await page.mouse.move(a.grip.x + a.grip.w / 2, a.grip.y + a.grip.h / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(a.grip.x + (cols.x + cols.width / 2 - a.grip.x) * (i / 10), a.grip.y + (cols.y + cols.height - 6 - a.grip.y) * (i / 10));
  await page.waitForTimeout(60);
  await page.mouse.up();
  await page.waitForTimeout(120);
  check("soltar bajo una columna la añade al final", (await layout()) === "cols[Uno,Uno bis|Tres,Cuatro] Dos cols[Alfa||]", await layout());
  await page.screenshot({ path: `${OUT}/columnas.png` });

  // Persistencia
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForSelector(".b-columns");
  check("persistencia tras recargar", (await layout()) === "cols[Uno,Uno bis|Tres,Cuatro] Dos cols[Alfa||]", await layout());

  // En pantallas estrechas se apilan.
  await page.setViewportSize({ width: 420, height: 800 });
  await page.waitForTimeout(150);
  const dir = await page.evaluate(() => getComputedStyle(document.querySelector(".b-columns")).flexDirection);
  check("en pantalla estrecha las columnas se apilan", dir === "column", dir);
  await page.screenshot({ path: `${OUT}/columnas-movil.png` });
  await page.setViewportSize({ width: 1300, height: 900 });

  // Markdown y PDF
  const md = await page.evaluate(async () => {
    const { actions: A } = window.__bloques;
    const m = await import("/src/core/markdown.ts");
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Columnas");
    return m.pageToMarkdown(p.id);
  });
  check("Markdown en orden de lectura", /Uno\n\nUno bis\n\nTres\n\nCuatro\n\nDos\n\nAlfa/.test(md), JSON.stringify(md.slice(0, 80)));
  const pdf = await page.evaluate(async () => {
    const { pdf, actions } = window.__bloques;
    const p = actions.getSpace().pages.map((id) => actions.getBlock(id)).find((x) => actions.pageTitle(x) === "Columnas");
    const r = await pdf.compilePage(p.id, pdf.DEFAULT_PDF_OPTIONS);
    return { n: r.pdf.length, bytes: Array.from(r.pdf) };
  });
  check("la página con columnas se exporta a PDF", pdf.n > 3000, `${pdf.n} bytes`);
  const { writeFileSync } = await import("node:fs");
  writeFileSync(`${OUT}/columnas.pdf`, Buffer.from(pdf.bytes));

  // Paginación: una fila que cabe en una página no se parte (pasa entera a la siguiente);
  // una más alta que una página sí se reparte.
  const rows = await page.evaluate(async () => {
    const { actions: A, pdf } = window.__bloques;
    const C = await import("/src/core/columns.ts");
    const out = {};
    for (const [name, filler, tall] of [["borde", 18, 0], ["alta", 0, 70]]) {
      const p = A.createPage({ title: `Paginación ${name}` });
      const t = (type, text, extra = {}) => A.insertInside(p.id, type, { properties: { title: [[text]] }, ...extra });
      for (let i = 0; i < filler; i++) t("text", "Texto de relleno para llevar la fila de columnas hasta el final de la primera página y comprobar dónde cae.");
      const l1 = t("text", "IZQ-INICIO texto de la columna izquierda");
      const more = Array.from({ length: tall }, (_, i) => t("text", `Línea ${i} de la columna izquierda`));
      const ds = A.insertInside(p.id, "data_structure", { properties: { ds: { kind: "array", src: "[1, 2, 3, ..., n]\np=0 q=2 r=4", opts: {} } } });
      const fin = t("text", "IZQ-FIN");
      const c1 = t("code", "DER-1 Partition(A,p,r)\nx = A[r]\ni = p-1\nfor j = p to r-1\n  if A[j] ≤ x\n    i = i+1\nreturn i+1", { format: { code_language: "pseudocode" } });
      const c2 = t("code", "DER-2 Quicksort(A, p, r)\nif p < r\n  q = Partition(A, p, r)", { format: { code_language: "pseudocode" } });
      C.dropBeside([c1.id], l1.id, "right");
      A.moveBlock(c2.id, c1.id, "after");
      for (const id of [...more.map((m) => m.id), ds.id, fin.id].reverse()) A.moveBlock(id, l1.id, "after");
      out[name] = Array.from((await pdf.compilePage(p.id, pdf.DEFAULT_PDF_OPTIONS)).pdf);
    }
    return out;
  });
  const { execFileSync } = await import("node:child_process");
  const where = (name) => {
    writeFileSync(`${OUT}/paginacion-${name}.pdf`, Buffer.from(rows[name]));
    const n = Number(/Pages:\s+(\d+)/.exec(execFileSync("pdfinfo", [`${OUT}/paginacion-${name}.pdf`], { encoding: "utf8" }))[1]);
    const at = {};
    for (let pg = 1; pg <= n; pg++) {
      const txt = execFileSync("pdftotext", ["-f", String(pg), "-l", String(pg), `${OUT}/paginacion-${name}.pdf`, "-"], { encoding: "utf8" });
      for (const k of ["IZQ-INICIO", "IZQ-FIN", "DER-1", "DER-2"]) if (txt.includes(k)) at[k] = pg;
    }
    return at;
  };
  const b = where("borde");
  check("una fila de columnas que no cabe pasa entera a la página siguiente", new Set(Object.values(b)).size === 1 && b["IZQ-INICIO"] === 2, JSON.stringify(b));
  const t2 = where("alta");
  check("una fila más alta que una página se reparte", t2["IZQ-INICIO"] === 1 && t2["IZQ-FIN"] > 1, JSON.stringify(t2));
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/columnas-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
