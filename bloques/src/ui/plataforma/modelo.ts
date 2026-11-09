// Reglas de la plataforma, sin interfaz ni almacenamiento: paralelos, tareas, entregas y notas.
import type { Anuncio, ClaseVirtual, Modulo, Recurso } from "./cursos";
import { notaExamen, puntosExamen, type Examen, type Intento } from "./examenes";

export type IdParcial = "p1" | "p2";
export const PARCIALES: { id: IdParcial; nombre: string }[] = [
  { id: "p1", nombre: "Primer parcial" },
  { id: "p2", nombre: "Segundo parcial" },
];
/** Materias de la plataforma (igual que plataforma/materias.mjs en el servidor). */
export const MATERIAS: Record<string, { id: string; nombre: string; temas: number; corte: number; lenguaje: boolean }> = {
  fp: { id: "fp", nombre: "Fundamentos de Programación", temas: 16, corte: 12, lenguaje: true },
  estadistica: { id: "estadistica", nombre: "Estadística", temas: 12, corte: 8, lenguaje: false },
};
export const materiaDe = (p?: Pick<Paralelo, "materiaId"> | null) => MATERIAS[p?.materiaId ?? "fp"] ?? MATERIAS.fp;

export const nombreParcial = (id?: string) => PARCIALES.find((p) => p.id === id)?.nombre ?? "Todo el curso";

export interface Estudiante {
  correo: string;
  nombre: string;
  /** Parciales que compró. Sin ninguno, solo ve el curso y lo que no pertenece a un parcial. */
  parciales?: IdParcial[];
}

export interface Paralelo {
  id: string;
  /** Nombre del curso en la tarjeta; el paralelo y el periodo van debajo. */
  materia?: string;
  /** De qué materia es el curso: su material, temas y parciales. Sin él, Fundamentos de Programación. */
  materiaId?: string;
  color?: string;
  nombre: string;
  periodo: string;
  /** Curso cerrado: pasa a la sección de cursos cerrados. */
  archivado?: boolean;
  modulos?: Modulo[];
  anuncios?: Anuncio[];
  clases?: ClaseVirtual[];
  recursos?: Recurso[];
  /** A qué parcial pertenece cada tema. Los que falten: hasta el corte de su materia, primero; el resto, segundo. */
  parcialTemas?: Record<number, IdParcial>;
  /** Secciones que los estudiantes no ven. */
  seccionesOcultas?: string[];
  /** Pizarras del curso: el id es el de su página. */
  pizarras?: { id: string; titulo: string }[];
  /** PDF que no aparecen en Recursos para los estudiantes. */
  pdfsOcultos?: string[];
  /** Lista de estudiantes: solo estos correos podrán entrar. */
  estudiantes: Estudiante[];
  /** Fecha desde la que cada tema es visible. Sin fecha, el tema está oculto. */
  temas: Record<number, string | null>;
}

export interface Tarea {
  id: string;
  /** Los estudiantes no la ven; se conservan sus entregas y notas. */
  oculta?: boolean;
  paraleloId: string;
  titulo: string;
  ejercicios: string[];
  abre: string;
  cierra: string;
  puntos: number;
  publicada: boolean;
}

export interface Entrega {
  tareaId: string;
  ejercicioId: string;
  correo: string;
  codigo: string;
  enviada: string;
  /** Resultado automático; null si el ejercicio se corrige a mano. */
  aprobado: boolean | null;
  detalle?: string;
  /** Nota puesta por el profesor; tiene prioridad sobre la automática. */
  nota?: number | null;
  comentario?: string;
}

export interface Datos {
  paralelos: Paralelo[];
  tareas: Tarea[];
  entregas: Entrega[];
  examenes: Examen[];
  intentos: Intento[];
}

export const DATOS_VACIOS: Datos = { paralelos: [], tareas: [], entregas: [], examenes: [], intentos: [] };

const CORREO = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

