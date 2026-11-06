// Segundo paso hacia los temas: una tarea por tema, módulos con guía, hoja y tarea, PDF ocultos y simulacros por tema.
// No toca estudiantes ni apuntes, y las entregas pasan a la tarea del tema de su ejercicio.
// Uso: node plataforma/nube/migrar-recursos-temas.mjs [curso] [--probar]   Antes guarda un respaldo en ~/Proyectos/respaldos/.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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
const banco = JSON.parse(readFileSync(join(PRIVADO, "banco.json"), "utf8"));
const titulos = new Map(pub.unidades.flatMap((u) => u.ejercicios).map((e) => [e.id, e.titulo]));
const dos = (n) => String(n).padStart(2, "0");
const temaDe = (e) => Math.max(...[...e.tema.matchAll(/(\d+)\.\d+/g)].map((m) => Number(m[1])));
const pdf = (grupo, tema) => pub.pdfs.find((p) => p.grupo === grupo && p.titulo.startsWith(`Tema ${dos(tema)} `))?.archivo;
const enunciadosDe = new Map();
for (const e of pub.bancoTareas.flatMap((u) => u.ejercicios)) enunciadosDe.set(temaDe(e), [...(enunciadosDe.get(temaDe(e)) ?? []), e.id]);
const idTarea = (t) => `tarea-tema-${dos(t.n)}`;

function migrar(datos) {
  const curso = datos.paralelos.find((p) => p.id === cursoId);
  const anteriores = datos.tareas.filter((t) => t.paraleloId === cursoId);
  if (anteriores.some((t) => t.id.startsWith("tarea-tema-"))) throw new Error("Este curso ya tiene tareas por tema.");
  // Cada tema hereda fechas, puntos y visibilidad de la tarea de su unidad.
  const deUnidad = new Map(anteriores.map((t) => [Number(/^t(\d)-/.exec(t.ejercicios?.[0] ?? "")?.[1]), t]));
  if (deUnidad.size !== 5) throw new Error(`Se esperaban 5 tareas por unidad y hay ${deUnidad.size}.`);
  const nuevas = temario.temas.map((t) => {
    const { ejercicios: _e, titulo: _t, id: _i, ...resto } = deUnidad.get(t.unidad);
    return { ...resto, id: idTarea(t), titulo: `Tarea del Tema ${t.n}: ${t.titulo}`, ejercicios: enunciadosDe.get(t.n) };
  });
  if (nuevas.some((t) => !t.ejercicios?.length)) throw new Error("Hay temas sin tarea.");
  const tareaDeEnunciado = new Map(nuevas.flatMap((t) => t.ejercicios.map((e) => [e, t.id])));
  const idsViejos = new Set(anteriores.map((t) => t.id));
  datos.entregas = datos.entregas.map((e) => (idsViejos.has(e.tareaId) && tareaDeEnunciado.has(e.ejercicioId) ? { ...e, tareaId: tareaDeEnunciado.get(e.ejercicioId) } : e));
  datos.tareas = [...datos.tareas.filter((t) => t.paraleloId !== cursoId), ...nuevas];

  // Módulos: se conserva lo publicado y lo que no es generado; cambian ejercicios, tarea y PDF.
  curso.modulos = curso.modulos.map((m) => {
    const n = Number(/^tema-(\d+)$/.exec(m.id)?.[1] ?? 0);
    if (!n) return m;
    const t = temario.temas.find((x) => x.n === n);
    const propios = m.items.filter((i) => !["objetivo", "diapositivas", "apunte"].some((s) => i.id === `t${n}-${s}`) && i.tipo !== "ejercicio" && i.tipo !== "tarea");
    const fijos = m.items.filter((i) => ["objetivo", "diapositivas", "apunte"].some((s) => i.id === `t${n}-${s}`));
    const extras = [["Guías", "guia", `Guía del Tema ${n}`], ["Hojas de ejercicios", "hoja", `Hoja de ejercicios del Tema ${n}`]].filter(([g]) => pdf(g, n)).map(([g, s, titulo]) => ({ id: `t${n}-${s}`, tipo: "pdf", titulo, archivo: pdf(g, n) }));
    const ejercicios = t.apartados.flatMap((a) => a.ejercicios).map((id) => ({ id: `t${n}-${id}`, tipo: "ejercicio", titulo: titulos.get(id), ref: id }));
    const tarea = { id: `t${n}-tarea`, tipo: "tarea", titulo: `Tarea del Tema ${n}: ${t.titulo}`, ref: idTarea(t) };
    return { ...m, items: [...fijos, ...extras, ...ejercicios, tarea, ...propios] };
  });

  // PDF ocultos: si estaba oculto el de una unidad, se ocultan los de sus temas.
  const ocultos = curso.pdfsOcultos ?? [];
  const nuevosOcultos = ocultos.filter((a) => !/^(Guía|Hoja de ejercicios) Unidad /.test(a));
  for (const t of temario.temas) {
    if (ocultos.some((a) => a.startsWith(`Guía Unidad ${t.unidad} `)) && pdf("Guías", t.n)) nuevosOcultos.push(pdf("Guías", t.n));
    if (ocultos.some((a) => a.startsWith(`Hoja de ejercicios Unidad ${t.unidad} `)) && pdf("Hojas de ejercicios", t.n)) nuevosOcultos.push(pdf("Hojas de ejercicios", t.n));
  }
  curso.pdfsOcultos = nuevosOcultos;

  // Simulacros sin intentos: mismas preguntas por tipo, con todos los temas de su parcial.
  const conIntentos = new Set(datos.intentos.map((i) => i.examenId));
  const tiposConceptos = ["multiple", "vf", "corta", "numerica", "emparejar"];
  const rango = { p1: [1, 12], p2: [13, 16] };
  datos.examenes = datos.examenes.map((x) => {
    if (x.paraleloId !== cursoId || x.tipo !== "practica" || conIntentos.has(x.id) || !rango[x.parcial]) return x;
    const [de, a] = rango[x.parcial];
    const q = banco.filter((p) => p.tema >= de && p.tema <= a);
    const grupos = x.grupos.map((g) => {
      const preguntas = g.id === "g1" ? q.filter((p) => p.tipo === "opcion") : g.id === "g2" ? q.filter((p) => tiposConceptos.includes(p.tipo)) : g.id === "g3" ? q.filter((p) => p.tipo === "codigo") : g.preguntas;
      return { ...g, preguntas, elegir: Math.min(g.elegir, preguntas.length) };
    });
    return { ...x, grupos, instrucciones: `Simulacro de práctica de los Temas ${de} a ${a}. No es un examen oficial ni cuenta para la nota: úsalo para medir lo que ya dominas.` };
  });
  return curso;
}

