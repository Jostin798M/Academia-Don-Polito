// Datos ficticios solo para las pruebas automáticas. No se incluyen en la app publicada.
import * as A from "../../core/actions";
import { api } from "./api";
import { recargarDatos } from "./almacen";
import type { Modulo } from "./cursos";
import type { Examen, Grupo, Pregunta } from "./examenes";
import { materialListo } from "./material";
import type { Datos, Entrega, Paralelo, Tarea } from "./modelo";

const fecha = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString();

/** Personas ficticias con el dominio reservado example.com. Nada de esto es información real. */
export async function cargarDatosDePrueba() {
  await materialListo();
  const r = await fetch("/materia-profesor/soluciones.json");
  const soluciones = (await r.json()) as Record<string, { solucion?: string }>;
  const banco = (await (await fetch("/materia-profesor/banco.json")).json()) as Pregunta[];
  const grupo = (id: string, titulo: string, elegir: number, puntos: number, preguntas: Pregunta[]): Grupo => ({ id, titulo, elegir, puntos, preguntas });
  const simulacro: Examen = {
    id: "demo-e1",
    paraleloId: "demo-a",
    titulo: "Simulacro: primera evaluación",
    instrucciones: "Simulacro de práctica, no es un examen oficial. Responde con lo visto en las Temas 1 a 3.",
    tipo: "calificado",
    publicado: true,
    abre: fecha(-1),
    cierra: fecha(5),
    minutos: 45,
    intentos: 2,
    politica: "mejor",
    mezclarOpciones: true,
    unaALaVez: false,
    sinRetroceder: false,
    codigoAcceso: "DEMO",
    compromiso: "Me comprometo a resolver este simulacro de manera honesta, con mis propias habilidades y conocimientos.",
    resultados: "siempre",
    verCorrectas: true,
    prorrogas: {},
    grupos: [
      grupo("g1", "Lectura de código", 4, 10, banco.filter((p) => p.tipo === "opcion" && (p.tema ?? 0) <= 12)),
      grupo("g2", "Conceptos", 3, 10, banco.filter((p) => ["multiple", "vf", "corta", "numerica", "emparejar"].includes(p.tipo) && (p.tema ?? 0) <= 12)),
      grupo("g3", "Programación", 1, 30, banco.filter((p) => p.tipo === "codigo" && p.tema === 12)),
      grupo("g4", "Explicación", 1, 0, []),
    ].filter((g) => g.preguntas.length),
  };
  const publicados = (await (await fetch("/materia/ejercicios.json")).json()) as { temas: { ejercicios: { id: string; titulo: string }[] }[] };
  const titulos = new Map(publicados.temas.flatMap((u) => u.ejercicios).map((e) => [e.id, e.titulo]));
  const paginaLlamada = (titulo: string): string | undefined => {
    const buscar = (ids: string[]): string | undefined => {
      for (const id of ids) {
        const b = A.getBlock(id);
        if (!b?.alive) continue;
        if (A.pageTitle(b).startsWith(titulo)) return id;
        const dentro = buscar(A.childPages(id).map((h) => h.id));
        if (dentro) return dentro;
      }
      return undefined;
    };
    return buscar(A.getSpace().pages);
  };
  const modulo = (n: number, titulo: string, publicado: boolean, ejercicios: string[]): Modulo => {
    const pagina = paginaLlamada(`Tema ${n} `);
    return {
      id: `demo-m${n}`,
      titulo: `Tema ${n}: ${titulo}`,
      publicado,
      parcial: n <= 12 ? "p1" : "p2",
      items: [
        { id: `demo-m${n}-t`, tipo: "texto", titulo: "Texto", texto: `En este módulo trabajamos ${titulo.toLowerCase()}. Lee el apunte y luego resuelve los ejercicios.` },
        ...(pagina ? [{ id: `demo-m${n}-a`, tipo: "apunte" as const, titulo: `Apunte de la Tema ${n}`, paginaId: pagina }] : []),
        ...ejercicios.map((ref, i) => ({ id: `demo-m${n}-e${i}`, tipo: "ejercicio" as const, titulo: titulos.get(ref) ?? ref, ref })),
      ],
    };
  };
  const paralelo: Paralelo = {
    id: "demo-a",
    materia: "Fundamentos de Programación",
    color: "#1154A6",
    nombre: "Paralelo demo A",
    periodo: "Demostración",
    modulos: [modulo(1, "Tipos de datos", true, ["u1-01", "u1-02"]), modulo(6, "Estructuras condicionales", true, ["u2-01"]), modulo(12, "Funciones", false, [])],
    anuncios: [{ id: "demo-an1", titulo: "Bienvenidos al curso", texto: "Este es un anuncio de ejemplo. Revisen el primer módulo antes de la clase.", fecha: fecha(-1) }],
    clases: [{ id: "demo-c1", titulo: "Clase de los martes", url: "https://example.com/clase-demo", horario: "Martes, 18:00" }],
    recursos: [{ id: "demo-r1", titulo: "Tutorial oficial de Python", url: "https://docs.python.org/es/3/tutorial/", descripcion: "Lectura recomendada" }],
    estudiantes: [
      { correo: "ana.demo@example.com", nombre: "Ana Demo", parciales: ["p1", "p2"] },
      { correo: "luis.demo@example.com", nombre: "Luis Demo", parciales: ["p1", "p2"] },
      { correo: "marta.demo@example.com", nombre: "Marta Demo", parciales: ["p1", "p2"] },
    ],
    temas: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i + 1, i < 2 ? fecha(-30) : i < 8 ? fecha(-7) : i < 12 ? fecha(7) : null])),
  };
  const abierta: Tarea = { id: "demo-t1", paraleloId: paralelo.id, titulo: "Tarea 1: variables y cadenas", ejercicios: ["u1-02", "u1-07"], abre: fecha(-5), cierra: fecha(5), puntos: 10, publicada: true };
  const manual: Tarea = { id: "demo-t2", paraleloId: paralelo.id, titulo: "Tarea 2: funciones y revisión", ejercicios: ["u2-04", "u2-09"], abre: fecha(-2), cierra: fecha(8), puntos: 10, publicada: true };
  const entrega = (t: Tarea, ejercicioId: string, correo: string, codigo: string, aprobado: boolean | null): Entrega => ({ tareaId: t.id, ejercicioId, correo, codigo, enviada: fecha(-1), aprobado });
  const cerrado: Paralelo = {
    id: "demo-b",
    materia: "Fundamentos de Programación",
    color: "#092B60",
    nombre: "Paralelo demo B",
    periodo: "Periodo anterior",
    archivado: true,
    estudiantes: [{ correo: "ana.demo@example.com", nombre: "Ana Demo", parciales: ["p1", "p2"] }],
    temas: {},
    modulos: [modulo(1, "Tipos de datos", true, [])].map((m) => ({ ...m, id: "demo-b-m1", items: m.items.map((i) => ({ ...i, id: `b-${i.id}` })) })),
  };
  const datos: Datos = {
    paralelos: [paralelo, cerrado],
    tareas: [abierta, manual],
    examenes: [simulacro],
    intentos: [],
    entregas: [
      entrega(abierta, "u1-02", "ana.demo@example.com", soluciones["u1-02"]?.solucion ?? "", true),
      entrega(abierta, "u1-07", "ana.demo@example.com", soluciones["u1-07"]?.solucion ?? "", true),
      entrega(abierta, "u1-02", "luis.demo@example.com", 'precio = input("Precio unitario: ")\nprint(precio)', false),
      entrega(manual, "u2-09", "ana.demo@example.com", "Falla con dividir_cuenta(30, 0): no se puede dividir para cero.", null),
    ],
  };
  await api("/api/demo", { accion: "cargar", datos });
  await recargarDatos();
}
