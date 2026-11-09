// Plataforma del curso.
//   node servidor.mjs                   Versión compilada en el puerto 5180, con los datos reales. Es la que se comparte por ngrok.
//   PRUEBAS=1 PUERTO=5181 node ...      Modo desarrollo con una cuenta ficticia y datos en memoria, para las pruebas E2E.
//   PRUEBAS=1 EN_LINEA=1 PUERTO=5181    Lo mismo, pero con la versión compilada.
// Primero: python construir.py si cambiaste la carpeta fuente.
import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import { crearApi } from "./plataforma/api.mjs";
import { conMarca, materialDelProfesor, scriptsDeLaPagina } from "./plataforma/pagina.mjs";
import { crearRutas, TIPOS } from "./plataforma/rutas.mjs";
import { leerMateriaPublicada } from "./plataforma/materias.mjs";
import { cabeceras, esWorkerPdf } from "./plataforma/seguridad.mjs";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createServer as crearHttp } from "node:http";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { gzip, gzipSync } from "node:zlib";

const AQUI = dirname(fileURLToPath(import.meta.url));
const BLOQUES = join(AQUI, "..", "bloques");
const PUERTO = Number(process.env.PUERTO ?? 5180);
const PRUEBAS = !!process.env.PRUEBAS;
const EN_LINEA = PRUEBAS ? !!process.env.EN_LINEA : !process.env.DESARROLLO;
const PRIVADO = process.env.PRIVADO ?? join(AQUI, "plataforma", "profesor");
// Cuenta del profesor: solo una huella de la contraseña, nunca el texto. Nunca se envía al navegador.
function cuentaInicial() {
  if (PRUEBAS) {
    const sal = randomBytes(16).toString("hex");
    const huella = pbkdf2Sync("demo1234", Buffer.from(sal, "hex"), 210000, 32, "sha256").toString("hex");
    return { correo: "profesor@example.com", nombre: "Profesor Demo", rol: "profesor", sal, huella };
  }
  const ruta = join(PRIVADO, "admin.json");
  return existsSync(ruta) ? JSON.parse(readFileSync(ruta, "utf8")) : null;
}
const API = crearApi({ archivo: join(PRIVADO, "servidor.json"), llaveArchivo: join(PRIVADO, "servidor.key"), cuentaInicial, pruebas: PRUEBAS, leerEjercicios: (m = "fp") => leerMateriaPublicada(join(AQUI, "plataforma", "publico"), m), material: materialDelProfesor });
const { createServer, build } = await import(pathToFileURL(join(BLOQUES, "node_modules/vite/dist/node/index.js")).href);


const PUBLICO = join(AQUI, "plataforma", "publico");
const { rutasPlataforma, archivoDentro } = crearRutas({ API, PUBLICO, PRIVADO });
// ---- Modo desarrollo ----

async function iniciarDesarrollo() {
  const plugin = {
    name: "cargar-materia",
    configureServer(servidor) {
      servidor.middlewares.use((req, res, siguiente) => {
        for (const [k, v] of Object.entries(cabeceras({ motorPdf: esWorkerPdf(req.url) }))) res.setHeader(k, v);
        if (!rutasPlataforma(req, res)) siguiente();
      });
    },
    transformIndexHtml(html) {
      const { cabeza, material } = scriptsDeLaPagina();
      return {
        html: conMarca(html),
        tags: [
          { tag: "script", injectTo: "head-prepend", children: cabeza },
          { tag: "script", injectTo: "body", children: material },
        ],
      };
    },
  };
  const servidor = await createServer({ root: BLOQUES, configFile: join(BLOQUES, "vite.config.ts"), plugins: [plugin], server: { port: PUERTO, strictPort: true } });
  await servidor.listen();
  servidor.printUrls();
}

// ---- Versión compilada: lo que se comparte por ngrok ----

const comprimir = promisify(gzip);
const hashScript = (t) => createHash("sha256").update(t).digest("base64");

async function iniciarEnLinea() {
  // Las pruebas compilan en otra carpeta: si no, le borrarían los archivos al servidor en vivo.
  const SALIDA = join(PRIVADO, PRUEBAS ? "compilado-pruebas" : "compilado");
  await build({ root: BLOQUES, configFile: join(BLOQUES, "vite.config.ts"), base: "/", logLevel: "warn", build: { outDir: SALIDA, emptyOutDir: true } });

  const { cabeza, material } = scriptsDeLaPagina();
  const html = conMarca(readFileSync(join(SALIDA, "index.html"), "utf8"))
    .replace("<head>", () => `<head><script>${cabeza}</script>`)
    .replace("</body>", () => `<script>${material}</script></body>`);
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter(Boolean);
  const hashes = inline.map(hashScript);

  // El compilador de PDF necesita evaluar código: la excepción es solo para su worker, nunca para la página ni para Python.
  const activos = join(SALIDA, "assets");
  const workerPdf = new Set(readdirSync(activos).filter((f) => /^worker-.*\.js$/.test(f) && readFileSync(join(activos, f), "utf8").includes("typst")));
  const cacheGzip = new Map();
  const COMPRIMIBLE = /\.(?:js|mjs|css|html|svg|json|wasm|typ|txt)$/;

  async function enviar(req, res, cuerpo, tipo, clave) {
    res.setHeader("Content-Type", tipo);
    if (!/\bgzip\b/.test(req.headers["accept-encoding"] ?? "") || cuerpo.length < 1024) return res.end(cuerpo);
    let z = clave ? cacheGzip.get(clave) : null;
    if (!z) {
      z = await comprimir(cuerpo);
      if (clave) cacheGzip.set(clave, z);
    }
    res.setHeader("Content-Encoding", "gzip");
    res.setHeader("Vary", "Accept-Encoding");
    res.end(z);
  }
  const paginaInicial = Buffer.from(html);

  const servidor = crearHttp((req, res) => {
    const url = new URL(req.url, "http://x").pathname;
    const nombre = url.split("/").pop();
    for (const [k, v] of Object.entries(cabeceras({ produccion: true, motorPdf: workerPdf.has(nombre), hashes }))) res.setHeader(k, v);
    if (req.headers["x-forwarded-proto"] === "https") res.setHeader("Strict-Transport-Security", "max-age=31536000");
    if (rutasPlataforma(req, res)) return;
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.statusCode = 405;
      return res.end();
    }
    const archivo = url === "/" || url === "/index.html" ? null : archivoDentro(SALIDA, url);
    if (archivo) {
      if (url.startsWith("/assets/")) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      const ext = extname(archivo);
      const tipo = TIPOS[ext] ?? "application/octet-stream";
      return void (COMPRIMIBLE.test(ext) ? enviar(req, res, readFileSync(archivo), tipo, archivo) : (res.setHeader("Content-Type", tipo), res.end(readFileSync(archivo))));
    }
    // Un archivo que no existe no es la página; una dirección desconocida la resuelve la app con su 404.
    if (extname(url)) {
      res.statusCode = 404;
      return res.end("No encontrado");
    }
    res.setHeader("Cache-Control", "no-store");
    void enviar(req, res, paginaInicial, TIPOS[".html"], "pagina");
  });
  servidor.listen(PUERTO, () => console.log(`Plataforma en http://localhost:${PUERTO}/`));
}

await (EN_LINEA ? iniciarEnLinea() : iniciarDesarrollo());
