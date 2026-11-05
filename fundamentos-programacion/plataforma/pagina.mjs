// Lo que se añade a la página compilada y el material del profesor. Lo usan el servidor local y el empaquetado para Vercel.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ESTILO } from "../estilo.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const maquetar = () => readFileSync(join(RAIZ, "maquetar.js"), "utf8");
const paginas = () => readdirSync(join(RAIZ, "paginas")).filter((f) => f.endsWith(".md")).sort().map((f) => [f, readFileSync(join(RAIZ, "paginas", f), "utf8")]);

/** Lo entrega la API solo al profesor. Nada del material viaja dentro de la página. */
export function materialDelProfesor() {
  const lista = paginas();
  return { version: createHash("sha256").update(JSON.stringify([lista, ESTILO, maquetar()])).digest("hex").slice(0, 16), paginas: lista, estilo: ESTILO };
}

export function scriptsDeLaPagina() {
  const cabeza = `(() => {
  const r = document.documentElement;
  r.setAttribute("data-marca", "");
  try {
    const t = JSON.parse(localStorage.getItem("bloques:theme") ?? "null");
    if (t === "light" || t === "dark") r.dataset.theme = t;
  } catch {}
})();`;
  const material = `${maquetar()}\nwindow.__maquetarInicio = maquetarInicio;`;
  return { cabeza, material };
}

export const conMarca = (html) => html
  .replace("<title>Bloques</title>", "<title>Academia Don Polito</title>")
  .replace('content="#191919"', 'content="#092B60"')
  .replace(/<link rel="icon" type="image\/svg\+xml" href="[^"]*" \/>/, '<link rel="icon" type="image/png" href="/materia/marca/favicon.png" />')
  // Al instalarla en el teléfono se llama como la academia y lleva su logo.
  .replace(/<link rel="manifest" href="[^"]*" \/>/, '<link rel="manifest" href="/materia/marca/app.webmanifest" /><link rel="apple-touch-icon" href="/materia/marca/app-180.png" /><meta name="apple-mobile-web-app-capable" content="yes" /><meta name="apple-mobile-web-app-title" content="Don Polito" />');
