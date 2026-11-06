// Datos de la sección Práctica: ejercicios publicados y progreso del estudiante.
// El archivo publicado no contiene soluciones ni notas para el profesor.
import { comprobarSesion } from "../plataforma/cuentas";
import { sesionAtom } from "../plataforma/almacen";
import { createAtom, readPref, writePref } from "../state";

export type TipoEjercicio = "codigo" | "traza" | "pregunta";

export interface Caso {
  entradas: string[];
  esperada?: string;
}

export interface Ejercicio {
  id: string;
  nivel: "Fácil" | "Intermedio" | "Avanzado";
  tema: string;
  titulo: string;
  enunciado: string;
  tipo: TipoEjercicio;
  /** Código con el que empieza el editor (para corregir o reescribir). */
  inicial?: string;
  /** Código que se debe leer sin ejecutar («¿qué imprime?») o analizar. */
  codigoDado?: string;
  llamadas?: string;
  archivos?: Record<string, string>;
  prohibir: string[];
  sinUsar?: string[];
  exige?: string[];
  casos: Caso[];
}

export interface Unidad {
  unidad: number;
  titulo: string;
  indicacion: string;
  referencia: [string, string[]][];
  ejercicios: Ejercicio[];
}

export interface PdfPublicado {
  titulo: string;
  grupo: string;
  archivo: string;
}

export interface ApartadoRuta {
  id: string;
  titulo: string;
  aprendes: string[];
  ejercicios: string[];
}

export interface Materia {
  unidades: Unidad[];
  pdfs: PdfPublicado[];
  /** Enunciados de tareas, distintos de la práctica. Un estudiante solo recibe los que tiene asignados. */
  bancoTareas?: Unidad[];
  /** Unidades que el estudiante no compró: solo su nombre, sin contenido. */
  bloqueadas?: { unidad: number; titulo: string; parcial: string }[];
  /** Ruta del curso: el orden de los apartados, lo que enseña cada uno y sus ejercicios. */
  /** Cada entrada es un tema: `unidad` decide el acceso y `tema` el orden de clase. */
  ruta?: { unidades: { unidad: number; tema: number; titulo: string; apartados: ApartadoRuta[] }[] };
}

export const materiaAtom = createAtom<Materia | null>(null);
/** Hasta saber si este servidor es una plataforma, no se muestra nada: ni apuntes privados un instante. */
export const plataformaListaAtom = createAtom<boolean>(false);

/** Solo aparece la sección si este servidor publica ejercicios. */
async function leerMateria() {
  const r = await fetch("/materia/ejercicios.json");
  if (!r.ok || !r.headers.get("content-type")?.includes("json")) return;
  materiaAtom.set((await r.json()) as Materia);
}

export async function cargarMateria() {
  try {
    await leerMateria();
  } catch {
    // Sin materia publicada: Bloques funciona como siempre.
  } finally {
    // Con plataforma, primero se sabe quién tiene la sesión: así no parpadea la entrada.
    if (materiaAtom.get()) await comprobarSesion();
    plataformaListaAtom.set(true);
  }
}

// El servidor entrega a cada persona solo las unidades de sus parciales.
if (typeof window !== "undefined") {
  window.addEventListener("acceso-cambio", () => {
    if (materiaAtom.get()) void leerMateria().catch(() => {});
  });
}

export interface Progreso {
  codigo?: string;
  estado?: "intentado" | "resuelto";
  intentos?: number;
}

/** Por ahora se guarda en este navegador, por persona; con las cuentas pasará a la base de datos. */
const clave = () => {
  const s = sesionAtom.get();
  return s.rol === "estudiante" ? `practica:${s.correo}` : "practica";
};
export const progresoAtom = createAtom<Record<string, Progreso>>(readPref(clave(), {}));
let claveActual = clave();
progresoAtom.subscribe(() => writePref(claveActual, progresoAtom.get()));
sesionAtom.subscribe(() => {
  claveActual = clave();
  progresoAtom.set(readPref(claveActual, {}));
});

