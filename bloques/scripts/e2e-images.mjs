// Prueba de punta a punta de las imágenes: pegar, soltar, enlaces y errores.
// Uso: node scripts/e2e-images.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const URL = process.argv[2] ?? "http://localhost:5173/";
const ORIGIN = new globalThis.URL(URL).origin;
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
// El enlace roto de la prueba produce un 404 esperado.
page.on("console", (m) => m.type() === "error" && !/404|Failed to load resource/.test(m.text()) && errors.push(m.text()));

const images = () =>
  page.evaluate(() => {
    const { actions: A } = window.__bloques;
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Fotos");
    return p.content.map((id) => A.getBlock(id)).filter((b) => b.alive).map((b) => (b.type === "image" ? `img:${(b.format.display_source ?? "").slice(0, 22)}` : `${b.type}:${(b.properties.title ?? []).map((s) => s[0]).join("")}`));
  });

/** Crea en la página un PNG de w×h (con ruido si `noise`, para que pese) y lo deja en window.__file. */
const makePng = (w, h, noise = false) =>
  page.evaluate(
    async ({ w, h, noise }) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d");
      if (noise) {
        const d = g.createImageData(w, h);
        for (let i = 0; i < d.data.length; i++) d.data[i] = (Math.random() * 255) | 0;
        g.putImageData(d, 0, 0);
      } else {
        g.fillStyle = "#2383e2";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#fff";
        g.fillRect(w / 4, h / 4, w / 2, h / 2);
      }
      const blob = await new Promise((r) => c.toBlob(r, "image/png"));
      window.__file = new File([blob], "captura.png", { type: "image/png" });
      return blob.size;
    },
    { w, h, noise },
  );
/** Dispara un «pegar» con la imagen de window.__file (o un texto) sobre el elemento enfocado. */
const pasteFile = () =>
  page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(window.__file);
    (document.activeElement ?? document.body).dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
const pasteText = (text) =>
  page.evaluate((text) => {
    const dt = new DataTransfer();
    dt.setData("text/plain", text);
    (document.activeElement ?? document.body).dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  }, text);

