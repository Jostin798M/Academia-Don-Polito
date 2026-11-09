// Material del curso y apuntes protegidos. El servidor entrega cada cosa solo a quien tiene acceso:
// el profesor carga el material completo; un estudiante recibe un apunte únicamente al abrirlo y solo vive en memoria.
import * as A from "../../core/actions";
import * as columnas from "../../core/columns";
import { importMarkdownAsPage } from "../../core/markdown";
import { store } from "../../core/store";
import type { AnyRecord, Block } from "../../core/types";
import { readPref, writePref } from "../state";
import { datosAtom, recargarDatos } from "./almacen";
import { api } from "./api";
import type { ItemModulo } from "./cursos";
import { apuntesDelProfesor } from "./duenos";
import { materiaDe } from "./modelo";

interface Material {
  version: string;
  paginas: [string, string][];
  estilo: Record<string, { icono: string; portada: string }>;
  /** Apuntes de las otras materias, cada uno con su página raíz y su versión. */
  otras?: (Omit<Material, "otras"> & { materia: string; titulo: string })[];
}

declare global {
  interface Window {
    __bloques?: Record<string, unknown>;
    __maquetarInicio?: (acciones: typeof A, inicio: () => Block | undefined, subpaginas: Block[]) => Promise<void>;
  }
}

const TITULO = "Fundamentos de Programación · Espacio docente";
/** Página raíz del material de cada materia. */
const TITULOS: Record<string, string> = { fp: TITULO, estadistica: "Estadística · Espacio docente" };
const claveVersion = (materia: string) => (materia === "fp" ? "materiaVersion" : `materiaVersion:${materia}`);
// Páginas de ejemplo de versiones anteriores: van a la papelera una sola vez y se pueden recuperar.
const EJEMPLOS = ["Primeros pasos", "Tareas", "Notas rápidas", "Presupuesto"];

function quitarEjemplos() {
  if (readPref("ejemplosQuitados", false)) return;
  const ejemplos = A.getSpace().pages.map((id) => A.getBlock(id)).filter((b): b is Block => !!b?.alive && EJEMPLOS.includes(A.pageTitle(b)));
  if (ejemplos.length) A.deleteBlocks(ejemplos.map((b) => b.id));
  writePref("ejemplosQuitados", true);
}

let enCurso: Promise<void> = Promise.resolve();

/** Se resuelve cuando el material del profesor ya está en este navegador. */
export const materialListo = () => enCurso;

export function cargarMaterialProfesor() {
  enCurso = enCurso.then(async () => {
    quitarEjemplos();
    const m = await api<Material>("/api/material");
    if (localStorage.getItem("materiaVersion") === m.version) return;
    // Material nuevo: la versión anterior va a la papelera, de donde se puede recuperar.
    const actuales = A.getSpace().pages.map((id) => A.getBlock(id)).filter((b) => b?.alive && A.pageTitle(b) === TITULO);
    A.deleteBlocks(actuales.map((b) => b!.id));
    const creadas = m.paginas.map(([f, t]) => importMarkdownAsPage(t, f));
    for (const p of creadas.slice(1)) A.movePageTo(p.id, creadas[0].id);
    creadas.forEach((p, i) => {
      const e = m.estilo[m.paginas[i][0].slice(0, 2)];
      if (e) A.setFormat(p.id, { page_icon: e.icono, page_cover: e.portada, page_cover_position: 0.5 });
    });
    try {
      window.__bloques = { ...window.__bloques, columns: columnas };
      await window.__maquetarInicio?.(A, () => A.getBlock(creadas[0].id), creadas.slice(1));
    } catch (e) {
      console.error("No se pudo maquetar el inicio:", e);
    }
    const duenos = readPref<Record<string, string>>("duenos", {});
    writePref("duenos", { ...duenos, [creadas[0].id]: "profesor" });
    // Solo se da por cargado cuando ya está guardado: si se recarga antes, se vuelve a cargar.
    await store.flush();
    localStorage.setItem("materiaVersion", m.version);
  });
  enCurso = enCurso.then(() => cargarOtrasMaterias());
  return enCurso;
}

