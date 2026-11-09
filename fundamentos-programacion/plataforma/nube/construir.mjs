// Empaqueta la plataforma para Vercel en .vercel/output. Uso: node plataforma/nube/construir.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { conMarca, materialDelProfesor, scriptsDeLaPagina } from "../pagina.mjs";
import { cabeceras } from "../seguridad.mjs";
import { MATERIAS } from "../materias.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..", "..");
const BLOQUES = join(RAIZ, "..", "bloques");
const PRIVADO = join(RAIZ, "plataforma", "profesor");
const PUBLICO = join(RAIZ, "plataforma", "publico");
const SALIDA = join(RAIZ, ".vercel", "output");
const ESTATICO = join(SALIDA, "static");
const FUNCION = join(SALIDA, "functions", "app.func");

rmSync(SALIDA, { recursive: true, force: true });
mkdirSync(FUNCION, { recursive: true });
const { build } = await import(pathToFileURL(join(BLOQUES, "node_modules/vite/dist/node/index.js")).href);
await build({ root: BLOQUES, configFile: join(BLOQUES, "vite.config.ts"), base: "/", logLevel: "warn", build: { outDir: ESTATICO, emptyOutDir: true } });

// La página: con sus scripts y sus huellas para la política de seguridad.
const { cabeza, material } = scriptsDeLaPagina();
const html = conMarca(readFileSync(join(ESTATICO, "index.html"), "utf8"))
  .replace("<head>", () => `<head><script>${cabeza}</script>`)
  .replace("</body>", () => `<script>${material}</script></body>`);
const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter(Boolean).map((t) => createHash("sha256").update(t).digest("base64"));
rmSync(join(ESTATICO, "index.html"));
writeFileSync(join(FUNCION, "pagina.html"), html);
writeFileSync(join(FUNCION, "pagina.json"), JSON.stringify({ hashes }));
writeFileSync(join(FUNCION, "material.json"), JSON.stringify(materialDelProfesor()));

// El código y el material protegido viajan solo dentro de la función.
for (const f of ["rutas.mjs", "seguridad.mjs", "materias.mjs"]) copyFileSync(join(RAIZ, "plataforma", f), join(FUNCION, f));
// Las reglas de contraseña se comparten con la pantalla: aquí van sin tipos y junto a la API.
const IMPORTE = "../../bloques/src/ui/plataforma/reglasClave.ts";
const api = readFileSync(join(RAIZ, "plataforma", "api.mjs"), "utf8");
if (!api.includes(IMPORTE)) throw new Error("Cambió el importe de las reglas de contraseña");
const IMPORTE_EXAMENES = "../../bloques/src/ui/plataforma/examenes.ts";
if (!api.includes(IMPORTE_EXAMENES)) throw new Error("Cambió el importe de las reglas de exámenes");
writeFileSync(join(FUNCION, "api.mjs"), api.replace(IMPORTE, "./reglasClave.mjs").replace(IMPORTE_EXAMENES, "./examenes.mjs"));
writeFileSync(join(FUNCION, "examenes.mjs"), stripTypeScriptTypes(readFileSync(join(BLOQUES, "src/ui/plataforma/examenes.ts"), "utf8")));
writeFileSync(join(FUNCION, "reglasClave.mjs"), stripTypeScriptTypes(readFileSync(join(BLOQUES, "src/ui/plataforma/reglasClave.ts"), "utf8")));
for (const f of ["almacen.mjs", "funcion.mjs"]) copyFileSync(join(AQUI, f), join(FUNCION, f));
copyFileSync(join(PRIVADO, "nube-ca.pem"), join(FUNCION, "ca.pem"));
mkdirSync(join(FUNCION, "profesor"));
for (const f of ["soluciones.json", "banco.json"]) copyFileSync(join(PRIVADO, f), join(FUNCION, "profesor", f));
// El banco de preguntas de cada otra materia va en su carpeta.
for (const m of Object.values(MATERIAS).filter((x) => x.privado)) {
  mkdirSync(join(FUNCION, "profesor", m.privado), { recursive: true });
  for (const f of ["soluciones.json", "banco.json"]) if (existsSync(join(PRIVADO, m.privado, f))) copyFileSync(join(PRIVADO, m.privado, f), join(FUNCION, "profesor", m.privado, f));
}
cpSync(PUBLICO, join(FUNCION, "publico"), { recursive: true, filter: (o) => !o.includes(`${join(PUBLICO, "marca")}`) });
// Las imágenes de la marca son públicas y se sirven como archivos.
mkdirSync(join(ESTATICO, "materia"), { recursive: true });
cpSync(join(PUBLICO, "marca"), join(ESTATICO, "materia", "marca"), { recursive: true });

writeFileSync(join(FUNCION, "package.json"), JSON.stringify({ type: "module", private: true }));
execFileSync("npm", ["install", "pg@8", "--omit=dev", "--no-package-lock", "--no-audit", "--no-fund", "--silent"], { cwd: FUNCION, stdio: "inherit" });
writeFileSync(join(FUNCION, ".vc-config.json"), JSON.stringify({ runtime: "nodejs24.x", handler: "funcion.mjs", launcherType: "Nodejs", maxDuration: 30, regions: ["iad1"] }));

// Solo el worker del compilador de PDF puede evaluar código.
const activos = join(ESTATICO, "assets");
const workers = readdirSync(activos).filter((f) => /^worker-.*\.js$/.test(f) && readFileSync(join(activos, f), "utf8").includes("typst"));
const encabezados = (o) => Object.fromEntries(Object.entries(cabeceras({ produccion: true, hashes, ...o })));
writeFileSync(join(SALIDA, "config.json"), JSON.stringify({
  version: 3,
  routes: [
    { src: "^/assets/(.*)$", headers: { "Cache-Control": "public, max-age=31536000, immutable" }, continue: true },
    { src: "^/materia/marca/(.*)$", headers: { "Cache-Control": "public, max-age=604800, stale-while-revalidate=2592000" }, continue: true },
    { src: "^/(.*)$", headers: encabezados({}), continue: true },
    ...workers.map((w) => ({ src: `^/assets/${w.replace(/[.]/g, "\\.")}$`, headers: encabezados({ motorPdf: true }), continue: true })),
    { handle: "filesystem" },
    { src: "^/(.*)$", dest: "/app?__ruta=/$1" },
  ],
}));
console.log("Listo:", workers.length, "worker de PDF;", hashes.length, "scripts en la página.");
