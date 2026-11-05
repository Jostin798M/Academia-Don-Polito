// Exporta la página «Presupuesto» (hoja + gráficos) a PDF para inspeccionarla.
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
const URL = process.argv[2] ?? "http://localhost:5173/";
const OUT = process.argv[3] ?? "presupuesto.pdf";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const p = await b.newPage();
const errs = [];
p.on("pageerror", (e) => errs.push(e.message));
await p.goto(URL);
await p.waitForFunction(() => window.__bloques?.pdf);
const r = await p.evaluate(async () => {
  const { pdf, actions } = window.__bloques;
  const page = actions.getSpace().pages.map((id) => actions.getBlock(id)).find((x) => actions.pageTitle(x) === "Presupuesto");
  try {
    const res = await pdf.compilePage(page.id, pdf.DEFAULT_PDF_OPTIONS);
    let s = "";
    for (let i = 0; i < res.pdf.length; i += 0x8000) s += String.fromCharCode(...res.pdf.subarray(i, i + 0x8000));
    return { b64: btoa(s), ms: res.ms };
  } catch (e) {
    return { err: String(e?.message ?? e) };
  }
});
if (r.err) console.log("ERROR", r.err.slice(0, 1500));
else {
  writeFileSync(OUT, Buffer.from(r.b64, "base64"));
  console.log(`PDF en ${Math.round(r.ms)} ms → ${OUT}`);
}
console.log(errs.length ? errs.join("\n") : "sin errores");
await b.close();
