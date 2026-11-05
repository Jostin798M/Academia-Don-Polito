// Acceso por parcial: el curso se vende por parcial y cada estudiante tiene los que compró.
import { Selector } from "../Selector";
import { useAtom } from "../state";
import { conDatos, datosAtom } from "./almacen";
import { PARCIALES, type IdParcial, type Paralelo } from "./modelo";

const alternar = (lista: IdParcial[], id: IdParcial) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);

/** Elección de parciales. La usan el formulario de creación y cada estudiante. */
export function SeleccionParciales({ valor, cambiar, etiqueta }: { valor: IdParcial[]; cambiar: (v: IdParcial[]) => void; etiqueta?: string }) {
  return (
    <span className="pa-opciones" role="group" aria-label={etiqueta ?? "Parciales con acceso"}>
      {PARCIALES.map((p) => (
        <button key={p.id} type="button" className="pa-opcion" aria-pressed={valor.includes(p.id)} onClick={() => cambiar(alternar(valor, p.id))}>
          <span aria-hidden="true" className="pa-marca" />
          {p.nombre}
        </button>
      ))}
    </span>
  );
}

/** Cambia lo que tiene un estudiante en un curso. Parte siempre de lo último guardado. */
export function guardarParciales(paraleloId: string, correo: string, parciales: IdParcial[]) {
  return conDatos(async (b) => {
    const p = datosAtom.get().paralelos.find((x) => x.id === paraleloId);
    if (!p) return;
    await b.guardarParalelo({ ...p, estudiantes: p.estudiantes.map((e) => (e.correo === correo ? { ...e, parciales } : e)) });
  });
}

export function AccesoEstudiante({ paralelo, correo, nombre }: { paralelo: Paralelo; correo: string; nombre: string }) {
  useAtom(datosAtom);
  const e = paralelo.estudiantes.find((x) => x.correo === correo);
  const valor = e?.parciales ?? [];
  return <SeleccionParciales valor={valor} etiqueta={`Parciales de ${nombre} en ${paralelo.nombre}`} cambiar={(v) => void guardarParciales(paralelo.id, correo, v)} />;
}

/** A qué parcial pertenece un módulo o un examen. */
export function SelectorParcial({ valor, cambiar, etiqueta }: { valor?: string; cambiar: (v: IdParcial | undefined) => void; etiqueta: string }) {
  return (
    <Selector aria-label={etiqueta} value={valor ?? "todos"} onChange={(e) => cambiar(e.target.value === "todos" ? undefined : (e.target.value as IdParcial))}>
      {PARCIALES.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nombre}
        </option>
      ))}
      <option value="todos">Todo el curso</option>
    </Selector>
  );
}

/** Oculta o muestra una sección entera a los estudiantes. */
export function ControlSeccion({ curso, seccion, nombre }: { curso: Paralelo; seccion: string; nombre: string }) {
  const oculta = !!curso.seccionesOcultas?.includes(seccion);
  const alternar = () =>
    void conDatos(async (b) => {
      const p = datosAtom.get().paralelos.find((x) => x.id === curso.id);
      if (!p) return;
      const lista = p.seccionesOcultas ?? [];
      await b.guardarParalelo({ ...p, seccionesOcultas: lista.includes(seccion) ? lista.filter((x) => x !== seccion) : [...lista, seccion] });
    });
  return (
    <div className={`oc-seccion${oculta ? " oculta" : ""}`}>
      <span>{oculta ? `${nombre} está oculta: los estudiantes no ven esta sección.` : `${nombre} está visible para los estudiantes.`}</span>
      <button className="btn sm" onClick={alternar}>
        {oculta ? "Mostrar sección" : "Ocultar sección"}
      </button>
    </div>
  );
}
