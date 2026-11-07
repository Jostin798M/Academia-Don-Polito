// Estado de la interfaz (no persistido en el store): ruta, vista lateral,
// selección de bloques, peticiones de foco, avisos y preferencias locales.

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { ID } from "../core/types";

type Listener = () => void;

export function createAtom<T>(initial: T) {
  let value = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => value,
    set(next: T | ((v: T) => T)) {
      const v = typeof next === "function" ? (next as (v: T) => T)(value) : next;
      if (Object.is(v, value)) return;
      value = v;
      for (const l of listeners) l();
    },
    subscribe(l: Listener) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}
export type Atom<T> = ReturnType<typeof createAtom<T>>;

export function useAtom<T>(atom: Atom<T>): T {
  return useSyncExternalStore(atom.subscribe, atom.get, atom.get);
}

// ---- Preferencias locales (solo comodidad de este dispositivo) ----

export function readPref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`bloques:${key}`);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}
export function writePref(key: string, value: unknown) {
  try {
    localStorage.setItem(`bloques:${key}`, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible: se ignora */
  }
}

export type ThemePref = "system" | "light" | "dark";
export const themeAtom = createAtom<ThemePref>(readPref("theme", "system"));
export const temaOscuro = () => {
  const t = themeAtom.get();
  return t === "dark" || (t === "system" && typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches);
};

/** Cambia el tema. En la plataforma, el nuevo se abre en círculo desde el punto tocado; solo se anima una captura de la página. */
export function aplicarTema(tema: ThemePref, origen?: { clientX: number; clientY: number }) {
  const raiz = document.documentElement;
  const cambiar = () => {
    flushSync(() => themeAtom.set(tema));
    if (tema === "system") raiz.removeAttribute("data-theme");
    else raiz.dataset.theme = tema;
  };
  const conMovimiento = raiz.hasAttribute("data-marca") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!conMovimiento || !document.startViewTransition) {
    cambiar();
    return;
  }
  // Con teclado el clic no tiene posición: se abre desde el centro.
  const x = origen?.clientX || innerWidth / 2;
  const y = origen?.clientY || innerHeight / 2;
  raiz.style.setProperty("--tema-x", `${x}px`);
  raiz.style.setProperty("--tema-y", `${y}px`);
  raiz.style.setProperty("--tema-r", `${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))}px`);
  document.startViewTransition(cambiar);
}
export const alternarTema = (origen?: { clientX: number; clientY: number }) => aplicarTema(temaOscuro() ? "light" : "dark", origen);
// En pantallas estrechas la barra lateral empieza cerrada (se superpone al contenido).
export const sidebarOpenAtom = createAtom<boolean>(
  typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches ? false : readPref("sidebarOpen", true),
);
export const sidebarWidthAtom = createAtom<number>(readPref("sidebarWidth", 248));
export const expandedAtom = createAtom<Record<ID, boolean>>(readPref("expanded", {}));
export const recentAtom = createAtom<ID[]>(readPref("recent", []));

themeAtom.subscribe(() => writePref("theme", themeAtom.get()));
sidebarOpenAtom.subscribe(() => writePref("sidebarOpen", sidebarOpenAtom.get()));
sidebarWidthAtom.subscribe(() => writePref("sidebarWidth", sidebarWidthAtom.get()));
expandedAtom.subscribe(() => writePref("expanded", expandedAtom.get()));
recentAtom.subscribe(() => writePref("recent", recentAtom.get()));

/** Ligaduras: «->» se convierte en «→» al escribir; en el código, ligaduras de la fuente. */
export const textLigaturesAtom = createAtom<boolean>(readPref("ligaturesText", true));
export const codeLigaturesAtom = createAtom<boolean>(readPref("ligaturesCode", true));
textLigaturesAtom.subscribe(() => writePref("ligaturesText", textLigaturesAtom.get()));
codeLigaturesAtom.subscribe(() => writePref("ligaturesCode", codeLigaturesAtom.get()));

export function toggleExpanded(id: ID, open?: boolean) {
  expandedAtom.set((e) => ({ ...e, [id]: open ?? !e[id] }));
}

// ---- Enrutado por hash: #/p/<id> ----