/** Los apuntes de las demás materias: cada una con su página raíz y su versión, igual que Fundamentos. */
async function cargarOtrasMaterias() {
  const m = await api<Material>("/api/material");
  for (const o of m.otras ?? []) {
    if (localStorage.getItem(claveVersion(o.materia)) === o.version) continue;
    const actuales = A.getSpace().pages.map((id) => A.getBlock(id)).filter((b) => b?.alive && A.pageTitle(b) === o.titulo);
    A.deleteBlocks(actuales.map((b) => b!.id));
    const creadas = o.paginas.map(([f, t]) => importMarkdownAsPage(t, f));
    if (!creadas.length) continue;
    for (const p of creadas.slice(1)) A.movePageTo(p.id, creadas[0].id);
    creadas.forEach((p, i) => {
      const e = o.estilo[o.paginas[i][0].slice(0, 2)];
      if (e) A.setFormat(p.id, { page_icon: e.icono, ...(e.portada ? { page_cover: e.portada, page_cover_position: 0.5 } : {}) });
    });
    const duenos = readPref<Record<string, string>>("duenos", {});
    writePref("duenos", { ...duenos, [creadas[0].id]: "profesor" });
    await store.flush();
    localStorage.setItem(claveVersion(o.materia), o.version);
  }
}

// ---- Apuntes de los módulos ----

/** La página con todo lo que cuelga de ella: subpáginas, bases de datos, filas y vistas. */
function registrosDe(raiz: string): AnyRecord[] {
  const hijos = new Map<string, Block[]>();
  for (const b of store.records.block.values()) {
    if (!b.alive) continue;
    const lista = hijos.get(b.parent_id);
    if (lista) lista.push(b);
    else hijos.set(b.parent_id, [b]);
  }
  const salida: AnyRecord[] = [];
  const vistos = new Set<string>();
  const pendientes = [raiz];
  while (pendientes.length) {
    const id = pendientes.pop()!;
    if (vistos.has(id)) continue;
    vistos.add(id);
    const b = store.get("block", id);
    if (b) {
      salida.push(b);
      if (b.collection_id && !vistos.has(b.collection_id)) {
        vistos.add(b.collection_id);
        const c = store.get("collection", b.collection_id);
        if (c) salida.push(c);
        for (const fila of hijos.get(b.collection_id) ?? []) pendientes.push(fila.id);
      }
      for (const v of b.view_ids ?? []) {
        const vista = store.get("collection_view", v);
        if (vista) salida.push(vista);
      }
    }
    for (const h of hijos.get(id) ?? []) pendientes.push(h.id);
  }
  return salida;
}

const marcaDe = (registros: AnyRecord[]) => registros.reduce((n, r) => Math.max(n, (r as Block).last_edited_time ?? 0), 0);
/** Una subpágina no marca su borrado: también cuenta si alguna página por encima está en la papelera. */
const estaViva = (id?: string) => {
  let b = id ? store.get("block", id) : undefined;
  while (b) {
    if (!b.alive) return false;
    if (b.parent_table !== "block") return true;
    b = store.get("block", b.parent_id);
  }
  return false;
};

/** De qué materia es el material del que cuelga la página; null si es un apunte propio del profesor. */
const materiaDeRaiz = (id: string): string | null => {
  let b = store.get("block", id);
  while (b?.parent_table === "block") b = store.get("block", b.parent_id);
  if (!b) return null;
  const t = A.pageTitle(b);
  return Object.keys(TITULOS).find((m) => TITULOS[m] === t) ?? null;
};
/** Si la página cuelga del material de una materia, y no es un apunte propio del profesor. */
const esDelMaterial = (id: string) => !!materiaDeRaiz(id);
const versionDeMaterial = (id: string) => {
  const m = materiaDeRaiz(id);
  return m ? (localStorage.getItem(claveVersion(m)) ?? undefined) : undefined;
};

