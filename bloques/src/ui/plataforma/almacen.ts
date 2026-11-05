// Capa de datos de la plataforma. Toda la interfaz pasa por `Backend`:
// hoy habla con el servidor local (plataforma/api.mjs); con Supabase se cambia aquí, sin tocar las pantallas.
import { createAtom, readPref, writePref } from "../state";
import { api } from "./api";
import { DATOS_VACIOS, type Datos, type Entrega, type Paralelo, type Tarea } from "./modelo";
import { type Examen, type Intento } from "./examenes";

export interface Backend {
  cargar(): Promise<Datos>;
  guardarParalelo(p: Paralelo): Promise<void>;
  guardarTarea(t: Tarea): Promise<void>;
  borrarTarea(id: string): Promise<void>;
  guardarEntrega(e: Entrega): Promise<void>;
  guardarExamen(e: Examen): Promise<void>;
  borrarExamen(id: string): Promise<void>;
  /** Del profesor: guarda el intento completo. */
  guardarIntento(i: Intento): Promise<void>;
  /** Del estudiante: solo sus respuestas. Devuelve lo guardado, con el vencimiento vigente. */
  guardarAvance(i: Intento): Promise<Intento>;
  leerIntento(id: string): Promise<Intento | undefined>;
}

const op = <T = unknown>(nombre: string, cuerpo: unknown) => api<T>(`/api/datos/${nombre}`, cuerpo);

class BackendServidor implements Backend {
  async cargar() {
    return { ...DATOS_VACIOS, ...(await api<Partial<Datos>>("/api/datos")) };
  }
  async guardarParalelo(p: Paralelo) {
    await op("guardarParalelo", p);
  }
  async guardarTarea(t: Tarea) {
    await op("guardarTarea", t);
  }
  async borrarTarea(id: string) {
    await op("borrarTarea", { id });
  }
  async guardarEntrega(e: Entrega) {
    await op("guardarEntrega", e);
  }
  async guardarExamen(e: Examen) {
    await op("guardarExamen", e);
  }
  async borrarExamen(id: string) {
    await op("borrarExamen", { id });
  }
  async guardarIntento(i: Intento) {
    await op("guardarIntento", i);
  }
  async guardarAvance(i: Intento) {
    return op<Intento>("guardarAvance", i);
  }
  async leerIntento(id: string) {
    return (await api<{ intento: Intento | null }>(`/api/intento?id=${encodeURIComponent(id)}`)).intento ?? undefined;
  }
}

export const backend: Backend = new BackendServidor();
export const datosAtom = createAtom<Datos>(DATOS_VACIOS);
/** Falso hasta la primera lectura: mientras tanto se muestra la estructura de la página. */
export const datosListosAtom = createAtom(false);

let firmaAcceso = "";

export async function recargarDatos() {
  try {
    const d = await backend.cargar();
    datosAtom.set(d);
    // Si cambiaron sus parciales, el material permitido también cambió.
    const firma = (d as Datos & { permitidas?: string }).permitidas ?? "";
    if (firma !== firmaAcceso) {
      firmaAcceso = firma;
      window.dispatchEvent(new Event("acceso-cambio"));
    }
  } catch {
    // Sin sesión o sin conexión: la pantalla de entrada o la vigilancia de la sesión se encargan.
  }
  datosListosAtom.set(true);
}

// Los cambios van en fila: con la red de por medio, dos guardados seguidos no deben pisarse.
let cola: Promise<unknown> = Promise.resolve();

export function conDatos(accion: (b: Backend) => Promise<void>): Promise<void> {
  const turno = cola.then(async () => {
    await accion(backend);
    await recargarDatos();
  });
  cola = turno.catch(() => {});
  return turno;
}

export const nuevoId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).slice(0, 13);

// ---- Sesión actual; las cuentas están en cuentas.ts ----

export interface Sesion {
  rol: "profesor" | "estudiante" | "anonimo";
  correo?: string;
  nombre?: string;
  debeCambiar?: boolean;
  inicio?: number;
  actividad?: number;
  /** Por qué se cerró, para explicarlo en la entrada. */
  motivo?: "expirada";
}

// Una sesión guardada sin correo viene de la demostración anterior, sin cuentas: hay que entrar otra vez.
const guardada = readPref<Sesion>("sesionDemo", { rol: "anonimo" });
export const sesionAtom = createAtom<Sesion>(guardada.correo && guardada.inicio ? guardada : { rol: "anonimo" });
sesionAtom.subscribe(() => writePref("sesionDemo", sesionAtom.get()));
