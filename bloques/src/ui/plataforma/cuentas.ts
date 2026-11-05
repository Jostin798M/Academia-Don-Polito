// Cuentas e inicio de sesión. Las crea el profesor o las genera un formulario de registro suyo.
// Todo se verifica en el servidor (plataforma/api.mjs); con Supabase se cambia este archivo y almacen.ts.
import { createAtom, recentAtom, readPref, routeAtom, writePref } from "../state";
import { api, ErrorApi } from "./api";
import { datosAtom, recargarDatos, sesionAtom, type Sesion } from "./almacen";
import { DATOS_VACIOS, type Datos } from "./modelo";
import { cargarMaterialProfesor, prepararApuntesDeCursos } from "./material";
import { conTransicion, transicionAtom } from "./TransicionSesion";

export { LARGO_MINIMO, REGLAS, validarClave } from "./reglasClave";

export { ErrorApi as ErrorCuenta };

const normalizar = (correo: string) => correo.trim().toLowerCase();

export interface Dispositivo {
  id: string;
  etiqueta: string;
  inicio: number;
  actividad: number;
  actual: boolean;
}

export interface DispositivoUsado {
  id: string;
  etiqueta: string;
  primero: number;
  ultimo: number;
  accesos: number;
}

export interface Usuario {
  correo: string;
  nombre: string;
  rol: "profesor" | "estudiante";
  estado: "pendiente" | "activo";
  dispositivos: Dispositivo[];
  historial: DispositivoUsado[];
}

export interface Credencial {
  nombre: string;
  correo: string;
  clave: string;
}

export const usuariosAtom = createAtom<Usuario[]>([]);
const configuradoAtom = createAtom(true);
export const hayProfesor = () => configuradoAtom.get();

/** Identifica este navegador para contar sus sesiones como un solo dispositivo. */
function idDispositivo(): string {
  let id = readPref<string>("dispositivo", "");
  if (!id) {
    id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("");
    writePref("dispositivo", id);
  }
  return id;
}

/** Quita lo que versiones anteriores guardaban en el navegador. */
function limpiarRestosLocales() {
  for (const k of ["cuentasDemo", "credencialesTemporales", "intentosAcceso"]) localStorage.removeItem(`bloques:${k}`);
}

/** Lo que el profesor ya tenía en su navegador pasa al servidor la primera vez. */
async function importarCursosLocales() {
  const locales = readPref<Partial<Datos>>("plataformaDemo", {});
  if (!locales.paralelos?.length) return;
  await api("/api/demo", { accion: "importar", datos: { ...DATOS_VACIOS, ...locales } });
  localStorage.removeItem("bloques:plataformaDemo");
  await recargarDatos();
}

/** Carga su material y deja disponibles para los estudiantes los apuntes referenciados en sus módulos. */
async function prepararProfesor() {
  try {
    await cargarMaterialProfesor();
    await prepararApuntesDeCursos();
  } catch (e) {
    console.warn("No se pudo preparar el material", e);
  }
}

// ---- Sesión ----

/** Pregunta al servidor quién tiene la sesión. Se llama al arrancar. */
export async function comprobarSesion() {
  limpiarRestosLocales();
  try {
    const r = await api<{ sesion: Sesion | null; configurado: boolean }>("/api/sesion");
    configuradoAtom.set(r.configurado);
    // Si este navegador creía tener sesión y ya no la tiene, se explica por qué se cerró.
    if (r.sesion) sesionAtom.set(r.sesion);
    else if (sesionAtom.get().rol !== "anonimo") sesionAtom.set({ rol: "anonimo", motivo: "expirada" });
    if (r.sesion && !r.sesion.debeCambiar) {
      await recargarDatos();
      if (r.sesion.rol === "profesor") void prepararProfesor();
    }
  } catch {
    sesionAtom.set({ rol: "anonimo" });
  }
}