/** Lee una lista pegada: «correo», «correo, nombre» o «Nombre <correo>», una por línea. */
/** «maria.rodriguez2» → «Maria Rodriguez». La persona puede corregirlo después en Mi cuenta. */
export function nombreDesdeCorreo(correo: string): string {
  const partes = correo.split("@")[0].replace(/\d+/g, " ").split(/[._\-+\s]+/).filter(Boolean);
  if (!partes.length) return correo.split("@")[0];
  return partes.map((p) => p[0].toUpperCase() + p.slice(1)).join(" ");
}

/** Lee uno o varios correos: por líneas, separados por comas o espacios, o como «correo, nombre» y «Nombre <correo>». */
export const parcialDeTema = (p: Pick<Paralelo, "parcialTemas" | "materiaId">, tema: number): IdParcial => p.parcialTemas?.[tema] ?? (tema <= materiaDe(p).corte ? "p1" : "p2");

export function leerListaBlanca(texto: string): { validos: Estudiante[]; invalidos: string[] } {
  const validos = new Map<string, Estudiante>();
  const invalidos: string[] = [];
  for (const cruda of texto.split(/\r?\n/)) {
    const linea = cruda.trim();
    if (!linea) continue;
    const varios = linea.match(/[^\s,;<>]+@[^\s,;<>]+/g) ?? [];
    if (varios.length > 1) {
      for (const crudo of varios) {
        const c = crudo.toLowerCase();
        if (!CORREO.test(c)) invalidos.push(crudo);
        else if (!validos.has(c)) validos.set(c, { correo: c, nombre: nombreDesdeCorreo(c) });
      }
      continue;
    }
    const conAngulos = /^(.*)<([^>]+)>\s*$/.exec(linea);
    let correo: string;
    let nombre: string;
    if (conAngulos) {
      correo = conAngulos[2].trim();
      nombre = conAngulos[1].trim();
    } else {
      const partes = linea.split(/[,;\t]/).map((p) => p.trim());
      const i = partes.findIndex((p) => p.includes("@"));
      correo = i >= 0 ? partes[i] : linea;
      nombre = partes.filter((_, j) => j !== i).join(" ").trim();
    }
    correo = correo.toLowerCase();
    if (!CORREO.test(correo)) invalidos.push(linea);
    else if (!validos.has(correo)) validos.set(correo, { correo, nombre: nombre || nombreDesdeCorreo(correo) });
  }
  return { validos: [...validos.values()], invalidos };
}

export type EstadoTarea = "borrador" | "programada" | "abierta" | "cerrada";

export function estadoTarea(t: Tarea, ahora = new Date()): EstadoTarea {
  if (!t.publicada) return "borrador";
  if (ahora < new Date(t.abre)) return "programada";
  return ahora > new Date(t.cierra) ? "cerrada" : "abierta";
}

export function temaVisible(p: Paralelo, tema: number, ahora = new Date()): boolean {
  const desde = p.temas?.[tema];
  return !!desde && new Date(desde) <= ahora;
}

/** El curso abierto de la persona; con materia, el de esa materia (puede estar en un curso de cada una). */
export const paraleloDe = (d: Datos, correo: string, materiaId?: string) => d.paralelos.find((p) => !p.archivado && (!materiaId || materiaDe(p).id === materiaId) && p.estudiantes.some((e) => e.correo === correo));

export const puntosPorEjercicio = (t: Tarea) => (t.ejercicios.length ? t.puntos / t.ejercicios.length : 0);

/** Nota de un ejercicio: la del profesor o, si no hay, la automática. null: falta revisar a mano. */
export function notaEjercicio(e: Entrega | undefined, t: Tarea): number | null {
  if (!e) return 0;
  if (e.nota != null) return e.nota;
  if (e.aprobado === null) return null;
  return e.aprobado ? puntosPorEjercicio(t) : 0;
}

export interface NotaTarea {
  nota: number;
  entregados: number;
  porRevisar: number;
}

export function notaTarea(d: Datos, t: Tarea, correo: string): NotaTarea {
  let nota = 0;
  let entregados = 0;
  let porRevisar = 0;
  for (const ej of t.ejercicios) {
    const e = d.entregas.find((x) => x.tareaId === t.id && x.ejercicioId === ej && x.correo === correo);
    if (e) entregados++;
    const n = notaEjercicio(e, t);
    if (n === null) porRevisar++;
    else nota += n;
  }
  return { nota: Math.round(nota * 100) / 100, entregados, porRevisar };
}

