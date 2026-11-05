// Plataforma del curso.
//   node servidor.mjs                   Versión compilada en el puerto 5180, con los datos reales. Es la que se comparte por ngrok.
//   PRUEBAS=1 PUERTO=5181 node ...      Modo desarrollo con una cuenta ficticia y datos en memoria, para las pruebas E2E.
//   PRUEBAS=1 EN_LINEA=1 PUERTO=5181    Lo mismo, pero con la versión compilada.
// Primero: python construir.py si cambiaste la carpeta fuente.
import { ESTILO } from "./estilo.mjs";
import { createHash, pbkdf2Sync, randomBytes } from "node:crypto";
import { crearApi } from "./plataforma/api.mjs";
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
const API = crearApi({ archivo: join(PRIVADO, "servidor.json"), llaveArchivo: join(PRIVADO, "servidor.key"), cuentaInicial, pruebas: PRUEBAS, material: materialDelProfesor });
const { createServer, build } = await import(pathToFileURL(join(BLOQUES, "node_modules/vite/dist/node/index.js")).href);

const maquetar = () => readFileSync(join(AQUI, "maquetar.js"), "utf8");
const paginas = () => readdirSync(join(AQUI, "paginas")).filter((f) => f.endsWith(".md")).sort().map((f) => [f, readFileSync(join(AQUI, "paginas", f), "utf8")]);

const PUBLICO = join(AQUI, "plataforma", "publico");
const TIPOS = { ".pdf": "application/pdf", ".png": "image/png", ".json": "application/json", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf", ".ico": "image/x-icon", ".map": "application/json", ".txt": "text/plain; charset=utf-8", ".typ": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json" };

/** Devuelve el archivo si está dentro de la carpeta; nunca sale de ella. */
function archivoDentro(base, url) {
  let ruta;
  try {
    ruta = decodeURIComponent(url.split("?")[0]);
  } catch {
    return null;
  }
  const archivo = normalize(join(base, ruta));
  return archivo.startsWith(base + sep) && existsSync(archivo) && statSync(archivo).isFile() ? archivo : null;
}

/** Rutas comunes: API, material público y material del profesor, este último solo con su sesión. */
function rutasPlataforma(req, res) {
  const url = req.url;
  if (url === "/api" || url.startsWith("/api/")) {
    void API.manejar(req, res);
    return true;
  }
  if (url.startsWith("/materia/")) {
    const ruta = new URL(url, "http://x").pathname.slice("/materia".length);
    // El material se vende por parcial: lista y PDF dependen de quién los pide.
    if (ruta === "/ejercicios.json") {
      const todo = JSON.parse(readFileSync(join(PUBLICO, "ejercicios.json"), "utf8"));
      const acceso = API.accesoMaterial(req);
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      const responder = (o) => {
        const cuerpo = Buffer.from(JSON.stringify(o));
        if (!/\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) return res.end(cuerpo);
        res.setHeader("Content-Encoding", "gzip");
        res.setHeader("Vary", "Accept-Encoding");
        res.end(gzipSync(cuerpo));
      };
      // La ruta del curso solo existe en esta copia.
      const rutaArchivo = join(PUBLICO, "ruta.json");
      if (existsSync(rutaArchivo) && (acceso.todo || acceso.unidades.size || acceso.bloqueadas.size)) todo.ruta = JSON.parse(readFileSync(rutaArchivo, "utf8"));
      if (acceso.todo) return responder(todo), true;
      const unidadDe = (p) => Number(/Unidad (\d+)/.exec(p.titulo)?.[1] ?? 0);
      responder({
        version: todo.version,
        unidades: todo.unidades.filter((u) => acceso.unidades.has(u.unidad)),
        ruta: todo.ruta,
        bancoTareas: (todo.bancoTareas ?? []).map((u) => ({ ...u, ejercicios: u.ejercicios.filter((e) => acceso.tareas?.has(e.id)) })).filter((u) => u.ejercicios.length),
        pdfs: todo.pdfs.filter((p) => acceso.unidades.has(unidadDe(p)) && !acceso.pdfOculto?.(p.archivo)),
        bloqueadas: todo.unidades.filter((u) => acceso.bloqueadas.has(u.unidad)).map((u) => ({ unidad: u.unidad, titulo: u.titulo, parcial: acceso.bloqueadas.get(u.unidad) })),
      });
      return true;
    }
    const archivo = archivoDentro(PUBLICO, ruta);
    if (!archivo) return false;
    if (ruta.startsWith("/pdfs/")) {
      const acceso = API.accesoMaterial(req);
      const unidad = Number(/Unidad (\d+)/.exec(decodeURIComponent(ruta))?.[1] ?? 0);
      if (!acceso.todo && !acceso.unidades.has(unidad)) {
        res.statusCode = 403;
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.end("Este material no está incluido en tus parciales.");
        return true;
      }
      res.setHeader("Cache-Control", "private, no-store");
    }
    res.setHeader("Content-Type", TIPOS[extname(archivo)] ?? "application/octet-stream");
    if (ruta.startsWith("/marca/")) {
      // Las imágenes quedan en caché: una semana sin preguntar y después solo se confirma si cambiaron.
      const info = statSync(archivo);
      const etiqueta = `"${info.size}-${Math.round(info.mtimeMs)}"`;
      res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=2592000");
      res.setHeader("ETag", etiqueta);
      if (req.headers["if-none-match"] === etiqueta) {
        res.statusCode = 304;
        res.end();
        return true;
      }
    }
    res.end(readFileSync(archivo));
    return true;
  }
  const profesor = /^\/materia-profesor\/(soluciones|banco)\.json(?:\?|$)/.exec(url)?.[1];
  if (profesor) {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    if (!API.esProfesor(req)) {
      res.statusCode = 403;
      res.end(JSON.stringify({ error: "Solo el profesor." }));
      return true;
    }
    res.end(readFileSync(join(PRIVADO, `${profesor}.json`)));
    return true;
  }
  return false;
}

/** Lo entrega la API solo al profesor. Nada del material viaja dentro de la página. */
function materialDelProfesor() {
  const lista = paginas();
  return { version: createHash("sha256").update(JSON.stringify([lista, ESTILO, maquetar()])).digest("hex").slice(0, 16), paginas: lista, estilo: ESTILO };
}

function scriptsDeLaPagina() {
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

const conMarca = (html) => html
  .replace("<title>Bloques</title>", "<title>Academia Don Polito</title>")
  .replace('content="#191919"', 'content="#092B60"')
  .replace(/<link rel="icon" type="image\/svg\+xml" href="[^"]*" \/>/, '<link rel="icon" type="image/png" href="/materia/marca/favicon.png" />');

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