export async function iniciarSesion(correo: string, clave: string) {
  const r = await api<{ sesion: Sesion }>("/api/entrar", { correo: normalizar(correo), clave, dispositivo: idDispositivo() });
  await conTransicion("entrar", r.sesion.nombre ?? "", () => sesionAtom.set(r.sesion));
  // Lo que puede ver depende de quién entró.
  window.dispatchEvent(new Event("acceso-cambio"));
  if (r.sesion.debeCambiar) return;
  await recargarDatos();
  if (r.sesion.rol === "profesor") {
    await importarCursosLocales();
    void prepararProfesor();
  }
}

/** Limpia esta pestaña. Lo llama quien ya sabe que la sesión terminó. */
export function cerrarSesion(motivo?: "expirada") {
  sesionAtom.set({ rol: "anonimo", motivo });
  datosAtom.set(DATOS_VACIOS);
  usuariosAtom.set([]);
  recentAtom.set([]);
  limpiarVista();
  window.dispatchEvent(new Event("acceso-cambio"));
}

/** Cierre pedido por la persona: el servidor invalida la sesión al instante; la animación es solo visual. */
export async function salir() {
  const nombre = sesionAtom.get().nombre ?? "";
  writePref("sesionDemo", { rol: "anonimo" });
  void api("/api/salir", {}).catch(() => {});
  await conTransicion("salir", nombre, () => cerrarSesion());
}

/** La dirección deja de apuntar a lo que se estaba viendo. */
function limpiarVista() {
  history.replaceState(null, "", "#/entrar");
  routeAtom.set({ pageId: null, entrar: true });
}

/** Avisa al servidor de la actividad y cierra aquí si la sesión terminó: por inactividad o porque el profesor la cerró. */
export function vigilarSesion() {
  let hubo = true;
  const marcar = () => {
    hubo = true;
  };
  const revisar = async () => {
    if (transicionAtom.get()) return;
    try {
      const r = await api<{ sesion: Sesion | null }>(hubo ? "/api/sesion?activo=1" : "/api/sesion");
      hubo = false;
      if (!r.sesion && sesionAtom.get().rol !== "anonimo") cerrarSesion("expirada");
    } catch {
      // Sin conexión con el servidor: se reintenta en la siguiente vuelta.
    }
  };
  const eventos = ["pointerdown", "keydown"];
  for (const e of eventos) window.addEventListener(e, marcar, { passive: true });
  const reloj = setInterval(() => void revisar(), 20_000);
  const alVolver = () => {
    if (document.visibilityState === "visible") void revisar();
  };
  document.addEventListener("visibilitychange", alVolver);
  void revisar();
  return () => {
    for (const e of eventos) window.removeEventListener(e, marcar);
    clearInterval(reloj);
    document.removeEventListener("visibilitychange", alVolver);
  };
}

// ---- De cada persona ----

export async function cambiarContrasena(actual: string, nueva: string) {
  const r = await api<{ sesion: Sesion }>("/api/clave", { actual, nueva });
  sesionAtom.set(r.sesion);
  window.dispatchEvent(new Event("acceso-cambio"));
  await recargarDatos();
}

export async function cambiarNombre(nombre: string) {
  if (!nombre.trim()) return;
  const r = await api<{ sesion: Sesion }>("/api/nombre", { nombre: nombre.trim() });
  sesionAtom.set(r.sesion);
}

/** Copia de los datos de la persona, para ejercer su derecho de acceso. */
export async function misDatos() {
  const { dispositivos } = await api<{ dispositivos: Omit<DispositivoUsado, "id">[] }>("/api/mis-dispositivos");
  const s = sesionAtom.get();
  const d = datosAtom.get();
  const correo = s.correo ?? "";
  return {
    generado: new Date().toISOString(),
    cuenta: { correo, nombre: s.nombre, rol: s.rol },
    cursos: d.paralelos.filter((p) => p.estudiantes.some((e) => e.correo === correo)).map((p) => ({ materia: p.materia, paralelo: p.nombre, periodo: p.periodo })),
    entregas: d.entregas.filter((e) => e.correo === correo),
    intentosDeExamen: d.intentos.filter((i) => i.correo === correo).map((i) => ({ examen: i.examenId, inicio: i.inicio, enviado: i.enviado, respuestas: i.respuestas, comentario: i.comentario, eventos: i.eventos })),
    progreso: readPref(`practica:${correo}`, {}),
    dispositivos,
  };
}

