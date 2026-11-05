// Rutas de la plataforma: API, material y material del profesor. Las usan el servidor local y la función de Vercel.
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { gzipSync } from "node:zlib";

export const TIPOS = { ".webmanifest": "application/manifest+json", ".pdf": "application/pdf", ".png": "image/png", ".json": "application/json", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf", ".ico": "image/x-icon", ".map": "application/json", ".txt": "text/plain; charset=utf-8", ".typ": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json" };

export function crearRutas({ API, PUBLICO, PRIVADO }) {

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

  return { rutasPlataforma, archivoDentro };
}