/** Una celda que empieza con =, +, - o @ se ejecutaría como fórmula al abrirla en una hoja de cálculo. */
function celdaCsv(v: string | number): string {
  let t = String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function calificacionesCsv(d: Datos, p: Paralelo): string {
  const tareas = d.tareas.filter((t) => t.paraleloId === p.id && t.publicada);
  const examenes = d.examenes.filter((x) => x.paraleloId === p.id && x.publicado && x.tipo === "calificado");
  const filas = [["Correo", "Nombre", ...tareas.map((t) => `${t.titulo} (/${t.puntos})`), ...examenes.map((x) => `${x.titulo} (/${puntosExamen(x)})`), "Total"]];
  for (const e of p.estudiantes) {
    const notas = [...tareas.map((t) => notaTarea(d, t, e.correo).nota), ...examenes.map((x) => notaExamen(x, d.intentos, e.correo)?.nota ?? 0)];
    filas.push([e.correo, e.nombre, ...notas.map(String), String(Math.round(notas.reduce((a, b) => a + b, 0) * 100) / 100)]);
  }
  return filas.map((f) => f.map(celdaCsv).join(",")).join("\r\n") + "\r\n";
}

export function validarTarea(t: Pick<Tarea, "titulo" | "ejercicios" | "abre" | "cierra" | "puntos">): string | null {
  if (!t.titulo.trim()) return "Escribe un título.";
  if (!t.ejercicios.length) return "Elige al menos un ejercicio.";
  if (!(t.puntos > 0)) return "Los puntos deben ser mayores que cero.";
  if (!t.abre || !t.cierra) return "Indica las fechas de apertura y cierre.";
  if (new Date(t.cierra) <= new Date(t.abre)) return "El cierre debe ser posterior a la apertura.";
  return null;
}

/** El apunte de un tema en los módulos del curso: el estudiante solo recibe los módulos que puede abrir. */
export function apunteDeTema(curso: Paralelo, tema: number, profesor: boolean) {
  const patron = new RegExp(`Tema ${tema}\\b`);
  return (curso.modulos ?? []).filter((m) => profesor || m.publicado).flatMap((m) => m.items).find((i) => i.tipo === "apunte" && !i.pizarra && patron.test(i.paginaTitulo ?? i.titulo));
}

/** Un tema con módulo solo se abre en la ruta si su módulo está visible. Sin módulo, manda la publicación del tema. */
export function moduloDeTemaOculto(curso: Paralelo, tema: number, ahora = new Date()) {
  const propios = (curso.modulos ?? []).filter((m) => new RegExp(`^Tema ${tema}\\b`).test(m.titulo));
  return propios.length > 0 && !propios.some((m) => m.publicado && (!m.desde || new Date(m.desde) <= ahora));
}

/** Lo que mantiene un tema cerrado en la ruta del estudiante. Basta una razón: el tema solo se abre con todo disponible. */
export function motivosRutaCerrada(curso: Paralelo, tema: number, pdfs: { archivo: string; grupo: string }[]) {
  const motivos: string[] = [];
  if (!temaVisible(curso, tema)) motivos.push("tema sin publicar");
  if (curso.seccionesOcultas?.includes("ejercicios")) motivos.push("sección Ejercicios oculta");
  if (moduloDeTemaOculto(curso, tema)) motivos.push("módulo oculto");
  if (curso.seccionesOcultas?.includes("recursos")) motivos.push("sección Recursos oculta");
  else {
    const NOMBRE: Record<string, string> = { Diapositivas: "diapositivas ocultas", Guías: "guía oculta", "Hojas de ejercicios": "hoja oculta" };
    for (const p of pdfs) if (Number(/Tema (\d+)/.exec(p.archivo)?.[1] ?? 0) === tema && curso.pdfsOcultos?.includes(p.archivo)) motivos.push(NOMBRE[p.grupo] ?? "PDF oculto");
  }
  return motivos;
}
