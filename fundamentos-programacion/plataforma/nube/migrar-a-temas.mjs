// Deja los cursos de la nube en el sistema de temas: publicación y parciales por tema, una tarea por tema, módulos con
// guía, hoja y tarea, PDF ocultos con sus nombres nuevos y simulacros por tema. No toca estudiantes ni apuntes,
// y cada entrega pasa a la tarea del tema de su ejercicio.
// Uso: node plataforma/nube/migrar-a-temas.mjs [--probar]   Antes guarda un respaldo en ~/Proyectos/respaldos/.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crearAlmacen } from "./almacen.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..", "..");
const PRIVADO = join(AQUI, "..", "profesor");
const probar = process.argv.includes("--probar");
const env = Object.fromEntries(readFileSync(join(PRIVADO, "nube.env"), "utf8").trim().split("\n").map((l) => l.split(/=(.*)/s).slice(0, 2)));
const { temas: TEMARIO } = JSON.parse(readFileSync(join(RAIZ, "fuente", "temario.json"), "utf8"));
const pub = JSON.parse(readFileSync(join(AQUI, "..", "publico", "ejercicios.json"), "utf8"));
const banco = JSON.parse(readFileSync(join(PRIVADO, "banco.json"), "utf8"));
const titulos = new Map(pub.temas.flatMap((t) => t.ejercicios).map((e) => [e.id, e.titulo]));
const enunciadosDe = new Map(pub.bancoTareas.map((t) => [t.tema, t.ejercicios.map((e) => e.id)]));
const dos = (n) => String(n).padStart(2, "0");
const pdf = (grupo, tema) => pub.pdfs.find((p) => p.grupo === grupo && p.titulo.startsWith(`Tema ${dos(tema)} `))?.archivo;
const GRUPOS = [["Diapositivas", /^Diapositivas /], ["Guías", /^Guía /], ["Hojas de ejercicios", /^Hoja de ejercicios /]];
const idTarea = (t) => `tarea-tema-${dos(t.n)}`;

function migrarCurso(datos, curso) {
  // Publicación: cada tema hereda la fecha que tenía su unidad.
  if (!curso.temas) curso.temas = Object.fromEntries(TEMARIO.filter((t) => curso.unidades?.[t.origen]).map((t) => [t.n, curso.unidades[t.origen]]));
  delete curso.unidades;
  delete curso.parcialUnidades;

  // PDF ocultos: si estaba oculto el de una unidad o su diapositiva por tema, se ocultan con su nombre nuevo.
  const ocultos = curso.pdfsOcultos ?? [];
  const nuevosOcultos = new Set(ocultos.filter((a) => !/\bUnidad \d/.test(a)));
  for (const t of TEMARIO) {
    for (const [grupo, prefijo] of GRUPOS) {
      const estaba = ocultos.some((a) => prefijo.test(a) && (a.includes(`Unidad ${t.origen} `) || a.includes(`Tema ${dos(t.n)} `) && a.includes(`(Unidad ${t.origen})`)));
      if (estaba && pdf(grupo, t.n)) nuevosOcultos.add(pdf(grupo, t.n));
    }
  }
  if (ocultos.length) curso.pdfsOcultos = [...nuevosOcultos];

  // Solo los cursos con tareas por unidad y módulos por tema siguen de aquí.
  const anteriores = datos.tareas.filter((t) => t.paraleloId === curso.id);
  if (anteriores.some((t) => t.id.startsWith("tarea-tema-"))) return false; // Ya migrado.
  const deUnidad = new Map(anteriores.filter((t) => /^t\d-/.test(t.ejercicios?.[0] ?? "")).map((t) => [Number(t.ejercicios[0][1]), t]));
  if (deUnidad.size !== 5) return false;
  const nuevas = TEMARIO.map((t) => {
    const { ejercicios: _e, titulo: _t, id: _i, ...resto } = deUnidad.get(t.origen);
    return { ...resto, id: idTarea(t), titulo: `Tarea del Tema ${t.n}: ${t.titulo}`, ejercicios: enunciadosDe.get(t.n) };
  });
  if (nuevas.some((t) => !t.ejercicios?.length)) throw new Error("Hay temas sin tarea.");
  const tareaDeEnunciado = new Map(nuevas.flatMap((t) => t.ejercicios.map((e) => [e, t.id])));
  const idsViejos = new Set(anteriores.map((t) => t.id));
  datos.entregas = datos.entregas.map((e) => (idsViejos.has(e.tareaId) && tareaDeEnunciado.has(e.ejercicioId) ? { ...e, tareaId: tareaDeEnunciado.get(e.ejercicioId) } : e));
  datos.tareas = [...datos.tareas.filter((t) => t.paraleloId !== curso.id), ...nuevas];

  // Módulos: se conserva lo publicado, el apunte conectado y lo que agregó el profesor.
  curso.modulos = curso.modulos.map((m) => {
    const n = Number(/^tema-(\d+)$/.exec(m.id)?.[1] ?? 0);
    if (!n) return m;
    const t = TEMARIO.find((x) => x.n === n);
    const fijo = (s) => m.items.find((i) => i.id === `t${n}-${s}`);
    const propios = m.items.filter((i) => !["objetivo", "diapositivas", "apunte"].some((s) => i.id === `t${n}-${s}`) && !["ejercicio", "tarea"].includes(i.tipo));
    const items = [
      fijo("objetivo"),
      { ...fijo("diapositivas"), archivo: pdf("Diapositivas", n) },
      fijo("apunte"),
      ...[["Guías", "guia", `Guía del Tema ${n}`], ["Hojas de ejercicios", "hoja", `Hoja de ejercicios del Tema ${n}`]].filter(([g]) => pdf(g, n)).map(([g, s, titulo]) => ({ id: `t${n}-${s}`, tipo: "pdf", titulo, archivo: pdf(g, n) })),
      ...t.apartados.flatMap((a) => a.ejercicios).map((id) => ({ id: `t${n}-${id}`, tipo: "ejercicio", titulo: titulos.get(id), ref: id })),
      { id: `t${n}-tarea`, tipo: "tarea", titulo: `Tarea del Tema ${n}: ${t.titulo}`, ref: idTarea(t) },
      ...propios,
    ].filter(Boolean);
    return { ...m, items };
  });

  // Simulacros sin intentos: mismos grupos, con las preguntas de todos los temas de su parcial.
  const conIntentos = new Set(datos.intentos.map((i) => i.examenId));
  const tiposConceptos = ["multiple", "vf", "corta", "numerica", "emparejar"];
  const rango = { p1: [1, 12], p2: [13, 16] };
  datos.examenes = datos.examenes.map((x) => {
    if (x.paraleloId !== curso.id || x.tipo !== "practica" || conIntentos.has(x.id) || !rango[x.parcial]) return x;
    const [de, a] = rango[x.parcial];
    const q = banco.filter((p) => p.tema >= de && p.tema <= a);
    const grupos = x.grupos.map((g) => {
      const preguntas = g.id === "g1" ? q.filter((p) => p.tipo === "opcion") : g.id === "g2" ? q.filter((p) => tiposConceptos.includes(p.tipo)) : g.id === "g3" ? q.filter((p) => p.tipo === "codigo") : g.preguntas;
      return { ...g, preguntas, elegir: Math.min(g.elegir, preguntas.length) };
    });
    return { ...x, grupos, instrucciones: `Simulacro de práctica de los Temas ${de} a ${a}. No es un examen oficial ni cuenta para la nota: úsalo para medir lo que ya dominas.` };
  });
  return true;
}