const almacen = crearAlmacen(env.DATABASE_URL, readFileSync(join(PRIVADO, "nube-ca.pem"), "utf8"));
let resumen;
await almacen.transaccion({ conApuntes: false }, async (actual) => {
  const datos = actual.datos;
  const carpeta = probar ? "(prueba: no se guarda nada)" : join(RAIZ, "..", "respaldos", `antes-de-recursos-temas-${new Date().toISOString().replace(/[:.]/g, "-")}`);
  if (!probar) {
    mkdirSync(carpeta, { recursive: true });
    writeFileSync(join(carpeta, "datos.json"), JSON.stringify(datos));
  }
  const entregasAntes = datos.entregas.length;
  const curso = migrar(datos);
  if (datos.entregas.length !== entregasAntes) throw new Error("Se perdieron entregas.");
  resumen = {
    carpeta,
    tareas: datos.tareas.filter((t) => t.paraleloId === cursoId).map((t) => `${t.oculta ? "oculta " : "visible"} ${t.titulo} (${t.ejercicios.length}) cierra ${t.cierra.slice(0, 10)}`),
    entregas: datos.entregas.map((e) => `${e.tareaId} ${e.ejercicioId}`),
    modulos: curso.modulos.map((m) => `${m.publicado ? "publicado" : "oculto   "} ${m.titulo} (${m.items.length})`),
    ocultos: curso.pdfsOcultos.length,
    visibles: pub.pdfs.filter((p) => !curso.pdfsOcultos.includes(p.archivo)).map((p) => p.titulo.slice(0, 7) + " " + p.grupo),
    simulacros: datos.examenes.filter((x) => x.paraleloId === cursoId).map((x) => [x.titulo, x.grupos.map((g) => `${g.titulo} ${g.elegir}/${g.preguntas.length}`).join(", ")]),
    estudiantes: curso.estudiantes.length,
  };
  return probar ? {} : { datos: JSON.stringify(datos) };
});
console.dir(resumen, { depth: 4, maxArrayLength: 200 });
process.exit(0);