try {
  await page.goto(URL);
  await page.waitForSelector(".sb-item");
  await page.click("text=Nueva página");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Fotos", { delay: 10 });
  await page.keyboard.press("Enter");
  await page.keyboard.type("Antes", { delay: 8 });
  await page.keyboard.press("Enter");

  // 1. Pegar una captura en un bloque vacío: lo convierte en imagen.
  await makePng(320, 200);
  await pasteFile();
  await page.waitForSelector(".b-image img");
  await page.waitForTimeout(200);
  let list = await images();
  check("pegar una captura en un bloque vacío crea una imagen", list[0] === "text:Antes" && list[1].startsWith("img:data:image/png"), list.join(" "));
  const shown = await page.evaluate(() => {
    const img = document.querySelector(".b-image img");
    return img.complete && img.naturalWidth;
  });
  check("la imagen pegada se muestra", shown === 320, `${shown}px de ancho`);
  check("queda un párrafo vacío debajo para seguir escribiendo", list[2] === "text:" && (await page.evaluate(() => document.activeElement?.classList.contains("editable"))), list.join(" "));

  // 2. Pegar en medio de un texto con contenido: la imagen va debajo y el texto no cambia.
  await page.keyboard.type("Texto", { delay: 8 });
  await pasteFile();
  await page.waitForTimeout(300);
  list = await images();
  check("pegar en un bloque con texto inserta la imagen debajo", list[2] === "text:Texto" && list[3]?.startsWith("img:data:"), list.join(" "));

  // 3. Pegar el enlace directo de una imagen.
  await page.keyboard.type("x", { delay: 8 });
  await page.keyboard.press("Backspace");
  await pasteText(`${ORIGIN}/icon-512.png`);
  await page.waitForTimeout(400);
  list = await images();
  check("pegar el enlace de una imagen la inserta", list.some((x) => x === `img:${ORIGIN}/icon-512.png`.slice(0, 26)), list.join(" "));
  // Pegar un enlace normal sigue pegando texto.
  await page.keyboard.type("Ver ", { delay: 8 });
  await pasteText("https://ejemplo.com/articulo");
  await page.waitForTimeout(150);
  list = await images();
  check("un enlace que no es imagen se pega como texto", list.at(-1) === "text:Ver https://ejemplo.com/articulo", list.at(-1));

  // 4. Bloque de imagen con enlace: válido, de página y roto.
  await page.keyboard.press("Enter");
  await page.keyboard.type("/imagen", { delay: 15 });
  await page.waitForSelector(".inline-menu .menu-item.active");
  await page.keyboard.press("Enter");
  await page.waitForSelector(".media-panel");
  await page.click(".media-panel .tabs button:has-text('Insertar enlace')");
  await page.fill(".media-panel input", `${ORIGIN}/`);
  await page.keyboard.press("Enter");
  await page.waitForSelector(".media-error", { timeout: 15000 });
  check("un enlace que no es una imagen muestra un aviso en lugar de insertarse", (await page.locator(".media-error").innerText()).includes("No se pudo cargar"));
  await page.fill(".media-panel input", `${ORIGIN}/icon-512.png`);
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !document.querySelector(".media-panel"));
  await page.waitForTimeout(300);
  const ok = await page.evaluate(() => [...document.querySelectorAll(".b-image img")].filter((i) => i.naturalWidth === 512).length);
  check("con un enlace válido se inserta y se ve", ok >= 2, `${ok} imágenes de 512 px`);

  // «Insertar de todos modos» con un enlace roto: el bloque explica el problema.
  await page.locator(".b-image-frame").last().hover();
  await page.locator(".b-image-tools button:has-text('Cambiar')").last().click();
  await page.waitForSelector(".media-panel");
  await page.click(".media-panel .tabs button:has-text('Insertar enlace')");
  await page.fill(".media-panel input", `${ORIGIN}/no-existe.png`);
  await page.keyboard.press("Enter");
  await page.waitForSelector(".media-error", { timeout: 15000 });
  await page.click(".media-error button:has-text('Insertar de todos modos')");
  await page.waitForSelector(".b-image-error", { timeout: 15000 });
  check("una imagen rota muestra un aviso con opciones", (await page.locator(".b-image-error").innerText()).includes("Cambiar imagen"));
  await page.screenshot({ path: `${OUT}/imagenes.png`, fullPage: true });

  // 5. Soltar un archivo sobre un bloque.
  await makePng(200, 120);
  await page.evaluate(() => {
    const row = [...document.querySelectorAll(".page-content .block-row")].find((r) => r.textContent === "Antes");
    const main = row.querySelector(".block-main").getBoundingClientRect();
    const dt = new DataTransfer();
    dt.items.add(window.__file);
    const at = { clientX: main.x + 40, clientY: main.y + main.height - 2, bubbles: true, cancelable: true, dataTransfer: dt };
    row.dispatchEvent(new DragEvent("dragover", at));
    row.dispatchEvent(new DragEvent("drop", at));
  });
  await page.waitForTimeout(400);
  list = await images();
  check("soltar una imagen sobre un bloque la inserta debajo", list[0] === "text:Antes" && list[1].startsWith("img:data:image/png"), list.slice(0, 3).join(" "));

  // 6. Pegar con un bloque seleccionado (sin texto enfocado).
  await page.evaluate(() => document.activeElement?.blur());
  await page.locator(".b-image img").first().click();
  await page.waitForTimeout(100);
  const before = (await images()).length;
  await pasteFile();
  await page.waitForTimeout(400);
  list = await images();
  check("pegar con un bloque seleccionado inserta la imagen tras él", list.length === before + 1 && list[2].startsWith("img:data:"), list.slice(0, 4).join(" "));

  // 7. Una captura grande se reduce antes de guardarse.
  const big = await makePng(3200, 2000, true);
  await page.evaluate(() => document.querySelector(".page-content .editable")?.focus());
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await pasteFile();
  await page.waitForTimeout(1500);
  const stored = await page.evaluate(() => {
    const { actions: A } = window.__bloques;
    const p = A.getSpace().pages.map((id) => A.getBlock(id)).find((x) => A.pageTitle(x) === "Fotos");
    const srcs = p.content.map((id) => A.getBlock(id)).filter((b) => b.type === "image").map((b) => b.format.display_source);
    const big = srcs.find((s) => s.startsWith("data:image/webp"));
    return big ? { kb: Math.round(big.length / 1024) } : null;
  });
  check("una captura grande se guarda reducida (WebP)", !!stored && stored.kb * 1024 < big, `${Math.round(big / 1024)} KB → ${stored?.kb} KB`);

  // 8. Persistencia
  await page.waitForTimeout(600);
  const count = (await images()).filter((x) => x.startsWith("img:")).length;
  await page.reload();
  await page.waitForSelector(".b-image img, .b-image-error");
  await page.waitForTimeout(300);
  const count2 = (await images()).filter((x) => x.startsWith("img:")).length;
  check("persistencia tras recargar", count === count2 && count >= 6, `${count2} imágenes`);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/imagenes-error.png` });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