const almacen = crearAlmacen(env.DATABASE_URL, readFileSync(join(PRIVADO, "nube-ca.pem"), "utf8"));
let resumen;
await almacen.transaccion({ conApuntes: false }, async (actual) => {
  const datos = actual.datos;
  const carpeta = probar ? "(prueba: no se guarda nada)" : join(RAIZ, "..", "respaldos", `antes-de-sistema-temas-${new Date().toISOString().replace(/[:.]/g, "-")}`);
  if (!probar) {
    mkdirSync(carpeta, { recursive: true });
    writeFileSync(join(carpeta, "datos.json"), JSON.stringify(datos));
  }
  const entregas = datos.entregas.length;
  const cursos = datos.paralelos.map((c) => ({ c, completo: migrarCurso(datos, c) }));
  if (datos.entregas.length !== entregas) throw new Error("Se perdieron entregas.");
  resumen = {
    carpeta,
    cursos: cursos.map(({ c, completo }) => {
      const archivos = pub.pdfs.map((p) => p.archivo);
      return {
        curso: c.nombre,
        estudiantes: c.estudiantes.length,
        completo,
        temasPublicados: Object.keys(c.temas).length,
        tareas: datos.tareas.filter((t) => t.paraleloId === c.id).length,
        tareasVisibles: datos.tareas.filter((t) => t.paraleloId === c.id && !t.oculta).map((t) => t.titulo.replace("Tarea del ", "").split(":")[0]).join(", "),
        modulosPublicados: (c.modulos ?? []).filter((m) => m.publicado).map((m) => m.titulo.split(":")[0]).join(", "),
        pdfsVisibles: archivos.filter((a) => !(c.pdfsOcultos ?? []).includes(a)).length,
        pdfsDeModulosSinArchivo: (c.modulos ?? []).flatMap((m) => m.items).filter((i) => i.tipo === "pdf" && !archivos.includes(i.archivo)).map((i) => i.archivo),
      };
    }),
    entregas: datos.entregas.map((e) => `${e.tareaId} ${e.ejercicioId}`),
    simulacros: datos.examenes.map((x) => `${x.titulo}: ${x.grupos.map((g) => `${g.titulo} ${g.elegir}/${g.preguntas.length}`).join(", ")}`),
  };
  return probar ? {} : { datos: JSON.stringify(datos) };
});
console.dir(resumen, { depth: 5, maxArrayLength: 200 });
process.exit(0);
