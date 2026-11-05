// Imprime a PDF los HTML generados por convertir.py. Uso: node imprimir.mjs entrada.html salida.pdf
import { createRequire } from "node:module";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const AQUI = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(join(AQUI, "..", "..", "..", "bloques", "package.json"))("playwright-core");
const [entrada, salida] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/brave", headless: true });
const p = await b.newPage();
await p.goto(`file://${resolve(entrada)}`);
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: salida, preferCSSPageSize: true, printBackground: true });
await b.close();
