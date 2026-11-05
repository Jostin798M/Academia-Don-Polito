// Barra inferior para el teléfono: lo más usado, al alcance del pulgar.
import { Icon } from "../icons";
import { navegarCuenta, navegarCursos, routeAtom, searchOpenAtom, sidebarOpenAtom, useAtom } from "../state";

export function NavMovil() {
  const route = useAtom(routeAtom);
  const abierto = useAtom(sidebarOpenAtom);
  // Durante un examen no se ofrece salir.
  if (route.examen) return null;
  const elementos = [
    { id: "cursos", texto: "Cursos", icono: <Icon.home />, activo: !!route.cursos || !!route.curso, accion: () => navegarCursos() },
    { id: "buscar", texto: "Buscar", icono: <Icon.search />, activo: false, accion: () => searchOpenAtom.set(true) },
    { id: "apuntes", texto: "Apuntes", icono: <Icon.page />, activo: abierto, accion: () => sidebarOpenAtom.set(!abierto) },
    { id: "cuenta", texto: "Cuenta", icono: <Icon.settings />, activo: !!route.cuenta, accion: () => navegarCuenta() },
  ];
  return (
    <nav className="nav-movil" aria-label="Navegación principal">
      {elementos.map((e) => (
        <button key={e.id} className={e.activo ? "activo" : ""} onClick={e.accion} aria-current={e.activo ? "page" : undefined}>
          {e.icono}
          <span>{e.texto}</span>
        </button>
      ))}
    </nav>
  );
}