export function actualizarProgreso(id: string, cambio: Partial<Progreso>) {
  progresoAtom.set((p) => {
    const antes = p[id] ?? {};
    // Un ejercicio resuelto sigue resuelto aunque luego se pruebe otra cosa.
    const estado = antes.estado === "resuelto" ? "resuelto" : (cambio.estado ?? antes.estado);
    return { ...p, [id]: { ...antes, ...cambio, estado } };
  });
}

/** Compara salidas sin que importen los espacios al final de línea ni las líneas vacías del final. */
export const normalizar = (t: string) =>
  t
    .split("\n")
    .map((l) => l.trimEnd())
    .join("\n")
    .trimEnd();

export const MENSAJE_REGLA: Record<string, string> = {
  def: "Esta unidad se resuelve sin definir funciones.",
  if: "Esta unidad se resuelve sin if.",
  for: "Esta unidad se resuelve sin for.",
  while: "Esta unidad se resuelve sin while.",
  comprehension: "Aquí no se usan comprehensions.",
  break: "Regla del curso: no usar break.",
  continue: "Regla del curso: no usar continue.",
  pass: "Regla del curso: no usar pass.",
  dict: "Los diccionarios se ven en la Unidad 4.",
  anidada: "Regla del curso: solo listas de un nivel.",
  dict_anidado: "Regla del curso: solo diccionarios de un nivel.",
  numpy: "Este ejercicio se resuelve sin NumPy.",
  externas: "Regla del curso: una función no usa variables externas; todo llega por parámetro.",
};

/** Número de tema de un ejercicio: el último que necesita, según su campo `tema` («8.2» o «4.2 y 8.1»). */
export function temaDeEjercicio(e: { tema: string }): number {
  return Math.max(0, ...[...e.tema.matchAll(/(\d+)\.\d+/g)].map((m) => Number(m[1])));
}

const NOMBRE_RECURSO: Record<string, string> = { Diapositivas: "Diapositivas", Guías: "Guía", "Hojas de ejercicios": "Hoja de ejercicios" };

/** Agrupa los PDF por tema, en orden de clase. Cada uno lleva el nombre de su tipo, porque el tema ya está en el título del grupo. */
export function pdfsPorTema(pdfs: PdfPublicado[]): { tema: number; titulo: string; pdfs: (PdfPublicado & { nombre: string })[] }[] {
  const grupos = new Map<number, { tema: number; titulo: string; pdfs: (PdfPublicado & { nombre: string })[] }>();
  for (const p of pdfs) {
    const m = /Tema (\d+) \(Unidad \d+\) - (.+)$/.exec(p.titulo);
    const tema = m ? Number(m[1]) : 0;
    if (!grupos.has(tema)) grupos.set(tema, { tema, titulo: m ? `Tema ${tema} · ${m[2].replace(" - ", ": ")}` : "Otros", pdfs: [] });
    grupos.get(tema)!.pdfs.push({ ...p, nombre: m ? (NOMBRE_RECURSO[p.grupo] ?? p.grupo) : p.titulo });
  }
  return [...grupos.values()].sort((a, b) => (a.tema || 99) - (b.tema || 99));
}

// ---- Lo que el estudiante abrió y leyó, para completar la ruta ----

export const claveApunte = (apartado: string) => `visto:apunte:${apartado}`;
export const clavePdf = (archivo: string) => `visto:pdf:${archivo}`;
export function marcarVisto(clave: string) {
  if (progresoAtom.get()[clave]?.estado !== "resuelto") actualizarProgreso(clave, { estado: "resuelto" });
}

// Un PDF se puede abrir desde la ruta, los módulos o los recursos: cuenta desde cualquiera, también con el botón central.
if (typeof document !== "undefined") {
  for (const tipo of ["click", "auxclick"]) {
    document.addEventListener(
      tipo,
      (ev) => {
        const enlace = (ev.target as Element | null)?.closest?.('a[href^="/materia/pdfs/"]');
        if (enlace) marcarVisto(clavePdf(decodeURIComponent(enlace.getAttribute("href")!.slice("/materia/pdfs/".length))));
      },
      true,
    );
  }
}
