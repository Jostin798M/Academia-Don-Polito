// Ruta del curso: herramienta solo para el profesor, en esta computadora.
// Escucha únicamente en 127.0.0.1, así que ni ngrok ni otros dispositivos pueden llegar a ella.
// Uso: node plataforma/ruta/servidor.mjs   y abrir http://127.0.0.1:5190
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const PUERTO = Number(process.env.PUERTO_RUTA ?? 5190);
const DECISIONES = process.env.RUTA_DECISIONES ?? join(AQUI, "..", "profesor", "ruta-decisiones.json");
const ARCHIVOS = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/datos.json": ["datos.json", "application/json"],
};
const MARCA = { "/logo-color.webp": ["logo-color.webp", "image/webp"], "/logo-blanco.webp": ["logo-blanco.webp", "image/webp"], "/favicon.png": ["favicon.png", "image/png"] };

createServer((req, res) => {
  const anfitrion = req.headers.host ?? "";
  // Solo se atiende si el pedido viene dirigido a esta misma computadora.
  if (!/^(127\.0\.0\.1|localhost):\d+$/.test(anfitrion)) {
    res.statusCode = 403;
    return res.end("Solo disponible en esta computadora.");
  }
  res.setHeader("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  const url = new URL(req.url, "http://x").pathname;
  if (url === "/decisiones") {
    res.setHeader("Content-Type", "application/json");
    if (req.method === "GET") return res.end(existsSync(DECISIONES) ? readFileSync(DECISIONES) : "null");
    if (req.method === "POST") {
      if (!String(req.headers["content-type"]).startsWith("application/json")) {
        res.statusCode = 415;
        return res.end("{}");
      }
      let cuerpo = "";
      req.on("data", (t) => {
        cuerpo += t;
        if (cuerpo.length > 2_000_000) req.destroy();
      });
      req.on("end", () => {
        try {
          JSON.parse(cuerpo);
          writeFileSync(`${DECISIONES}.tmp`, cuerpo, { mode: 0o600 });
          renameSync(`${DECISIONES}.tmp`, DECISIONES);
          res.end("{}");
        } catch {
          res.statusCode = 400;
          res.end("{}");
        }
      });
      return;
    }
  }
  if (MARCA[url]) {
    res.setHeader("Content-Type", MARCA[url][1]);
    return res.end(readFileSync(join(AQUI, "..", "publico", "marca", MARCA[url][0])));
  }
  const archivo = ARCHIVOS[url];
  if (!archivo) {
    res.statusCode = 404;
    return res.end("No encontrado");
  }
  res.setHeader("Content-Type", archivo[1]);
  res.end(readFileSync(join(AQUI, archivo[0])));
}).listen(PUERTO, "127.0.0.1", () => console.log(`Ruta del curso en http://127.0.0.1:${PUERTO}/ (solo en esta computadora)`));