export interface Route {
  pageId: ID | null;
  blockId?: ID; // desplazarse a un bloque
  practica?: boolean; // sección de ejercicios
  cursos?: boolean; // tablero de tarjetas
  cuenta?: boolean; // Mi cuenta
  usuarios?: boolean; // Cuentas de estudiantes, solo del profesor
  buzon?: boolean; // Comentarios de los estudiantes, solo del profesor
  pizarras?: boolean; // Pizarras del profesor
  entrar?: boolean; // pantalla de entrada
  registro?: string; // formulario público de registro
  legal?: "terminos" | "privacidad";
  nf?: boolean; // dirección que no existe
  curso?: string; // curso abierto
  seccion?: string;
  sub?: string;
  examen?: string; // examen que se rinde
  ejercicio?: string;
}

function parseHash(): Route {
  const registro = /^#\/registro\/([\w-]+)/.exec(location.hash);
  if (registro) return { pageId: null, registro: registro[1] };
  if (location.hash.startsWith("#/entrar")) return { pageId: null, entrar: true };
  if (location.hash.startsWith("#/terminos")) return { pageId: null, legal: "terminos" };
  if (location.hash.startsWith("#/privacidad")) return { pageId: null, legal: "privacidad" };
  if (location.hash.startsWith("#/cuenta")) return { pageId: null, cuenta: true };
  if (location.hash.startsWith("#/usuarios")) return { pageId: null, usuarios: true };
  if (location.hash.startsWith("#/comentarios")) return { pageId: null, buzon: true };
  if (location.hash.startsWith("#/pizarras")) return { pageId: null, pizarras: true };
  if (location.hash.startsWith("#/cursos") || location.hash.startsWith("#/profesor")) return { pageId: null, cursos: true };
  const curso = /^#\/curso\/([\w-]+)(?:\/([\w-]+))?(?:\/([^/]+))?/.exec(location.hash);
  if (curso) return { pageId: null, curso: curso[1], seccion: curso[2], sub: curso[3] ? decodeURIComponent(curso[3]) : undefined };
  const examen = /^#\/examen\/([\w-]+)/.exec(location.hash);
  if (examen) return { pageId: null, examen: examen[1] };
  const practica = /^#\/practica(?:\/([\w-]+))?/.exec(location.hash);
  if (practica) return { pageId: null, practica: true, ejercicio: practica[1] };
  const m = /^#\/p\/([\w-]+)(?:#([\w-]+))?/.exec(location.hash);
  if (m) return { pageId: m[1], blockId: m[2] };
  return { pageId: null, nf: (!!location.hash && location.hash !== "#" && location.hash !== "#/") || !["/", "/index.html"].includes(location.pathname) };
}

export const routeAtom = createAtom<Route>(typeof location !== "undefined" ? parseHash() : { pageId: null });
if (typeof window !== "undefined") {
  window.addEventListener("hashchange", () => {
    routeAtom.set(parseHash());
    peekAtom.set(null);
  });
}

export const isNarrow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches;

export function navegarExamen(examen: string) {
  if (isNarrow()) sidebarOpenAtom.set(false);
  history.pushState(null, "", `#/examen/${examen}`);
  routeAtom.set({ pageId: null, examen });
  peekAtom.set(null);
}

export function navegarLegal(legal: "terminos" | "privacidad") {
  if (isNarrow()) sidebarOpenAtom.set(false);
  history.pushState(null, "", `#/${legal}`);
  routeAtom.set({ pageId: null, legal });
}

export function navegarPizarras() {
  if (isNarrow()) sidebarOpenAtom.set(false);
  if (location.hash !== "#/pizarras") history.pushState(null, "", "#/pizarras");
  routeAtom.set({ pageId: null, pizarras: true });
  peekAtom.set(null);
}

export function navegarBuzon() {
  if (isNarrow()) sidebarOpenAtom.set(false);
  if (location.hash !== "#/comentarios") history.pushState(null, "", "#/comentarios");
  routeAtom.set({ pageId: null, buzon: true });
  peekAtom.set(null);
}

export function navegarUsuarios() {
  if (isNarrow()) sidebarOpenAtom.set(false);
  if (location.hash !== "#/usuarios") history.pushState(null, "", "#/usuarios");
  routeAtom.set({ pageId: null, usuarios: true });
  peekAtom.set(null);
}

export function navegarCuenta() {
  if (isNarrow()) sidebarOpenAtom.set(false);
  if (location.hash !== "#/cuenta") history.pushState(null, "", "#/cuenta");
  routeAtom.set({ pageId: null, cuenta: true });
  peekAtom.set(null);
}

export function navegarCursos(opts: { replace?: boolean } = {}) {
  if (isNarrow()) sidebarOpenAtom.set(false);
  if (opts.replace) history.replaceState(null, "", "#/cursos");
  else if (location.hash !== "#/cursos") history.pushState(null, "", "#/cursos");
  routeAtom.set({ pageId: null, cursos: true });
  peekAtom.set(null);
}

