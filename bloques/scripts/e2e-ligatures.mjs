// Ligaduras: «->» → «→» al escribir en un bloque de texto, y ligaduras de la fuente en el código.
// Uso: node scripts/e2e-ligatures.mjs [url] [carpeta-capturas]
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

const blocks = () =>
  page.evaluate(() => {
    const { actions: A } = window.__bloques;
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Ligaduras");
    return p.content.map((id) => A.getBlock(id)).filter((b) => b.alive).map((b) => ({ type: b.type, text: (b.properties.title ?? []).map((s) => s[0]).join("") }));
  });
const last = async () => (await blocks()).at(-1);

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Ligaduras", { delay: 8 });
  await page.keyboard.press("Enter");

  // Todas las sustituciones, escritas con el teclado.
  await page.keyboard.type("a -> b <- c => d <= e >= f != g -- h (c) (TM) (r) x <-> y", { delay: 15 });
  await page.waitForTimeout(100);
  let t = (await last()).text;
  check("se convierten al escribir", t === "a → b ← c ⇒ d ≤ e ≥ f ≠ g — h © ™ ® x ↔ y", t);

  // Las nuevas: flechas largas, igualdades y equivalencias.
  await page.keyboard.press("Enter");
  await page.keyboard.type("p --> q <-- r <--> s == t === u !== v ==> w <== x <==> y <=> z", { delay: 15 });
  await page.waitForTimeout(100);
  t = (await last()).text;
  check("flechas largas e igualdades", t === "p ⟶ q ⟵ r ⟷ s ⩵ t ≡ u ≢ v ⟹ w ⟸ x ⟺ y ⇔ z", t);
  // Tamaño: las flechas y símbolos usan «Bloques Symbols» (de Inter), no los diminutos del sistema.
  const sizes = await page.evaluate(() => {
    const row = [...document.querySelectorAll(".page-content .editable")].find((e) => e.textContent.startsWith("p ⟶"));
    const node = row.firstChild;
    const em = parseFloat(getComputedStyle(row).fontSize);
    const w = (ch) => {
      const i = node.textContent.indexOf(ch);
      const r = document.createRange();
      r.setStart(node, i);
      r.setEnd(node, i + 1);
      return +(r.getBoundingClientRect().width / em).toFixed(2);
    };
    return { "⟶": w("⟶"), "⟷": w("⟷"), "≡": w("≡"), "⩵": w("⩵"), "⇔": w("⇔"), loaded: document.fonts.check('16px "Bloques Symbols"', "⟶") };
  });
  check("los símbolos se ven a buen tamaño (ancho en em)", sizes.loaded && sizes["⟶"] >= 1.2 && sizes["⇔"] >= 0.8 && sizes["≡"] >= 0.55 && sizes["⩵"] >= 0.9, JSON.stringify(sizes));
  await page.screenshot({ path: `${OUT}/ligaduras-texto.png`, clip: await page.locator(".page-content").boundingBox() });
  await page.keyboard.press("Enter");
  await page.keyboard.type("larga <-->", { delay: 15 });
  await page.keyboard.press("Backspace");
  t = (await last()).text;
  check("Retroceso devuelve lo escrito, también en las largas", t === "larga <-->", t);

  // Retroceso justo después deshace la ligadura.
  await page.keyboard.press("Enter");
  await page.keyboard.type("flecha ->", { delay: 15 });
  await page.keyboard.press("Backspace");
  await page.keyboard.type(" literal", { delay: 10 });
  t = (await last()).text;
  check("Retroceso justo después devuelve «->»", t === "flecha -> literal", t);
  await page.keyboard.press("Backspace");
  t = (await last()).text;
  check("un segundo Retroceso borra normalmente", t === "flecha -> litera", t);

  // «---» al principio sigue siendo un divisor.
  await page.keyboard.press("Enter");
  await page.keyboard.type("---", { delay: 20 });
  await page.waitForTimeout(100);
  const types = (await blocks()).map((b) => b.type);
  check("«---» sigue creando un divisor", types.includes("divider"), types.join(" "));

  // Bloque de código: el texto no cambia y la fuente usa ligaduras.
  await page.keyboard.type("```", { delay: 20 });
  await page.keyboard.press(" ");
  await page.waitForSelector(".b-code");
  await page.keyboard.type("if (a != b && x >= 0) { y = f(x) -> z; } // a => b", { delay: 4 });
  await page.waitForTimeout(100);
  const code = await last();
  const style = await page.evaluate(() => {
    const el = document.querySelector(".b-code .b-code-text");
    const cs = getComputedStyle(el);
    return { font: cs.fontFamily.split(",")[0], lig: cs.fontVariantLigatures, feat: cs.fontFeatureSettings, loaded: document.fonts.check('14px "JetBrains Mono"') };
  });
  check("en el código el texto queda tal cual", code.type === "code" && code.text === "if (a != b && x >= 0) { y = f(x) -> z; } // a => b", code.text);
  const reshaped = await page.evaluate(() => document.querySelector(".b-code .b-code-text").dataset.reshape !== undefined);
  check("al escribir se recomponen las ligaduras (arreglo para Chromium)", reshaped);
  check("el código usa JetBrains Mono con ligaduras", style.font.includes("JetBrains Mono") && /contextual/.test(style.lig) && /calt/.test(style.feat) && style.loaded, JSON.stringify(style));
  await page.click(".page-bottom");
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/codigo-ligaduras.png`, clip: await page.locator(".b-code").boundingBox() });

  // Ajustes: desactivar ambas.
  await page.evaluate(() => document.activeElement?.blur());
  await page.click("text=Ajustes");
  await page.waitForSelector(".settings");
  await page.click(".setting-row:has-text('Ligaduras al escribir') .switch");
  await page.click(".setting-row:has-text('Ligaduras en el código') .switch");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  const off = await page.evaluate(() => document.documentElement.classList.contains("no-code-ligatures") && getComputedStyle(document.querySelector(".b-code-text")).fontVariantLigatures === "none");
  check("en Ajustes se desactivan las del código", off);
  await page.click(".page-bottom");
  await page.keyboard.type("sin -> cambio", { delay: 15 });
  t = (await last()).text;
  check("y las de texto", t === "sin -> cambio", t);
  await page.reload();
  await page.waitForSelector(".b-code");
  const kept = await page.evaluate(() => document.documentElement.classList.contains("no-code-ligatures"));
  check("la preferencia se recuerda al recargar", kept);
  // Volver a activarlas para no afectar a otras pruebas.
  await page.click("text=Ajustes");
  await page.click(".setting-row:has-text('Ligaduras al escribir') .switch");
  await page.click(".setting-row:has-text('Ligaduras en el código') .switch");
  await page.keyboard.press("Escape");

  // PDF
  const pdf = await page.evaluate(async () => {
    const { pdf, actions } = window.__bloques;
    const p = actions.getSpace().pages.map((id) => actions.getBlock(id)).find((x) => actions.pageTitle(x) === "Ligaduras");
    return Array.from((await pdf.compilePage(p.id, pdf.DEFAULT_PDF_OPTIONS)).pdf);
  });
  writeFileSync(`${OUT}/ligaduras.pdf`, Buffer.from(pdf));
  check("se exporta a PDF", pdf.length > 3000, `${pdf.length} bytes`);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/ligaduras-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
