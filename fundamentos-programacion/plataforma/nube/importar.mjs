// Copia los datos de servidor.json a la nube. Reemplaza lo que haya allí. Uso: node plataforma/nube/importar.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crearAlmacen } from "./almacen.mjs";

const PRIVADO = join(dirname(fileURLToPath(import.meta.url)), "..", "profesor");
const env = Object.fromEntries(readFileSync(join(PRIVADO, "nube.env"), "utf8").trim().split("\n").map((l) => l.split(/=(.*)/s).slice(0, 2)));
const estado = JSON.parse(readFileSync(join(PRIVADO, "servidor.json"), "utf8"));
const almacen = crearAlmacen(env.DATABASE_URL, readFileSync(join(PRIVADO, "nube-ca.pem"), "utf8"));
await almacen.transaccion({ conApuntes: true }, async () => Object.fromEntries(Object.entries(estado).map(([k, v]) => [k, JSON.stringify(v)])));
console.log("Importado:", Object.keys(estado).join(", "), "·", Object.keys(estado.cuentas).length, "cuentas");
process.exit(0);
