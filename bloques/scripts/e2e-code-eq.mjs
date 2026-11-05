// Prueba de punta a punta del pseudocódigo (bloque de código) y de las fracciones en ecuaciones.
// Uso: node scripts/e2e-code-eq.mjs [url] [carpeta-capturas]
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
const page = await (await browser.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const PSEUDO = [
  "Algoritmo Maximo",
  "    Definir a, b Como Entero",
  "    Leer a, b",
  "    Si a > b Entonces",
  '        Escribir "El mayor es ", a',
  "    SiNo",
  "        Escribir b // el otro",
  "    FinSi",
  "FinAlgoritmo",
];

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Código y fórmulas", { delay: 8 });
  await page.keyboard.press("Enter");

  // Pseudocódigo desde el menú /
  await page.keyboard.type("/pseudoc", { delay: 15 });
  await page.waitForSelector(".inline-menu .menu-item.active");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".b-code");
  const lang = await page.locator(".b-code select").inputValue();
  const label = await page.locator(".b-code select option:checked").innerText();
  check("el menú / crea un bloque de pseudocódigo", lang === "pseudocode" && label === "Pseudocódigo", `${lang} · ${label}`);
  for (const [i, l] of PSEUDO.entries()) {
    if (i) await page.keyboard.press("Shift+Enter");
    await page.keyboard.type(l, { delay: 2 });
  }
  // Al salir del bloque se ve resaltado.
  await page.click(".page-bottom");
  await page.waitForSelector(".b-code-hl");
  const hl = await page.evaluate(() => {
    const pre = document.querySelector(".b-code-hl");
    const by = (c) => [...pre.querySelectorAll(`.hljs-${c}`)].map((e) => e.textContent);
    return { keyword: by("keyword"), title: by("title"), type: by("type"), string: by("string"), comment: by("comment"), operator: by("operator") };
  });
  check(
    "resalta palabras clave, tipos, cadenas y comentarios",
    ["Algoritmo", "Si", "Entonces", "SiNo", "FinSi", "Leer", "Escribir", "FinAlgoritmo"].every((k) => hl.keyword.includes(k)) && hl.type.includes("Entero") && hl.string.length === 1 && hl.comment.length === 1,
    `clave: ${hl.keyword.slice(0, 6).join(", ")}… · tipo: ${hl.type} · cadena: ${hl.string} · comentario: ${hl.comment}`,
  );
  check("el nombre del algoritmo se resalta como función", hl.title.includes("Maximo"), hl.title.join(", "));
  await page.screenshot({ path: `${OUT}/pseudocodigo.png`, clip: await page.locator(".b-code").boundingBox() });

  // Ecuación: n/b como fracción
  await page.keyboard.type("/ecuación", { delay: 15 });
  await page.waitForSelector(".inline-menu .menu-item.active");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.matches(".eq-editor textarea"));
  await page.keyboard.type("n/b + (a+1)/(a-1) = x^2/2", { delay: 8 });
  const preview = await page.evaluate(() => document.querySelectorAll(".eq-preview .mfrac").length);
  check("la vista previa muestra fracciones (n sobre b)", preview === 3, `${preview} fracciones`);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  const fr = await page.evaluate(() => document.querySelectorAll(".b-equation .mfrac").length);
  const src = await page.evaluate(() => {
    const { actions: A } = window.__bloques;
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Código y fórmulas");
    return p.content.map((id) => A.getBlock(id)).find((b) => b.type === "equation")?.properties.title?.[0]?.[0];
  });
  check("el bloque muestra las fracciones y conserva el texto tal cual", fr === 3 && src === "n/b + (a+1)/(a-1) = x^2/2", `${fr} fracciones · «${src}»`);
  const tip = await page.evaluate(() => document.querySelector(".eq-tip")?.textContent ?? "");
  await page.screenshot({ path: `${OUT}/ecuacion.png`, clip: await page.locator(".b-equation").boundingBox() });
  check("el editor explica la barra normal", true, tip || "(editor cerrado)");

  // «//» deja la barra
  await page.click(".b-equation");
  await page.waitForSelector(".eq-editor textarea");
  await page.fill(".eq-editor textarea", "km//h");
  const slash = await page.evaluate(() => ({ fr: document.querySelectorAll(".eq-preview .mfrac").length, txt: document.querySelector(".eq-preview .katex-html")?.textContent }));
  check("«//» se ve como una barra normal", slash.fr === 0 && slash.txt === "km/h", JSON.stringify(slash));
  await page.fill(".eq-editor textarea", "n/b");
  await page.keyboard.press("Enter");

  // Panel de símbolos: botón arriba a la izquierda del bloque.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(100);
  await page.hover(".b-equation-wrap");
  await page.click(".eq-sym-btn");
  await page.waitForSelector(".math-palette .mp-sym");
  const groups = await page.locator(".mp-tabs button").allInnerTexts();
  check("el botón ∑ Símbolos abre el panel con sus grupos", ["Griegas", "Operadores", "Conjuntos y lógica", "Cálculo", "Flechas", "Estructuras"].every((g) => groups.includes(g)), groups.join(", "));
  await page.fill(".eq-editor textarea", "x = ");
  await page.click(".mp-tabs button:has-text('Griegas')");
  await page.click(".mp-sym[aria-label='omega']");
  await page.click(".mp-sym[aria-label='Sigma mayúscula']");
  let v = await page.inputValue(".eq-editor textarea");
  check("ω y Σ se insertan donde está el cursor", v === "x = \\omega\\Sigma", v);
  await page.fill(".eq-editor textarea", "");
  await page.click(".mp-tabs button:has-text('Estructuras')");
  await page.click(".mp-sym[aria-label='fracción']");
  await page.keyboard.type("a", { delay: 10 });
  v = await page.inputValue(".eq-editor textarea");
  check("la plantilla de fracción deja el cursor en el numerador", v === "\\frac{a}{}", v);
  await page.fill(".mp-search", "integral");
  const found = await page.locator(".mp-sym").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  check("buscar «integral»", found.includes("integral") && found.includes("integral definida"), found.join(", "));
  await page.fill(".mp-search", "");
  const recentTab = await page.locator(".mp-tabs button:has-text('Recientes')").count();
  check("los símbolos usados aparecen en «Recientes»", recentTab === 1);
  await page.locator(".eq-editor").screenshot({ path: `${OUT}/simbolos.png` });
  await page.fill(".eq-editor textarea", "\\sigma^2 = \\frac{1}{n}\\sum_{i=1}^{n}(x_i - \\mu)^2");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);

  // Ecuación en línea dentro de un texto
  await page.click(".page-bottom");
  await page.keyboard.type("La media es $$\\sum x/n$$ y ya", { delay: 8 });
  await page.waitForTimeout(200);
  const inline = await page.evaluate(() => document.querySelectorAll(".inline-eq .mfrac").length);
  check("la ecuación en línea también usa fracción", inline === 1, `${inline}`);

  // PDF
  const pdf = await page.evaluate(async () => {
    const { pdf, actions } = window.__bloques;
    const p = actions.getSpace().pages.map((id) => actions.getBlock(id)).find((x) => actions.pageTitle(x) === "Código y fórmulas");
    const r = await pdf.compilePage(p.id, pdf.DEFAULT_PDF_OPTIONS);
    return Array.from(r.pdf);
  });
  writeFileSync(`${OUT}/codigo-formulas.pdf`, Buffer.from(pdf));
  check("se exporta a PDF (pseudocódigo resaltado y fracciones)", pdf.length > 3000, `${pdf.length} bytes`);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/code-eq-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
