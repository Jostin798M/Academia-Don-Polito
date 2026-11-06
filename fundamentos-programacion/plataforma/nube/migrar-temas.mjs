// Pasa los módulos de un curso de la nube de 5 unidades a 16 temas. No toca estudiantes, tareas, entregas, exámenes ni intentos.
// Conserva qué estaba publicado y qué PDF estaban ocultos, y los módulos y elementos propios del profesor.
// Uso: node plataforma/nube/migrar-temas.mjs [curso] [--probar]   Antes guarda un respaldo en ~/Proyectos/respaldos/. Con --probar solo muestra el resultado.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crearAlmacen } from "./almacen.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..", "..");
const PRIVADO = join(AQUI, "..", "profesor");
const probar = process.argv.includes("--probar");
const cursoId = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "demo-a";
const env = Object.fromEntries(readFileSync(join(PRIVADO, "nube.env"), "utf8").trim().split("\n").map((l) => l.split(/=(.*)/s).slice(0, 2)));
const temario = JSON.parse(readFileSync(join(RAIZ, "fuente", "temario.json"), "utf8"));
const pub = JSON.parse(readFileSync(join(AQUI, "..", "publico", "ejercicios.json"), "utf8"));
const titulos = new Map(pub.unidades.flatMap((u) => u.ejercicios).map((e) => [e.id, e.titulo]));
const fuentes = readdirSync(join(RAIZ, "fuente"));
const objetivoDe = (t) => /\*\*Objetivo del tema:\*\* (.+)/.exec(readFileSync(join(RAIZ, "fuente", fuentes.find((f) => f.startsWith(`${String(t.n).padStart(2, "0")} Tema `))), "utf8"))[1];
const archivoDe = (t) => pub.pdfs.find((p) => p.grupo === "Diapositivas" && p.archivo.startsWith(`Diapositivas Tema ${String(t.n).padStart(2, "0")} `)).archivo;
const GENERADOS = /^u\d-(objetivo|diapositivas|mas|apunte|tarea|u\d-\d\d)$/;

function migrar(curso) {
  const anteriores = curso.modulos ?? [];
  const deUnidad = new Map();
  for (const m of anteriores) {
    const n = /^Unidad (\d):/.exec(m.titulo)?.[1];
    if (n) deUnidad.set(Number(n), m);
  }
  if (deUnidad.size !== 5) throw new Error(`Se esperaban 5 módulos de unidad y hay ${deUnidad.size}. ¿Ya se migró?`);
  const propios = anteriores.filter((m) => !/^Unidad \d:/.test(m.titulo) && !m.id.startsWith("cierre-"));
  const cierre = (id) => anteriores.find((m) => m.id === id);
  const ultimoTema = new Map(temario.temas.map((t) => [t.unidad, t.n]));
  const modulos = [...propios];
  for (const t of temario.temas) {
    const previo = deUnidad.get(t.unidad);
    const items = [
      { id: `t${t.n}-objetivo`, tipo: "texto", titulo: "Texto", texto: `Objetivo: ${objetivoDe(t)} Empieza por las diapositivas, luego lee el apunte y practica.` },
      { id: `t${t.n}-diapositivas`, tipo: "pdf", titulo: `Diapositivas del Tema ${t.n}`, archivo: archivoDe(t) },
      { id: `t${t.n}-apunte`, tipo: "apunte", titulo: `Apunte del Tema ${t.n}`, paginaTitulo: `Tema ${t.n} · ${t.titulo}` },
      ...t.apartados.flatMap((a) => a.ejercicios).map((id) => ({ id: `t${t.n}-${id}`, tipo: "ejercicio", titulo: titulos.get(id), ref: id })),
    ];
    if (ultimoTema.get(t.unidad) === t.n) {
      const tarea = previo.items.find((i) => i.tipo === "tarea");
      if (tarea) items.push(tarea);
      items.push(...previo.items.filter((i) => !GENERADOS.test(i.id) && i.tipo !== "tarea" && i.tipo !== "apunte" && i.tipo !== "pdf"));
    }
    modulos.push({ id: `tema-${String(t.n).padStart(2, "0")}`, titulo: `Tema ${t.n}: ${t.titulo}`, publicado: previo.publicado, parcial: previo.parcial, items });
    if (t.n === 12 && cierre("cierre-primer")) modulos.push(cierre("cierre-primer"));
    if (t.n === 16 && cierre("cierre-segundo")) modulos.push(cierre("cierre-segundo"));
  }
  // Un PDF de diapositivas queda oculto si lo estaba el de su unidad; lo demás no cambia.
  const ocultos = curso.pdfsOcultos ?? [];
  const nuevosOcultos = ocultos.filter((a) => !a.startsWith("Diapositivas Unidad "));
  for (const t of temario.temas) if (ocultos.some((a) => a.startsWith(`Diapositivas Unidad ${t.unidad} `))) nuevosOcultos.push(archivoDe(t));
  return { ...curso, modulos, pdfsOcultos: nuevosOcultos };
}

const almacen = crearAlmacen(env.DATABASE_URL, readFileSync(join(PRIVADO, "nube-ca.pem"), "utf8"));
let resumen;
await almacen.transaccion({ conApuntes: false }, async (actual) => {
  const datos = actual.datos;
  const carpeta = probar ? "(prueba: no se guarda nada)" : join(RAIZ, "..", "respaldos", `antes-de-temas-${new Date().toISOString().replace(/[:.]/g, "-")}`);
  if (!probar) {
    mkdirSync(carpeta, { recursive: true });
    writeFileSync(join(carpeta, "datos.json"), JSON.stringify(actual.datos));
  }
  datos.paralelos = datos.paralelos.map((p) => (p.id === cursoId ? migrar(p) : p));
  const c = datos.paralelos.find((p) => p.id === cursoId);
  resumen = { carpeta, modulos: c.modulos.map((m) => `${m.publicado ? "publicado" : "oculto   "} ${m.titulo} (${m.items.length})`), ocultos: c.pdfsOcultos.length, estudiantes: c.estudiantes.length };
  return probar ? {} : { datos: JSON.stringify(datos) };
});
console.log(resumen);
process.exit(0);