/** La página vigente de este navegador que corresponde a una referencia rota. */
function buscarVigente(i: ItemModulo, materia = "fp"): string | undefined {
  // Solo el material de la materia del curso (las dos tienen «Tema 1») o apuntes propios del profesor.
  const apuntes = apuntesDelProfesor().filter((a) => {
    const m = materiaDeRaiz(a.id);
    return !m || m === materia;
  });
  const local = i.paginaId ? store.get("block", i.paginaId) : undefined;
  const nombres = [local ? A.pageTitle(local) : "", i.paginaTitulo ?? "", i.titulo].filter(Boolean);
  for (const n of nombres) {
    const exacta = apuntes.find((a) => a.titulo === n);
    if (exacta) return exacta.id;
  }
  // «Apunte de la Tema 1» corresponde a «Tema 1 - Variables…».
  const tema = /Tema \d+/.exec(i.titulo)?.[0];
  return tema ? apuntes.find((a) => a.titulo.startsWith(`${tema} `) || a.titulo === tema)?.id : undefined;
}

/**
 * Deja cada referencia lista para los estudiantes, entre en el navegador que entre el profesor:
 * - Si la página está aquí, sube la versión vigente.
 * - Si aquí está en la papelera o el servidor no tiene el apunte, reconecta con la página vigente del mismo nombre.
 * - Si solo la tiene otro navegador, la deja como está, salvo que el servidor guarde una versión anterior del
 *   material: entonces la reemplaza por la de aquí. Así un arreglo llega entrando desde cualquier navegador,
 *   sin pisar lo editado a mano dentro de la misma versión.
 */
export async function prepararApuntesDeCursos(ids?: string[]) {
  await enCurso;
  // Parte de lo último guardado: cargar el material puede haber tardado.
  await recargarDatos();
  const paralelos = datosAtom.get().paralelos.filter((p) => !ids || ids.includes(p.id));
  const { apuntes: enServidor, versiones } = await api<{ apuntes: Record<string, number>; versiones: Record<string, string> }>("/api/apuntes");
  const subir = async (paginaId: string) => {
    const registros = registrosDe(paginaId);
    const marca = marcaDe(registros);
    const delMaterial = versionDeMaterial(paginaId);
    if (enServidor[paginaId] === marca && versiones[paginaId] === delMaterial) return;
    await api("/api/apuntes", { paginaId, registros, marca, version: delMaterial });
    enServidor[paginaId] = marca;
    if (delMaterial) versiones[paginaId] = delMaterial;
  };
  let hubo = false;
  for (const p of paralelos) {
    const materia = materiaDe(p).id;
    const version = localStorage.getItem(claveVersion(materia));
    const cambios: Record<string, { paginaId: string; paginaTitulo: string }> = {};
    for (const i of (p.modulos ?? []).flatMap((m) => m.items)) {
      if (i.tipo !== "apunte") continue;
      let paginaId = i.paginaId;
      const enPapelera = !!paginaId && !!store.get("block", paginaId) && !estaViva(paginaId);
      if (!estaViva(paginaId) && (enPapelera || !enServidor[paginaId ?? ""])) paginaId = buscarVigente(i, materia) ?? paginaId;
      else if (!estaViva(paginaId) && version && versiones[paginaId ?? ""] !== version) {
        const vigente = buscarVigente(i, materia);
        if (vigente && esDelMaterial(vigente)) paginaId = vigente;
      }
      if (!paginaId || !estaViva(paginaId)) continue;
      await subir(paginaId);
      const paginaTitulo = A.pageTitle(store.get("block", paginaId));
      if (paginaId !== i.paginaId || paginaTitulo !== i.paginaTitulo) cambios[i.id] = { paginaId, paginaTitulo };
    }
    if (Object.keys(cambios).length) {
      await api("/api/datos/referenciasApuntes", { paraleloId: p.id, cambios });
      hubo = true;
    }
  }
  // Las pizarras con cambios que no alcanzaron a subirse.
  for (const p of paralelos) {
    for (const z of p.pizarras ?? []) {
      if (!estaViva(z.id)) continue;
      const registros = registrosPizarra(z.id);
      const marca = marcaDe(registros);
      if (marca > (enServidor[z.id] ?? 0)) {
        await api("/api/apuntes", { paginaId: z.id, registros, marca });
        enServidor[z.id] = marca;
      }
    }
  }
  if (hubo) await recargarDatos();
}