// ---- Del profesor ----

export async function recargarUsuarios() {
  const r = await api<{ usuarios: Usuario[] }>("/api/usuarios");
  usuariosAtom.set(r.usuarios);
}

export const tieneCuenta = (correo: string) => usuariosAtom.get().some((u) => u.correo === normalizar(correo));
export const esCuentaDeProfesor = (correo: string) => usuariosAtom.get().some((u) => u.correo === normalizar(correo) && u.rol === "profesor");
export function estadoDeAcceso(correo: string): "sin cuenta" | "pendiente" | "activo" {
  return usuariosAtom.get().find((u) => u.correo === normalizar(correo))?.estado ?? "sin cuenta";
}

/** Crea las cuentas que falten con contraseña temporal. Las que ya existen no se tocan. */
export async function crearCuentas(lista: { correo: string; nombre: string }[]) {
  const r = await api<{ creadas: Credencial[]; existentes: number; omitidos: number; usuarios: Usuario[] }>("/api/usuarios", { lista });
  usuariosAtom.set(r.usuarios);
  return r;
}

/** Las contraseñas temporales vigentes: copiar no cambia ninguna. */
export async function credencialesDe(correos: string[]) {
  const r = await api<{ credenciales: Credencial[] }>("/api/usuarios/credenciales", { correos });
  return r.credenciales;
}

/** Sustituye la contraseña por una temporal y cierra sus sesiones. Sus notas y entregas se conservan. */
export async function restablecerAcceso(correo: string, nombre: string): Promise<Credencial> {
  const r = await api<{ credencial: Credencial; usuarios: Usuario[] }>("/api/usuarios/restablecer", { correo, nombre });
  usuariosAtom.set(r.usuarios);
  return r.credencial;
}

export async function eliminarCuenta(correo: string) {
  const r = await api<{ usuarios: Usuario[] }>("/api/usuarios/eliminar", { correo });
  usuariosAtom.set(r.usuarios);
  await recargarDatos();
}

export async function desconectar(correo: string, dispositivo?: string) {
  const r = await api<{ usuarios: Usuario[] }>("/api/usuarios/desconectar", { correo, dispositivo });
  usuariosAtom.set(r.usuarios);
}

/** Borra del historial un dispositivo sin sesión abierta. */
export async function olvidarDispositivo(correo: string, dispositivo: string) {
  const r = await api<{ usuarios: Usuario[] }>("/api/usuarios/dispositivo/olvidar", { correo, dispositivo });
  usuariosAtom.set(r.usuarios);
}

let enlacePublico: string | null = null;
/** Si hay un túnel activo, las credenciales llevan su dirección aunque el profesor entre por localhost. */
export async function actualizarEnlace() {
  try {
    enlacePublico = (await api<{ enlace: string | null }>("/api/enlace")).enlace;
  } catch {
    enlacePublico = null;
  }
}
export const enlaceDeEntrada = () => `${enlacePublico ?? location.origin}/`;

export const textoCredencial = (c: Credencial) => `Academia Don Polito\nEntrada: ${enlaceDeEntrada()}\nCorreo: ${c.correo}\nContraseña: ${c.clave}`;
export const textoCredenciales = (lista: Credencial[]) => lista.map(textoCredencial).join("\n\n");

if (typeof window !== "undefined") {
  window.addEventListener("sesion-caducada", () => {
    if (sesionAtom.get().rol !== "anonimo") cerrarSesion("expirada");
  });
  // Cerrar sesión en una pestaña la cierra en las demás.
  window.addEventListener("storage", (e) => {
    if (e.key !== "bloques:sesionDemo" || !e.newValue) return;
    const nueva = JSON.parse(e.newValue) as Sesion;
    if (nueva.rol === "anonimo" && sesionAtom.get().rol !== "anonimo") cerrarSesion();
    else if (nueva.rol !== "anonimo" && sesionAtom.get().rol === "anonimo") void comprobarSesion();
  });
}
