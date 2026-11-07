// Las páginas son apuntes privados de cada persona. En la demostración todas comparten este navegador,
// así que aquí se recuerda de quién es cada una. Con cuentas reales, cada cuenta tendrá su propio espacio.
import * as A from "../../core/actions";
import { materiaAtom } from "../practica/modelo";
import { readPref, writePref } from "../state";
import { sesionAtom } from "./almacen";

export const PROFESOR = "profesor";

const leer = () => readPref<Record<string, string>>("duenos", {});
const yo = () => {
  const s = sesionAtom.get();
  return s.rol === "estudiante" && s.correo ? s.correo : PROFESOR;
};

/** Toda página nueva queda a nombre de quien la creó. */
export function registrarPaginas(dueno = yo()) {
  if (!materiaAtom.get()) return;
  const duenos = leer();
  let cambio = false;
  for (const id of A.getSpace().pages) {
    if (!duenos[id]) {
      duenos[id] = dueno;
      cambio = true;
    }
  }
  if (cambio) writePref("duenos", duenos);
}

export function puedeVerPagina(id: string | null | undefined): boolean {
  if (!id || !materiaAtom.get()) return true;
  const raiz = A.breadcrumbs(id)[0]?.id ?? id;
  // Sin dueño registrado: la acaba de crear quien está usando la app.
  return (leer()[raiz] ?? yo()) === yo();
}

/** Apuntes del profesor, para referenciarlos desde un módulo. */
export const esPizarra = (id?: string) => !!id && !!A.getBlock(id)?.format.pizarra;

export function apuntesDelProfesor(): { id: string; titulo: string; nivel: number }[] {
  const duenos = leer();
  const salida: { id: string; titulo: string; nivel: number }[] = [];
  const recorrer = (id: string, nivel: number) => {
    const b = A.getBlock(id);
    if (!b?.alive) return;
    salida.push({ id, titulo: A.pageTitle(b) || "Sin título", nivel });
    for (const hijo of A.childPages(id)) recorrer(hijo.id, nivel + 1);
  };
  for (const id of A.getSpace().pages) if ((duenos[id] ?? PROFESOR) === PROFESOR) recorrer(id, 0);
  return salida;
}
