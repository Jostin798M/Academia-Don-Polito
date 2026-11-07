// Genera los formularios del primer y segundo parcial: cada función y método, con qué datos se usa, qué hace, un ejemplo con su salida real
// y si cambia el dato original. Uso: PYTHON=ruta node pdf/generar-formulario.mjs   (con numpy y pandas)
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MARCA, MATERIA, css, esc, imprimir } from "./comun.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..");

function leer(archivo) {
  const secciones = [];
  const lineas = readFileSync(join(AQUI, "formulario", archivo), "utf8").split("\n");
  let previo = "";
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    if (!l.trim()) continue;
    if (l.startsWith("## ")) secciones.push({ titulo: l.slice(3), filas: [] });
    else if (l.startsWith("@pre ")) previo = l.slice(5).replace(/; /g, "\n");
    else {
      let [nombre, tipos, hace, ejemplo, cambia] = l.split(" ¦ ");
      // Un ejemplo con def ocupa dos líneas: la definición y el print.
      if (cambia === undefined) {
        const [a, b] = lineas[++i].split(" ¦ ");
        ejemplo = `${ejemplo}\n${a}`;
        cambia = b;
      }
      if (!nombre || !tipos || !hace || !ejemplo || !cambia) throw new Error(`Fila incompleta: ${l}`);
      secciones.at(-1).filas.push({ nombre, tipos, hace, ejemplo: ejemplo.replace(/; /g, "\n"), cambia, previo });
    }
  }
  return secciones;
}

function ejecutar(filas) {
  const cwd = mkdtempSync(join(tmpdir(), "formulario-"));
  const datos = join(RAIZ, "fuente", "extras", "datos");
  for (const f of readdirSync(datos)) cpSync(join(datos, f), join(cwd, f));
  const r = spawnSync(process.env.PYTHON ?? "python3", ["-I", join(AQUI, "ejecutar-lote.py")], {
    input: JSON.stringify(filas.map((f) => ({ codigo: f.ejemplo.startsWith("#") ? "" : f.ejemplo, previo: f.previo }))), encoding: "utf8", cwd, maxBuffer: 1 << 24,
  });
  rmSync(cwd, { recursive: true, force: true });
  if (r.status !== 0) throw new Error(r.stderr || String(r.error));
  return JSON.parse(r.stdout);
}

const claseCambio = (c) => (/^Sí/.test(c) ? "si" : /^No\b/.test(c) && !/salvo/.test(c) ? "no" : "depende");

for (const [archivo, nombre, parcial] of [["primer-parcial.txt", "Formulario Primer Parcial", "Primer parcial"], ["segundo-parcial.txt", "Formulario Segundo Parcial", "Segundo parcial"]]) {
  const secciones = leer(archivo);
  const todas = secciones.flatMap((s) => s.filas);
  ejecutar(todas).forEach((s, i) => (todas[i].salida = s));
  const previos = [...new Set(todas.map((f) => f.previo).filter(Boolean))];
  const tablas = secciones.map((s) => `<h2>${esc(s.titulo)}</h2><table><thead><tr><th>Función o método</th><th>Se usa con</th><th>Qué hace</th><th>Ejemplo y resultado</th><th>¿Cambia el original?</th></tr></thead><tbody>${s.filas.map((f) => `<tr><td><code>${esc(f.nombre)}</code></td><td>${esc(f.tipos)}</td><td>${esc(f.hace)}</td><td class="ej"><pre>${esc(f.ejemplo.replace(/^#/, ""))}</pre>${f.salida ? `<pre class="res">${esc(f.salida)}</pre>` : ""}</td><td class="c-${claseCambio(f.cambia)}">${esc(f.cambia)}</td></tr>`).join("")}</tbody></table>`).join("");
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${nombre}</title><meta name="author" content="${MARCA}"><style>${css("#123a8f", "#0e7490")}
@page { size: A4 landscape; }
body { font-size: 8.6pt; }
h2 { margin: 14px 0 5px; font-size: 11.5pt; break-after: avoid; }
table { width: 100%; border-collapse: collapse; table-layout: fixed; }
th { background: #eaf0fa; text-align: left; font-size: 8pt; }
th, td { border: 1px solid #d7dde8; padding: 4px 6px; vertical-align: top; overflow-wrap: anywhere; }
th:nth-child(1) { width: 17%; } th:nth-child(2) { width: 12%; } th:nth-child(3) { width: 26%; } th:nth-child(4) { width: 33%; } th:nth-child(5) { width: 12%; }
tr { break-inside: avoid; }
td code { background: none; padding: 0; font-weight: 600; font-size: 8.2pt; }
td pre { margin: 0; white-space: pre-wrap; font-size: 7.7pt; background: none; padding: 0; }
td pre.res { margin-top: 3px; padding-top: 3px; border-top: 1px dashed #c4cede; color: #0b5d3b; }
.c-si { color: #a11d12; font-weight: 700; } .c-no { color: #0b5d3b; } .c-depende { color: #8a5a00; font-weight: 600; }
.nota { margin: 10px 0 0; }
</style></head><body>
<header class="portada"><div class="marca">${MARCA}</div><div class="materia">${MATERIA} · ${parcial}</div><h1>${nombre}</h1></header>
<p class="nota">Cada resultado en verde salió de ejecutar el ejemplo. Regla práctica: si un método <strong>devuelve</strong> algo nuevo, guárdalo en una variable; si <strong>cambia el original</strong>, devuelve <code>None</code> o el dato quitado, y no hace falta reasignar.${previos.length ? ` Los ejemplos parten de estos datos: <code>${previos.map((p) => esc(p.replace(/\n/g, "; "))).join("</code> · <code>")}</code>.` : ""}</p>
${tablas}
</body></html>`;
  await imprimir(html, join(RAIZ, "pdfs", `${nombre}.pdf`), nombre, { landscape: true });
  console.log(`${nombre}: ${todas.length} funciones y métodos comprobados.`);
}
