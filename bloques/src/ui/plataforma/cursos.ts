// Reglas de los cursos, sin interfaz: módulos, anuncios, clases virtuales, recursos y copia de un curso.
import type { IdParcial, Datos, Paralelo, Tarea } from "./modelo";
import type { Examen } from "./examenes";

export type TipoItem = "texto" | "apunte" | "ejercicio" | "tarea" | "examen" | "recurso" | "enlace" | "pdf";

export interface ItemModulo {
  /** Título de la página referenciada: permite reconectarla si cambia su identificador. */
  paginaTitulo?: string;
  id: string;
  tipo: TipoItem;
  titulo: string;
  texto?: string;
  /** Apunte del profesor que se muestra protegido. */
  paginaId?: string;
  /** La página es una pizarra: se protege igual, pero no es el apunte de ningún tema. */
  pizarra?: boolean;
  /** Nombre del PDF publicado. El servidor solo lo entrega a quien tiene su parcial. */
  archivo?: string;
  /** Ejercicio, tarea o examen al que apunta. */
  ref?: string;
  url?: string;
}

export interface Modulo {
  id: string;
  titulo: string;
  publicado: boolean;
  /** Parcial al que pertenece. Sin parcial, lo ve todo el curso. */
  parcial?: IdParcial;
  /** Lo marca el servidor: el estudiante no compró este parcial, así que no recibe su contenido. */
  bloqueado?: boolean;
  /** Si tiene fecha, el módulo publicado se ve desde ese momento. */
  desde?: string;
  items: ItemModulo[];
}

export interface Anuncio {
  id: string;
  editado?: string;
  titulo: string;
  texto: string;
  fecha: string;
}

export interface ClaseVirtual {
  id: string;
  titulo: string;
  url: string;
  horario?: string;
}

export interface Recurso {
  id: string;
  /** Los estudiantes no lo ven. */
  oculto?: boolean;
  titulo: string;
  url: string;
  descripcion?: string;
}

/** Solo enlaces web: bloquea esquemas como javascript:, que ejecutarían código al hacer clic. */
export function urlSegura(texto: string): string | null {
  try {
    const u = new URL(texto.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

export function moduloVisible(m: Modulo, ahora = new Date()): boolean {
  return m.publicado && (!m.desde || new Date(m.desde) <= ahora);
}

export const cursoAbierto = (p: Paralelo) => !p.archivado;
export const nombreCurso = (p: Paralelo) => p.materia ?? p.nombre;
export const subtituloCurso = (p: Paralelo) => [p.materia ? p.nombre : null, p.periodo].filter(Boolean).join(" · ");

/** Tonos de la marca: distintos entre sí y con buen contraste para texto blanco. */
export const COLORES_CURSO = ["#092B60", "#1154A6", "#0F5E7E", "#27408B", "#14507A", "#3B4F7A", "#1B6E8C", "#21347A"];

/** Reinicia un curso a partir de otro: conserva contenido, pero no estudiantes, entregas ni fechas. */
export function copiarCurso(origen: Paralelo, datos: Datos, destino: { id: string; nombre: string; periodo: string; materia?: string; color?: string }, nuevoId: () => string) {
  const idsTareas = new Map<string, string>();
  const idsExamenes = new Map<string, string>();
  const tareas: Tarea[] = datos.tareas
    .filter((t) => t.paraleloId === origen.id)
    .map((t) => {
      const id = nuevoId();
      idsTareas.set(t.id, id);
      return { ...t, id, paraleloId: destino.id, publicada: false };
    });
  const examenes: Examen[] = datos.examenes
    .filter((e) => e.paraleloId === origen.id)
    .map((e) => {
      const id = nuevoId();
      idsExamenes.set(e.id, id);
      return { ...e, id, paraleloId: destino.id, publicado: false, abre: undefined, entrega: undefined, cierra: undefined, correctasDesde: undefined, prorrogas: {} };
    });
  const curso: Paralelo = {
    id: destino.id,
    nombre: destino.nombre,
    periodo: destino.periodo,
    materia: destino.materia ?? origen.materia,
    color: destino.color ?? origen.color,
    estudiantes: [],
    temas: {},
    anuncios: [],
    clases: [],
    recursos: (origen.recursos ?? []).map((r) => ({ ...r, id: nuevoId() })),
    modulos: (origen.modulos ?? []).map((m) => ({
      ...m,
      id: nuevoId(),
      publicado: false,
      desde: undefined,
      items: m.items.map((i) => ({
        ...i,
        id: nuevoId(),
        ref: i.tipo === "tarea" ? (idsTareas.get(i.ref ?? "") ?? i.ref) : i.tipo === "examen" ? (idsExamenes.get(i.ref ?? "") ?? i.ref) : i.ref,
      })),
    })),
  };
  return { curso, tareas, examenes };
}

export interface FechaProxima {
  tipo: "tarea" | "examen";
  id: string;
  titulo: string;
  fecha: string;
}

/** Próximas fechas de cierre del curso, de la más cercana a la más lejana. */
export function proximasFechas(d: Datos, p: Paralelo, ahora = new Date()): FechaProxima[] {
  const tareas: FechaProxima[] = d.tareas
    .filter((t) => t.paraleloId === p.id && t.publicada && new Date(t.cierra) > ahora)
    .map((t) => ({ tipo: "tarea", id: t.id, titulo: t.titulo, fecha: t.cierra }));
  const examenes: FechaProxima[] = d.examenes
    .filter((e) => e.paraleloId === p.id && e.publicado && e.cierra && new Date(e.cierra) > ahora)
    .map((e) => ({ tipo: "examen", id: e.id, titulo: e.titulo, fecha: e.cierra! }));
  return [...tareas, ...examenes].sort((a, b) => a.fecha.localeCompare(b.fecha));
}


// ---- Color propio de un curso ----

export interface Hsv {
  /** Tono en grados, de 0 a 360. */
  h: number;
  /** Saturación, de 0 a 1. */
  s: number;
  /** Brillo, de 0 a 1. */
  v: number;
}

/** Devuelve el color como #rrggbb, o null si no es un color hexadecimal válido. */
export function normalizarHex(texto: string): string | null {
  const t = texto.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(t)) return `#${[...t].map((c) => c + c).join("")}`;
  return /^[0-9a-f]{6}$/.test(t) ? `#${t}` : null;
}

export function hsvAHex({ h, s, v }: Hsv): string {
  const canal = (n: number) => {
    const k = (n + ((h % 360) + 360) % 360 / 60) % 6;
    const valor = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(valor * 255).toString(16).padStart(2, "0");
  };
  return `#${canal(5)}${canal(3)}${canal(1)}`;
}

export function hexAHsv(hex: string): Hsv {
  const limpio = normalizarHex(hex) ?? "#000000";
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(limpio.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d > 0) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return { h: h * 60, s: max === 0 ? 0 : d / max, v: max };
}

/** Luminancia relativa (WCAG), de 0 a 1: indica si sobre el color se lee mejor texto claro u oscuro. */
export function luminancia(hex: string): number {
  const limpio = normalizarHex(hex) ?? "#000000";
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(limpio.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const esColorPropio = (color?: string) => !!color && !(COLORES_CURSO as readonly string[]).includes(color);
