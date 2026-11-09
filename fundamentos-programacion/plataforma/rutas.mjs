// Rutas de la plataforma: API, material y material del profesor. Las usan el servidor local y la función de Vercel.
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { gzipSync } from "node:zlib";
import { MATERIAS } from "./materias.mjs";

// Un PDF de tema se abre con su tema publicado; un formulario, con cualquier tema de su parcial.
const pdfDisponible = (temas, archivo, corte = 12) => {
  if (!temas) return false;
  if (/Formulario.Primer/.test(archivo)) return [...temas].some((t) => t <= corte);
  if (/Formulario.Segundo/.test(archivo)) return [...temas].some((t) => t > corte);
  return temas.has(Number(/Tema (\d+)/.exec(archivo)?.[1] ?? 0));
};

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
      let ruta;
      let materiaId = "fp";
      try {
        const u = new URL(url, "http://x");
        ruta = decodeURIComponent(u.pathname.slice("/materia".length));
        // Cada materia tiene su propio material: ?m=estadistica. Sin parámetro, Fundamentos.
        const m = u.searchParams.get("m");
        if (m) {
          if (!MATERIAS[m]) ruta = "";
          else materiaId = m;
        }
      } catch {
        ruta = "";
      }
      const MAT = MATERIAS[materiaId];
      const BASE = MAT.carpeta ? join(PUBLICO, MAT.carpeta) : PUBLICO;
      // Solo existen estas tres cosas: escribir la dirección de otra forma no da acceso a nada más.
      if (ruta !== "/ejercicios.json" && !/^\/pdfs\/[^/]+\.pdf$/.test(ruta) && !/^\/marca\/[^/]+$/.test(ruta)) {
        res.statusCode = 404;
        res.end("No encontrado");
        return true;
      }
      // El material se vende por parcial: lista y PDF dependen de quién los pide.
      if (ruta === "/ejercicios.json") {
        const archivoMateria = join(BASE, "ejercicios.json");
        const todo = existsSync(archivoMateria) ? JSON.parse(readFileSync(archivoMateria, "utf8")) : { version: "", temas: [], pdfs: [] };
        todo.materia = materiaId;
        const acceso = API.accesoMaterial(req, materiaId);
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");
        // Al estudiante solo le llega la salida de ejemplo: el resto se compara en el servidor.
        // De un caso numérico solo viaja lo que se muestra: su literal y su unidad, nunca el valor ni la opción correcta.
        const sinRespuestas = (u) => ({ ...u, ejercicios: u.ejercicios.map((e) => ({ ...e, casos: (e.casos ?? []).map((c, i) => (i === 0 && e.tipo === "codigo" ? c : { entradas: c.entradas, ...(c.etiqueta ? { etiqueta: c.etiqueta } : {}), ...(c.unidad ? { unidad: c.unidad } : {}) })) })) });
        const responder = (o) => {
          const cuerpo = Buffer.from(JSON.stringify(o));
          if (!/\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) return res.end(cuerpo);
          res.setHeader("Content-Encoding", "gzip");
          res.setHeader("Vary", "Accept-Encoding");
          res.end(gzipSync(cuerpo));
        };
        // La ruta del curso solo existe en esta copia.
        const rutaArchivo = join(BASE, "ruta.json");
        if (existsSync(rutaArchivo) && (acceso.todo || acceso.temas.size || acceso.bloqueadas.size)) todo.ruta = JSON.parse(readFileSync(rutaArchivo, "utf8"));
      // Un tema solo se abre en la ruta si está abierto todo lo que pide: ejercicios, apunte y cada uno de sus PDF.
      const rutaCerrada = new Set();
      if (todo.ruta && !acceso.todo) {
        for (const { tema } of todo.ruta.temas) {
          if (acceso.bloqueadas.has(tema)) continue;
          const propios = todo.pdfs.filter((p) => Number(/Tema (\d+)/.exec(p.archivo)?.[1] ?? 0) === tema);
          const pdfCerrado = propios.some((p) => !pdfDisponible(acceso.temasPdf, p.archivo, MAT.corte) || acceso.pdfOculto?.(p.archivo));
          if (!acceso.temas.has(tema) || acceso.rutaOculta?.has(tema) || pdfCerrado) rutaCerrada.add(tema);
        }
      }
      // De lo que no se puede abrir, la ruta solo conserva el nombre.
      if (todo.ruta && !acceso.todo) {
        todo.ruta = {
          ...todo.ruta,
          temas: todo.ruta.temas.map((u) => ({
            ...u,
            apartados: u.apartados.map((a) => ({ ...a, aprendes: !rutaCerrada.has(u.tema) ? a.aprendes : [], ejercicios: acceso.temas.has(u.tema) && !rutaCerrada.has(u.tema) ? a.ejercicios : [] })),
          })),
        };
      }
        if (acceso.todo) return responder(todo), true;
        responder({
          materia: materiaId,
          version: todo.version,
          temas: todo.temas
            .map(sinRespuestas)
            .map((u) => (acceso.temas.has(u.tema) ? u : { ...u, ejercicios: u.ejercicios.filter((e) => acceso.ejerciciosModulo?.has(e.id)) }))
            .filter((u) => acceso.temas.has(u.tema) || u.ejercicios.length),
          ruta: todo.ruta,
          rutaOculta: [...rutaCerrada],
          bancoTareas: (todo.bancoTareas ?? []).map(sinRespuestas).map((u) => ({ ...u, ejercicios: u.ejercicios.filter((e) => acceso.tareas?.has(e.id)) })).filter((u) => u.ejercicios.length),
          pdfs: todo.pdfs.filter((p) => pdfDisponible(acceso.temasPdf, p.archivo, MAT.corte) && !acceso.pdfOculto?.(p.archivo)),
          bloqueadas: todo.temas.filter((u) => acceso.bloqueadas.has(u.tema)).map((u) => ({ tema: u.tema, titulo: u.titulo, parcial: acceso.bloqueadas.get(u.tema) })),
        });
        return true;
      }
      // Las imágenes de la marca son comunes a todas las materias.
      const archivo = archivoDentro(ruta.startsWith("/marca/") ? PUBLICO : BASE, ruta);
      if (!archivo) return false;
      if (ruta.startsWith("/pdfs/")) {
        const acceso = API.accesoMaterial(req, materiaId);
        const nombre = ruta.slice("/pdfs/".length);
        if (!acceso.todo && !acceso.pdfsModulo?.has(nombre) && (!pdfDisponible(acceso.temasPdf, nombre, MAT.corte) || acceso.pdfOculto?.(nombre))) {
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
      const m = new URL(url, "http://x").searchParams.get("m");
      const MAT = MATERIAS[m ?? "fp"];
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      if (!API.esProfesor(req)) {
        res.statusCode = 403;
        res.end(JSON.stringify({ error: "Solo el profesor." }));
        return true;
      }
      if (!MAT) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: "Materia desconocida." }));
        return true;
      }
      const archivoPrivado = join(PRIVADO, MAT.privado, `${profesor}.json`);
      res.end(existsSync(archivoPrivado) ? readFileSync(archivoPrivado) : profesor === "banco" ? "[]" : "{}");
      return true;
    }
    return false;
  }

  return { rutasPlataforma, archivoDentro };
}
