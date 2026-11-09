// Datos de la sección Práctica: ejercicios publicados y progreso del estudiante.
// El archivo publicado no contiene soluciones ni notas para el profesor.
import { comprobarSesion } from "../plataforma/cuentas";
import { sesionAtom } from "../plataforma/almacen";
import { createAtom, readPref, writePref } from "../state";

export type TipoEjercicio = "codigo" | "traza" | "pregunta" | "numerica" | "opcion";

export interface Caso {
  entradas: string[];
  /** Ejercicio numérico o de opción: qué se pregunta en este caso («a) La media»). La respuesta solo la tiene el servidor. */
  etiqueta?: string;
  /** Unidad o formato esperado, como pista: «%», «dólares», «4 decimales». */
  unidad?: string;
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
  /** Ejercicio de opción: las opciones, en orden. Cada caso dice cuál es la correcta (solo en el servidor). */
  opciones?: string[];
  /** Datos del enunciado en forma de tabla: primera fila, encabezados. */
  tabla?: string[][];
  /** Ecuación o expresión que acompaña al enunciado, en TeX. */
  formula?: string;
}

export interface Tema {
  tema: number;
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
  /** De qué materia es este material: «fp» o «estadistica». */
  materia?: string;
  temas: Tema[];
  pdfs: PdfPublicado[];
  /** Enunciados de tareas, distintos de la práctica. Un estudiante solo recibe los que tiene asignados. */
  bancoTareas?: Tema[];
  /** Temas que el estudiante no compró: solo su nombre, sin contenido. */
  bloqueadas?: { tema: number; titulo: string; parcial: string }[];
  rutaOculta?: number[];
  /** Ruta del curso: el orden de los apartados, lo que enseña cada uno y sus ejercicios. */
    ruta?: { temas: { tema: number; titulo: string; apartados: ApartadoRuta[] }[] };
}

export const materiaAtom = createAtom<Materia | null>(null);
/** La materia que se está mostrando: la del curso abierto. Cambiarla vuelve a pedir su material. */
export const materiaIdAtom = createAtom<string>("fp");
/** Las prácticas de Estadística empiezan por «es» y sus tareas por «et»; las de Fundamentos, por «u» y «t». */
export const materiaDeEjercicio = (id: string) => (/^e[st]\d/.test(id) ? "estadistica" : "fp");
const parametro = (id: string) => (id === "fp" ? "" : `?m=${encodeURIComponent(id)}`);
/** Dirección de un PDF de la materia que se está mostrando. */
export const urlPdf = (archivo: string, materia = materiaIdAtom.get()) => `/materia/pdfs/${encodeURIComponent(archivo)}${parametro(materia)}`;
/** Hasta saber si este servidor es una plataforma, no se muestra nada: ni apuntes privados un instante. */
export const plataformaListaAtom = createAtom<boolean>(false);

/** Solo aparece la sección si este servidor publica ejercicios. */
async function leerMateria() {
  const id = materiaIdAtom.get();
  const r = await fetch(`/materia/ejercicios.json${parametro(id)}`);
  if (!r.ok || !r.headers.get("content-type")?.includes("json")) return;
  const m = (await r.json()) as Materia;
  // Si mientras tanto se cambió de materia, esta respuesta ya no sirve.
  if (materiaIdAtom.get() === id) materiaAtom.set({ ...m, materia: m.materia ?? id });
}

/** Muestra la materia de un curso: pide su material si no es la que ya está cargada. */
export function usarMateria(id: string) {
  if (materiaIdAtom.get() === id && (materiaAtom.get()?.materia ?? "fp") === id) return;
  materiaIdAtom.set(id);
  void leerMateria().catch(() => {});
}

/** El material cargado corresponde a esta materia (mientras llega la otra, se muestra un esqueleto). */
export const materiaLista = (m: Materia | null, id: string): m is Materia => !!m && (m.materia ?? "fp") === id;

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

// El servidor entrega a cada persona solo los temas de sus parciales.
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
  def: "Este tema se resuelve sin definir funciones.",
  if: "Este tema se resuelve sin if.",
  for: "Este tema se resuelve sin for.",
  while: "Este tema se resuelve sin while.",
  comprehension: "Aquí no se usan comprehensions.",
  break: "Regla del curso: no usar break.",
  continue: "Regla del curso: no usar continue.",
  pass: "Regla del curso: no usar pass.",
  dict: "Los diccionarios se ven en la Tema 4.",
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
    const m = /Tema (\d+) - (.+)$/.exec(p.titulo);
    const tema = m ? Number(m[1]) : 0;
    if (!grupos.has(tema)) grupos.set(tema, { tema, titulo: m ? `Tema ${tema} · ${m[2].replace(" - ", ": ")}` : "Formularios", pdfs: [] });
    grupos.get(tema)!.pdfs.push({ ...p, nombre: m ? (NOMBRE_RECURSO[p.grupo] ?? p.grupo) : p.titulo });
  }
  return [...grupos.values()].sort((a, b) => a.tema - b.tema);
}

// ---- Lo que el estudiante abrió y leyó, para completar la ruta ----

/** Las dos materias tienen un apartado «1.1»: el de Estadística lleva el nombre de su materia en la clave. */
export const claveApunte = (apartado: string, materia = materiaIdAtom.get()) => (materia === "fp" ? `visto:apunte:${apartado}` : `visto:apunte:${materia}:${apartado}`);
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
        if (enlace) marcarVisto(clavePdf(decodeURIComponent(enlace.getAttribute("href")!.split("?")[0].slice("/materia/pdfs/".length))));
      },
      true,
    );
  }
}
