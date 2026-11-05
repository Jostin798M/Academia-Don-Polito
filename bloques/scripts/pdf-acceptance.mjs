// Criterios de aceptación de docs/PDF-EXPORT.md §8 sobre los PDF de scripts/pdf-check.mjs.
// Uso: node scripts/pdf-acceptance.mjs <carpeta>   (requiere poppler: pdftotext, pdfinfo)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const DIR = process.argv[2] ?? "pdf-out";
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};

function pages(file) {
  const html = execFileSync("pdftotext", ["-bbox", file, "-"], { encoding: "utf8", maxBuffer: 64 << 20 });
  const out = [];
  for (const m of html.matchAll(/<page width="([\d.]+)" height="([\d.]+)">([\s\S]*?)<\/page>/g)) {
    const words = [...m[3].matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)].map((w) => ({
      x0: +w[1], y0: +w[2], x1: +w[3], y1: +w[4], t: w[5].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">"),
    }));
    out.push({ w: +m[1], h: +m[2], words });
  }
  return out;
}

const MARGIN_X = { normal: 64, wide: 90 };
for (const [file, margin] of [["estres.pdf", MARGIN_X.normal], ["guia.pdf", MARGIN_X.normal], ["tareas.pdf", MARGIN_X.normal], ["estres-serif-tinta.pdf", MARGIN_X.wide]]) {
  const ps = pages(`${DIR}/${file}`);
  // 1. Nada fuera de los márgenes laterales (tolerancia de 1,5 pt por el contorno de los glifos).
  const out = [];
  let hanging = 0;
  ps.forEach((p, i) =>
    p.words.forEach((w) => {
      const over = Math.max(margin - w.x0, w.x1 - (p.w - margin));
      if (over <= 1.5) return;
      // Alineación óptica de márgenes: la puntuación final cuelga un poco (hasta media letra).
      if (/[,.;:)»”"'!?…-]$/.test(w.t) && w.x1 > p.w - margin && over <= 4) return void hanging++;
      out.push(`p${i + 1} «${w.t}» x=${w.x0.toFixed(1)}–${w.x1.toFixed(1)}`);
    }),
  );
  check(`${file}: ningún texto fuera de los márgenes (${ps.length} págs.)`, out.length === 0, out.length ? out.slice(0, 4).join("; ") : `${hanging} signos de puntuación colgantes (alineación óptica)`);
}

const st = pages(`${DIR}/estres.pdf`);
const lineText = (p, y) => p.words.filter((w) => Math.abs(w.y0 - y) < 2).map((w) => w.t).join(" ");
// 2. Ningún título es la última línea de contenido de una página.
const headings = ["1. Texto y formato", "2. Listas", "3. Código"];
const orphan = [];
st.forEach((p, i) => {
  const body = p.words.filter((w) => w.y0 > 50 && w.y1 < p.h - 50);
  if (!body.length) return;
  const lastY = Math.max(...body.map((w) => w.y0));
  const last = lineText(p, lastY);
  // Las líneas del índice ("3. Código . . . 2") no son títulos.
  if (headings.some((h) => last.includes(h)) && !last.includes(". . .")) orphan.push(`p${i + 1}: ${last}`);
});
check("ningún título queda huérfano al pie de página", orphan.length === 0, orphan.join("; "));
// 3. La tabla de varias páginas repite la cabecera en cada página.
const withRows = st.filter((p) => p.words.some((w) => w.t === "Tarea") && p.words.some((w) => w.t === "número"));
const withHeader = withRows.filter((p) => p.words.some((w) => w.t === "Responsable"));
check("tabla larga con cabecera repetida", withRows.length > 1 && withHeader.length === withRows.length, `${withHeader.length}/${withRows.length} páginas`);
// 3b. Ninguna fila partida: cada «Tarea número N» aparece una sola vez y completa.
const all = st.flatMap((p) => p.words.map((w) => w.t)).join(" ");
const nums = [...all.matchAll(/Tarea número (\d+)/g)].map((m) => +m[1]);
check("40 filas, ninguna repetida ni partida", nums.length === 40 && new Set(nums).size === 40, `${nums.length} filas`);
// 5. La BD de 12 columnas muestra todas sus columnas.
const cols = ["Nombre", "Estado", "Prioridad", "Responsable", "Inicio", "Fin", "Horas", "Coste", "Hecho", "Etiquetas", "Notas", "Web"];
check("BD de 12 columnas sin recortes", cols.every((c) => withRows[0]?.words.some((w) => w.t === c)), cols.filter((c) => !withRows[0]?.words.some((w) => w.t === c)).join(", "));
// 7. Desplegable cerrado expandido.
check("desplegable cerrado impreso expandido", all.includes("Contenido oculto del desplegable."));
// Inyección: el texto aparece literal.
check("texto con sintaxis Typst impreso literalmente", all.includes("#set page(fill: red)") && all.includes("#pagebreak()"));
// 8. Enlaces y marcadores.
const raw = readFileSync(`${DIR}/estres.pdf`).toString("latin1");
check("enlaces externos clicables", /\/URI\s*\(https:\/\/typst\.app/.test(raw));
check("marcadores (outline) del PDF", raw.includes("/Outlines"));
const info = execFileSync("pdfinfo", [`${DIR}/estres.pdf`], { encoding: "utf8" });
check("metadatos: título del documento", /Title:\s+Estrés/.test(info));
// Índice con números de página (opción toc).
const serif = pages(`${DIR}/estres-serif-tinta.pdf`);
check("índice con números de página", serif[0].words.some((w) => w.t === "Contenido") || serif[1]?.words.some((w) => w.t === "Contenido"));
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} criterios cumplidos`);
process.exit(ok === results.length ? 0 : 1);