export function navegarCurso(curso: string, seccion = "inicio", sub?: string) {
  if (isNarrow()) sidebarOpenAtom.set(false);
  const hash = `#/curso/${curso}/${seccion}${sub ? `/${encodeURIComponent(sub)}` : ""}`;
  if (location.hash !== hash) history.pushState(null, "", hash);
  routeAtom.set({ pageId: null, curso, seccion, sub });
  peekAtom.set(null);
}

export function navegarPractica(ejercicio?: string) {
  if (isNarrow()) sidebarOpenAtom.set(false);
  const hash = `#/practica${ejercicio ? `/${ejercicio}` : ""}`;
  if (location.hash !== hash) history.pushState(null, "", hash);
  routeAtom.set({ pageId: null, practica: true, ejercicio });
  peekAtom.set(null);
}

/** Dentro de un apunte protegido, los enlaces a sus subpáginas se quedan en la misma vista. */
export const navegacionProtegida: { abrir: ((id: ID) => boolean) | null } = { abrir: null };

export function navigate(pageId: ID, opts: { replace?: boolean; blockId?: ID } = {}) {
  if (navegacionProtegida.abrir?.(pageId)) return;
  if (isNarrow()) sidebarOpenAtom.set(false);
  const hash = `#/p/${pageId}${opts.blockId ? `#${opts.blockId}` : ""}`;
  if (opts.replace) history.replaceState(null, "", hash);
  else if (location.hash !== hash) history.pushState(null, "", hash);
  routeAtom.set({ pageId, blockId: opts.blockId });
  peekAtom.set(null);
  recentAtom.set((r) => [pageId, ...r.filter((x) => x !== pageId)].slice(0, 20));
}

/** Estudiante: las páginas se leen, no se editan. */
export const soloLecturaAtom = createAtom<boolean>(false);

/** Fila de BD abierta en vista lateral. */
export const peekAtom = createAtom<ID | null>(null);
/** Apartado del apunte al que hay que llevar al abrirlo, por ejemplo «1.5». */
export const apartadoDestinoAtom = createAtom<string | null>(null);

// ---- Selección de bloques ----

export const selectionAtom = createAtom<ID[]>([]);
export const clearSelection = () => selectionAtom.get().length && selectionAtom.set([]);

// ---- Foco ----

export type FocusPos = number | "start" | "end" | "keep" | { start: number; end: number };
interface FocusTarget {
  focus(pos: FocusPos): void;
}
const editables = new Map<string, FocusTarget>();
let pendingFocus: { key: string; pos: FocusPos; seq: number } | null = null;

/** Se incrementa con cada input del usuario; una petición de foco antigua no mueve el cursor. */
let inputSeq = 0;
export const noteUserInput = () => void inputSeq++;

function applyFocus(t: FocusTarget, req: { key: string; pos: FocusPos; seq: number }) {
  if (pendingFocus !== req) return;
  pendingFocus = null;
  t.focus(req.seq === inputSeq ? req.pos : "keep");
}

export function registerEditable(key: string, t: FocusTarget) {
  editables.set(key, t);
  const req = pendingFocus;
  if (req?.key === key) queueMicrotask(() => applyFocus(t, req));
  return () => {
    if (editables.get(key) === t) editables.delete(key);
  };
}

/**
 * Pide el foco de un editable. Se aplica en una microtarea: la petición suele llegar
 * dentro de una transacción que vuelve a renderizar (y a veces a montar) el editable;
 * React confirma ese render antes, así se enfoca el elemento definitivo y la
 * siguiente tecla del usuario ya llega a él.
 */
export function requestFocus(key: string, pos: FocusPos = "end") {
  clearSelection();
  const req = { key, pos, seq: inputSeq };
  pendingFocus = req;
  queueMicrotask(() => {
    const t = editables.get(key);
    if (t) applyFocus(t, req);
    // Si aún no está montado, registerEditable aplicará la petición.
  });
}

export const titleKey = (pageId: ID) => `title:${pageId}`;

// ---- Avisos ----

export interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}
export const toastsAtom = createAtom<Toast[]>([]);
let toastId = 0;
export function toast(text: string, action?: Toast["action"], ms = 4000) {
  const id = ++toastId;
  toastsAtom.set((t) => [...t, { id, text, action }]);
  setTimeout(() => toastsAtom.set((t) => t.filter((x) => x.id !== id)), ms);
}

// ---- Modales ----

export const searchOpenAtom = createAtom(false);
export const settingsOpenAtom = createAtom(false);