// ---- Pizarras: el servidor guarda la copia común de todos los dispositivos del profesor ----

/** Apuntes que muestran las tarjetas de referencia de estos registros. */
const apuntesReferidos = (registros: AnyRecord[]) => new Set(registros.flatMap((r) => (r.table === "block" && (r as Block).format?.ref?.tipo === "apunte" && (r as Block).format.ref!.id ? [(r as Block).format.ref!.id] : [])));

/** La pizarra viaja con una copia de los apuntes que muestra: así el estudiante los ve aunque no estén en sus módulos. */
function registrosPizarra(id: string): AnyRecord[] {
  const propios = registrosDe(id);
  const vistos = new Set(propios.map((r) => `${r.table}:${r.id}`));
  const extra: AnyRecord[] = [];
  for (const ref of apuntesReferidos(propios)) {
    if (!estaViva(ref)) continue;
    for (const r of registrosDe(ref)) {
      const k = `${r.table}:${r.id}`;
      if (!vistos.has(k)) (vistos.add(k), extra.push(r));
    }
  }
  return [...propios, ...extra];
}

export const marcaPizarra = (id: string) => marcaDe(registrosPizarra(id));

/** Sube la pizarra para los estudiantes y los otros dispositivos. */
export async function subirPizarra(id: string) {
  await store.flush();
  const registros = registrosPizarra(id);
  await api("/api/apuntes", { paginaId: id, registros, marca: marcaDe(registros) });
}

/** Al abrirla, el profesor recibe la versión del servidor si es más nueva que la de este dispositivo.
 *  La copia de los apuntes referidos nunca pisa los apuntes de este dispositivo: solo se usa si aquí no existen. */
export async function traerPizarra(cursoId: string, id: string) {
  const r = await api<{ registros: AnyRecord[]; marca: number }>(`/api/apunte?curso=${encodeURIComponent(cursoId)}&pizarra=${encodeURIComponent(id)}`);
  const aqui = store.get("block", id);
  if (aqui && r.marca <= marcaPizarra(id)) return;
  const porId = new Map(r.registros.map((x) => [x.id, x]));
  const refs = apuntesReferidos(r.registros);
  const ajeno = (x: AnyRecord) => {
    for (let c: AnyRecord | undefined = x, n = 0; c && n < 500; c = porId.get((c as Block).parent_id), n++) {
      if (c.id === id) return false;
      if (refs.has(c.id)) return true;
    }
    return false;
  };
  store.importar(r.registros.filter((x) => !ajeno(x) || !store.get(x.table, x.id)));
}

/** Un estudiante recibe la pizarra solo en memoria, como un apunte. */
export async function abrirPizarra(cursoId: string, id: string) {
  const r = await api<{ registros: AnyRecord[] }>(`/api/apunte?curso=${encodeURIComponent(cursoId)}&pizarra=${encodeURIComponent(id)}`);
  return store.cargarEnMemoria(r.registros);
}

/** El apunte de este navegador solo se usa si está vigente; si no, se pide al servidor. */
export const apunteLocalVigente = estaViva;

/** Pide un apunte al servidor y lo pone en memoria, sin guardarlo en este navegador. Devuelve cómo quitarlo. */
export async function abrirApunte(cursoId: string, itemId: string): Promise<{ quitar: () => void; paginas: Set<string> }> {
  const r = await api<{ registros: AnyRecord[] }>(`/api/apunte?curso=${encodeURIComponent(cursoId)}&item=${encodeURIComponent(itemId)}`);
  return { quitar: store.cargarEnMemoria(r.registros), paginas: new Set(r.registros.filter((x) => x.table === "block").map((x) => x.id)) };
}
