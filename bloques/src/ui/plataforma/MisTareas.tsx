// Lo que ve el estudiante: sus tareas, y el botón para entregar dentro de un ejercicio.
import { useState } from "react";
import { materiaAtom, materiaDeEjercicio, type Ejercicio } from "../practica/modelo";
import { navegarPractica, routeAtom, useAtom } from "../state";
import { conDatos, datosAtom, sesionAtom } from "./almacen";
import { resumenRevision, revisarEjercicio } from "./evaluar";
import { estadoTarea, notaEjercicio, notaTarea, paraleloDe, type Tarea } from "./modelo";

const verFecha = (iso: string) => new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });

export function MisTareas() {
  const datos = useAtom(datosAtom);
  const route = useAtom(routeAtom);
  const sesion = useAtom(sesionAtom);
  const materia = useAtom(materiaAtom);
  if (sesion.rol !== "estudiante" || !sesion.correo || !materia) return null;
  const paralelo = datos.paralelos.find((p) => p.id === route.curso && p.estudiantes.some((e) => e.correo === sesion.correo));
  if (!paralelo) return null;
  const ejercicios = new Map([...materia.temas, ...(materia.bancoTareas ?? [])].flatMap((u) => u.ejercicios).map((e) => [e.id, e]));
  const tareas = datos.tareas.filter((t) => t.paraleloId === paralelo.id && (estadoTarea(t) === "abierta" || estadoTarea(t) === "cerrada"));
  return (
    <section className="pr-tareas">
      {tareas.length === 0 && <p className="muted">No tienes tareas por ahora.</p>}
      {tareas.map((t) => {
        const estado = estadoTarea(t);
        const nota = notaTarea(datos, t, sesion.correo!);
        return (
          <article key={t.id} className="pr-tarea">
            <div className="pr-unidad-cab">
              <h3>{t.titulo}</h3>
              <span className="muted">
                {estado === "abierta" ? `Cierra ${verFecha(t.cierra)}` : "Cerrada"} · {nota.nota} de {t.puntos}
                {nota.porRevisar > 0 ? " · falta revisión" : ""}
              </span>
            </div>
            <div className="pr-lista">
              {t.ejercicios.map((id) => {
                const entrega = datos.entregas.find((x) => x.tareaId === t.id && x.ejercicioId === id && x.correo === sesion.correo);
                return (
                  <button key={id} className="pr-item" onClick={() => navegarPractica(id)}>
                    <span className={`pr-marca ${entrega ? "resuelto" : ""}`} aria-label={entrega ? "entregado" : "pendiente"} />
                    {ejercicios.get(id)?.titulo ?? id}
                  </button>
                );
              })}
            </div>
            {datos.entregas
              .filter((x) => x.tareaId === t.id && x.correo === sesion.correo && x.comentario)
              .map((x) => (
                <p key={x.ejercicioId} className="pr-comentario">
                  <strong>{ejercicios.get(x.ejercicioId)?.titulo}:</strong> {x.comentario}
                </p>
              ))}
          </article>
        );
      })}
    </section>
  );
}

/** Tareas del estudiante que incluyen este ejercicio, primero la abierta. */
function tareasDe(e: Ejercicio, tareas: Tarea[]) {
  return tareas.filter((t) => t.ejercicios.includes(e.id)).sort((a, b) => Number(estadoTarea(b) === "abierta") - Number(estadoTarea(a) === "abierta"));
}

export function EntregarEjercicio({ ejercicio, codigo }: { ejercicio: Ejercicio; codigo: string }) {
  const datos = useAtom(datosAtom);
  const sesion = useAtom(sesionAtom);
  const [estado, setEstado] = useState("");
  if (sesion.rol !== "estudiante" || !sesion.correo) return null;
  const correo = sesion.correo;
  const paralelo = paraleloDe(datos, correo, materiaDeEjercicio(ejercicio.id));
  if (!paralelo) return null;
  const visibles = datos.tareas.filter((t) => t.paraleloId === paralelo.id && (estadoTarea(t) === "abierta" || estadoTarea(t) === "cerrada"));
  const tarea = tareasDe(ejercicio, visibles)[0];
  if (!tarea) return null;
  const entrega = datos.entregas.find((x) => x.tareaId === tarea.id && x.ejercicioId === ejercicio.id && x.correo === correo);
  const abierta = estadoTarea(tarea) === "abierta";

  const entregar = async () => {
    setEstado("Entregando…");
    let aprobado: boolean | null = null;
    let detalle: string | undefined;
    if (ejercicio.tipo !== "pregunta") {
      const r = await revisarEjercicio(ejercicio, codigo);
      aprobado = r.aprobado;
      detalle = resumenRevision(r);
    }
    // Una entrega nueva reemplaza a la anterior, y su revisión deja de valer.
    await conDatos((b) => b.guardarEntrega({ tareaId: tarea.id, ejercicioId: ejercicio.id, correo, codigo, enviada: new Date().toISOString(), aprobado, detalle }));
    setEstado("");
  };

  const nota = notaEjercicio(entrega, tarea);
  return (
    <div className="pr-entrega">
      <strong>{tarea.titulo}</strong>
      <span className="muted"> · {abierta ? `cierra ${verFecha(tarea.cierra)}` : "cerrada"}</span>
      {entrega && (
        <p className="pr-entregado" role="status">
          Entregado {verFecha(entrega.enviada)}
          {nota === null ? " · pendiente de revisión" : ` · nota ${Math.round(nota * 100) / 100}`}
        </p>
      )}
      {entrega?.comentario && <p className="pr-comentario">Comentario: {entrega.comentario}</p>}
      {abierta && (
        <div className="pr-acciones">
          <button className="btn sm primary" onClick={() => void entregar()} disabled={!!estado || !codigo.trim()}>
            {entrega ? "Entregar de nuevo" : "Entregar"}
          </button>
          {estado && <span className="muted py-estado">{estado}</span>}
        </div>
      )}
    </div>
  );
}
