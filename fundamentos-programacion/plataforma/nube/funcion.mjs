// La plataforma como función de Vercel: atiende la API, el material protegido y la página.
import { readFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crearApi } from "./api.mjs";
import { crearAlmacen } from "./almacen.mjs";
import { crearRutas } from "./rutas.mjs";
import { leerMateriaPublicada } from "./materias.mjs";
import { cabeceras } from "./seguridad.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const { hashes } = JSON.parse(readFileSync(join(AQUI, "pagina.json"), "utf8"));
const html = readFileSync(join(AQUI, "pagina.html"));
const material = JSON.parse(readFileSync(join(AQUI, "material.json"), "utf8"));

const API = crearApi({
  cuentaInicial: () => null,
  llaveHex: process.env.LLAVE_SERVIDOR,
  material: () => material,
  leerEjercicios: (m = "fp") => leerMateriaPublicada(join(AQUI, "publico"), m),
  almacen: crearAlmacen(process.env.DATABASE_URL, readFileSync(join(AQUI, "ca.pem"), "utf8")),
});
const { rutasPlataforma } = crearRutas({ API, PUBLICO: join(AQUI, "publico"), PRIVADO: join(AQUI, "profesor") });

export default async function atender(req, res) {
  // Vercel entrega la dirección original en un parámetro.
  const u = new URL(req.url, "http://x");
  const original = u.searchParams.get("__ruta");
  if (original !== null) {
    u.searchParams.delete("__ruta");
    req.url = `${original}${u.search}`;
  }
  const ruta = new URL(req.url, "http://x").pathname;
  for (const [k, v] of Object.entries(cabeceras({ produccion: true, hashes }))) res.setHeader(k, v);

  if (ruta === "/api" || ruta.startsWith("/api/") || ruta.startsWith("/materia/") || ruta.startsWith("/materia-profesor/")) {
    await API.conEstado(req, res, async () => {
      if (rutasPlataforma(req, res)) return;
      res.statusCode = 404;
      res.end("No encontrado");
    });
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    return res.end();
  }
  // Un archivo que no existe no es la página; una dirección desconocida la resuelve la app con su 404.
  if (extname(ruta)) {
    res.statusCode = 404;
    return res.end("No encontrado");
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(html);
}
