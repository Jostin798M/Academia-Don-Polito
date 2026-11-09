// Piezas del profesor dentro de un curso: resumen, estudiantes, publicación, tareas y calificaciones.
import { useEffect, useMemo, useState } from "react";
import type { Ejercicio, Materia } from "../practica/modelo";
import { toast, useAtom } from "../state";
import { conDatos, nuevoId } from "./almacen";
import { Hoja } from "./Hoja";
import { AccesoEstudiante, ControlSeccion, SeleccionParciales } from "./Parciales";
import { Selector } from "../Selector";
import { crearCuentas, estadoDeAcceso, recargarUsuarios, restablecerAcceso, usuariosAtom, type Credencial } from "./cuentas";
import { copiar, credencialesVigentes, textoDe } from "./Usuarios";
import { confirmDialog } from "../Dialog";
import { resumenRevision, revisarEjercicio } from "./evaluar";
import { notaExamen, puntosExamen } from "./examenes";
import {
  calificacionesCsv,
  estadoTarea,
  leerListaBlanca,
  parcialDeTema,
  PARCIALES,
  type IdParcial,
  notaEjercicio,
  notaTarea,
  puntosPorEjercicio,
  validarTarea,
  type Datos,
  type Entrega,
  type EstadoTarea,
  type Paralelo,
  type Tarea,
} from "./modelo";
import { Icon } from "../icons";

const ETIQUETA: Record<EstadoTarea, string> = { borrador: "Borrador", programada: "Programada", abierta: "Abierta", cerrada: "Cerrada" };

/** Valor para un campo datetime-local, en la hora de quien lo usa. */
const aLocal = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const verFecha = (iso: string) => new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });
const redondear = (n: number) => Math.round(n * 100) / 100;

export function Resumen({ datos, paralelo, abrir }: { datos: Datos; paralelo: Paralelo; abrir: (t: string, c: string) => void }) {
  const tareas = datos.tareas.filter((t) => t.paraleloId === paralelo.id);
  const pendientes = tareas.flatMap((t) =>
    paralelo.estudiantes.filter((e) => notaTarea(datos, t, e.correo).porRevisar > 0).map((e) => ({ t, e })),
  );
  const abiertas = tareas.filter((t) => estadoTarea(t) === "abierta");
  return (
    <>
      <div className="pf-datos">
        <div>
          <strong>{paralelo.estudiantes.length}</strong> estudiantes
        </div>
        <div>
          <strong>{abiertas.length}</strong> tareas abiertas
        </div>
        <div>
          <strong>{pendientes.length}</strong> por revisar
        </div>
      </div>
      <h2>Por revisar a mano</h2>
      {pendientes.length === 0 && <p className="muted">No hay entregas pendientes de revisión.</p>}
      {pendientes.map(({ t, e }) => (
        <button key={t.id + e.correo} className="pr-item pf-fila" onClick={() => abrir(t.id, e.correo)}>
          {e.nombre} <span className="muted">· {t.titulo}</span>
        </button>
      ))}
      <h2>Tareas abiertas</h2>
      {abiertas.length === 0 && <p className="muted">No hay tareas abiertas.</p>}
      {abiertas.map((t) => {
        const hechas = paralelo.estudiantes.filter((e) => notaTarea(datos, t, e.correo).entregados === t.ejercicios.length).length;
        return (
          <p key={t.id} className="pf-tarea-linea">
            <strong>{t.titulo}</strong> <span className="muted">cierra {verFecha(t.cierra)} · {hechas} de {paralelo.estudiantes.length} completas</span>
          </p>
        );
      })}
    </>
  );
}

function PanelCredenciales({ lista, cerrar }: { lista: Credencial[]; cerrar: () => void }) {
  const [copiada, setCopiada] = useState<string | null>(null);
  const hacerCopia = async (id: string, texto: string) => {
    await copiar(texto);
    setCopiada(id);
    toast("Copiado");
  };
  return (
    <section className="cr-panel" aria-label="Credenciales nuevas">
      <header>
        <div>
          <h3>Credenciales para entregar</h3>
          <p className="muted">Siguen disponibles aquí y en Usuarios hasta el primer ingreso de cada estudiante, cuando creará su propia contraseña.</p>
        </div>
        <div className="pr-acciones">
          <button className="btn sm primary" onClick={() => void hacerCopia("todas", textoDe(lista))}>
            {copiada === "todas" ? "Copiadas" : lista.length > 1 ? `Copiar las ${lista.length}` : "Copiar"}
          </button>
          <button className="btn ghost sm" onClick={cerrar}>
            Ya las guardé
          </button>
        </div>
      </header>
      <ul>
        {lista.map((c) => (
          <li key={c.correo}>
            <span className="cr-persona">
              <strong>{c.nombre}</strong>
              <small>{c.correo}</small>
            </span>
            <code>{c.clave}</code>
            <button className="btn ghost xs" aria-label={`Copiar credenciales de ${c.nombre}`} onClick={() => void hacerCopia(c.correo, textoDe([c]))}>
              {copiada === c.correo ? "Copiado" : "Copiar"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Estudiantes({ paralelo }: { paralelo: Paralelo }) {
  // Se vuelve a dibujar cuando cambian las cuentas.
  useAtom(usuariosAtom);
  useEffect(() => {
    void recargarUsuarios();
  }, []);
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const [nuevas, setNuevas] = useState<Credencial[]>([]);
  const [parcialesNuevos, setParcialesNuevos] = useState<IdParcial[]>([]);
  const agregarCredenciales = (lista: Credencial[]) => setNuevas((a) => [...lista, ...a.filter((x) => !lista.some((c) => c.correo === x.correo))]);
  const agregar = async () => {
    const { validos, invalidos } = leerListaBlanca(texto);
    const existentes = new Set(paralelo.estudiantes.map((e) => e.correo));
    const nuevos = validos.filter((e) => !existentes.has(e.correo));
    const r = nuevos.length ? await crearCuentas(nuevos) : { creadas: [] as Credencial[], omitidos: 0, usuarios: usuariosAtom.get() };
    const profesor = new Set(r.usuarios.filter((u) => u.rol === "profesor").map((u) => u.correo));
    const aceptados = nuevos.filter((e) => !profesor.has(e.correo));
    await conDatos((b) => b.guardarParalelo({ ...paralelo, estudiantes: [...paralelo.estudiantes, ...aceptados.map((e) => ({ ...e, parciales: parcialesNuevos }))] }));
    agregarCredenciales(r.creadas);
    setTexto(invalidos.join("\n"));
    setAviso(`${aceptados.length} agregados, ${r.creadas.length} con cuenta nueva.${invalidos.length ? ` ${invalidos.length} con correo inválido: corrígelos abajo.` : ""}${r.omitidos ? " Se omitió la cuenta del profesor." : ""}`);
  };
  // Sacar a alguien del curso no borra su cuenta: eso se hace en Usuarios.
  const quitar = async (correo: string) => {
    await conDatos((b) => b.guardarParalelo({ ...paralelo, estudiantes: paralelo.estudiantes.filter((e) => e.correo !== correo) }));
    setNuevas((a) => a.filter((c) => c.correo !== correo));
  };
  const credencialesDe = async (e: { correo: string; nombre: string }) => {
    const estado = estadoDeAcceso(e.correo);
    if (estado === "activo" && !(await confirmDialog(`${e.nombre} ya tiene una contraseña propia. ¿Reemplazarla por una temporal? Sus notas y entregas se conservan.`, { confirmLabel: "Reemplazar" }))) return;
    const lista = estado === "pendiente" ? await credencialesVigentes([e]) : [await restablecerAcceso(e.correo, e.nombre)];
    agregarCredenciales(lista);
    await copiar(textoDe(lista));
    toast(`Credenciales de ${e.nombre} copiadas`);
  };
  const pendientes = paralelo.estudiantes.filter((e) => estadoDeAcceso(e.correo) !== "activo");
  const copiarPendientes = async () => {
    const sinCuenta = pendientes.filter((e) => estadoDeAcceso(e.correo) === "sin cuenta");
    const vigentes = await credencialesVigentes(pendientes.filter((e) => estadoDeAcceso(e.correo) === "pendiente"));
    const lista = [...vigentes];
    for (const e of sinCuenta) lista.push(await restablecerAcceso(e.correo, e.nombre));
    agregarCredenciales(lista);
    await copiar(textoDe(lista));
    toast(`${lista.length} credenciales copiadas`);
  };
  const ESTADOS = { activo: ["abierta", "Activo"], pendiente: ["borrador", "Sin primer ingreso"], "sin cuenta": ["borrador", "Sin cuenta"] } as const;
  return (
    <>
      <h2>Estudiantes del paralelo</h2>
      <p className="muted">Tú creas las cuentas: nadie puede registrarse por su cuenta. Agrega a tus estudiantes y entrégales sus credenciales.</p>
      <label className="py-entradas">
        <span>Pega uno o varios correos. El nombre es opcional</span>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={4} spellCheck={false} />
      </label>
      <div className="pa-nuevos">
        <span>Parciales que compraron</span>
        <SeleccionParciales valor={parcialesNuevos} cambiar={setParcialesNuevos} etiqueta="Parciales de los estudiantes nuevos" />
      </div>
      <div className="pr-acciones">
        <button className="btn sm primary" disabled={!texto.trim()} onClick={() => void agregar()}>
          Crear cuentas
        </button>
        {pendientes.length > 0 && (
          <button className="btn sm" onClick={() => void copiarPendientes()} title="Copia las credenciales de quienes no han entrado">
            Copiar credenciales de {pendientes.length} sin primer ingreso
          </button>
        )}
        {aviso && <span className="muted" role="status">{aviso}</span>}
      </div>
      {nuevas.length > 0 && <PanelCredenciales lista={nuevas} cerrar={() => setNuevas([])} />}
      <div className="pf-scroll">
        <table className="pf-tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Acceso</th>
              <th>Parciales</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {paralelo.estudiantes.map((e) => {
              const estado = estadoDeAcceso(e.correo);
              return (
                <tr key={e.correo}>
                  <td>{e.nombre}</td>
                  <td>{e.correo}</td>
                  <td>
                    <span className={`pf-estado ${ESTADOS[estado][0]}`}>{ESTADOS[estado][1]}</span>
                  </td>
                  <td>
                    <AccesoEstudiante paralelo={paralelo} correo={e.correo} nombre={e.nombre} />
                  </td>
                  <td className="der pf-nowrap">
                    <button className="btn ghost xs" aria-label={`Nuevas credenciales de ${e.nombre}`} title="Copia las credenciales" onClick={() => void credencialesDe(e)}>
                      Copiar credenciales
                    </button>
                    <button className="btn ghost xs" onClick={() => void quitar(e.correo)}>
                      Quitar
                    </button>
                  </td>
                </tr>
              );
            })}
            {paralelo.estudiantes.length === 0 && (
              <tr>
                <td colSpan={5} className="muted">
                  Aún no hay estudiantes.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function Publicacion({ materia, paralelo }: { materia: Materia; paralelo: Paralelo }) {
  const cambiar = (tema: number, valor: string | null) =>
    void conDatos((b) => b.guardarParalelo({ ...paralelo, temas: { ...paralelo.temas, [tema]: valor } }));
  return (
    <>
      <h2>Publicación de temas</h2>
      <p className="muted">Sin fecha, el tema está oculto para este paralelo. Sus ejercicios se muestran desde la fecha indicada, solo a quienes tengan su parcial.</p>
      <table className="pf-tabla">
        <tbody>
          {materia.temas.map((u) => (
            <tr key={u.tema}>
              <td>
                Tema {u.tema} · {u.titulo}
              </td>
              <td>
                <Selector
                  aria-label={`Parcial de la Tema ${u.tema}`}
                  value={parcialDeTema(paralelo, u.tema)}
                  onChange={(e) => {
                    // Se lee ya: el guardado va en fila y el campo vuelve a su valor hasta que termine.
                    const parcial = e.target.value as IdParcial;
                    void conDatos((b) => b.guardarParalelo({ ...paralelo, parcialTemas: { ...paralelo.parcialTemas, [u.tema]: parcial } }));
                  }}
                >
                  {PARCIALES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre}
                    </option>
                  ))}
                </Selector>
              </td>
              <td className="der">
                <input
                  type="datetime-local"
                  aria-label={`Publicar la Tema ${u.tema} desde`}
                  value={aLocal(paralelo.temas[u.tema])}
                  onChange={(e) => cambiar(u.tema, e.target.value ? new Date(e.target.value).toISOString() : null)}
                />
                <button className="btn ghost xs" onClick={() => cambiar(u.tema, new Date().toISOString())}>
                  Publicar ahora
                </button>
                <button className="btn ghost xs" onClick={() => cambiar(u.tema, null)} disabled={!paralelo.temas[u.tema]}>
                  Ocultar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

export function Tareas({ datos, materia, paralelo }: { datos: Datos; materia: Materia; paralelo: Paralelo }) {
  const [editando, setEditando] = useState<Tarea | null>(null);
  const tareas = datos.tareas.filter((t) => t.paraleloId === paralelo.id);
  const nueva = (): Tarea => ({
    id: nuevoId(),
    paraleloId: paralelo.id,
    titulo: "",
    ejercicios: [],
    abre: new Date().toISOString(),
    cierra: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    puntos: 10,
    publicada: false,
  });
  return (
    <>
      {editando && <FormTarea materia={materia} tarea={editando} cerrar={() => setEditando(null)} />}
      <ControlSeccion curso={paralelo} seccion="tareas" nombre="Tareas" />
      <div className="pf-cab">
        <h2>Tareas</h2>
        <span className="spacer" />
        <button className="btn sm primary" onClick={() => setEditando(nueva())}>
          Nueva tarea
        </button>
      </div>
      <table className="pf-tabla">
        <thead>
          <tr>
            <th>Tarea</th>
            <th>Estado</th>
            <th>Cierra</th>
            <th>Ejercicios</th>
            <th>Puntos</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {tareas.map((t) => (
            <tr key={t.id}>
              <td>{t.titulo}</td>
              <td>
                <span className={`pf-estado ${estadoTarea(t)}`}>{ETIQUETA[estadoTarea(t)]}</span>
                {t.oculta && <span className="pf-estado borrador oc-marca">Oculta</span>}
              </td>
              <td>{verFecha(t.cierra)}</td>
              <td>{t.ejercicios.length}</td>
              <td>{t.puntos}</td>
              <td className="der">
                <button className="btn ghost xs" onClick={() => setEditando(t)}>
                  Editar
                </button>
                <button className="btn ghost xs" aria-label={`${t.oculta ? "Mostrar" : "Ocultar"} ${t.titulo}`} onClick={() => void conDatos((b) => b.guardarTarea({ ...t, oculta: !t.oculta }))}>
                  {t.oculta ? "Mostrar" : "Ocultar"}
                </button>
                <button
                  className="btn ghost xs"
                  onClick={() => {
                    const n = datos.entregas.filter((x) => x.tareaId === t.id).length;
                    if (confirm(`¿Eliminar «${t.titulo}»${n ? ` y sus ${n} entregas` : ""}? No se puede deshacer.`)) void conDatos((b) => b.borrarTarea(t.id));
                  }}
                >
                  Eliminar
                </button>
              </td>
            </tr>
          ))}
          {tareas.length === 0 && (
            <tr>
              <td colSpan={6} className="muted">
                Aún no hay tareas.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}

function FormTarea({ materia, tarea, cerrar }: { materia: Materia; tarea: Tarea; cerrar: () => void }) {
  const [t, setT] = useState(tarea);
  const [error, setError] = useState<string | null>(null);
  const alternar = (id: string) => setT((x) => ({ ...x, ejercicios: x.ejercicios.includes(id) ? x.ejercicios.filter((y) => y !== id) : [...x.ejercicios, id] }));
  const guardar = async (publicada: boolean) => {
    const final = { ...t, publicada };
    const problema = validarTarea(final);
    setError(problema);
    if (problema) return;
    await conDatos((b) => b.guardarTarea(final));
    cerrar();
  };
  return (
    <Hoja
      ancha
      titulo={tarea.titulo ? "Editar tarea" : "Nueva tarea"}
      subtitulo="Elige los ejercicios y cuándo se puede entregar."
      cerrar={cerrar}
      pie={(salir) => (
        <>
          <button className="btn ghost" onClick={salir}>
            Cancelar
          </button>
          <span className="spacer" />
          <button className="btn" onClick={() => void guardar(false)}>
            Guardar borrador
          </button>
          <button className="btn primary" onClick={() => void guardar(true)}>
            Publicar
          </button>
        </>
      )}
    >
      <label>
        Título
        <input value={t.titulo} onChange={(e) => setT({ ...t, titulo: e.target.value })} autoFocus />
      </label>
      <div className="hoja-fila tres">
        <label>
          Abre
          <input type="datetime-local" value={aLocal(t.abre)} onChange={(e) => setT({ ...t, abre: e.target.value ? new Date(e.target.value).toISOString() : t.abre })} />
        </label>
        <label>
          Cierra
          <input type="datetime-local" value={aLocal(t.cierra)} onChange={(e) => setT({ ...t, cierra: e.target.value ? new Date(e.target.value).toISOString() : t.cierra })} />
        </label>
        <label>
          Puntos
          <input type="number" min={1} value={t.puntos} onChange={(e) => setT({ ...t, puntos: Number(e.target.value) })} />
        </label>
      </div>
      <h3 className="hoja-seccion">{materia.bancoTareas ? "Enunciados de tarea" : "Ejercicios"} ({t.ejercicios.length})</h3>
      {materia.bancoTareas && <p className="muted hoja-ayuda">Son distintos de los ejercicios de práctica, y el estudiante solo los ve cuando se los asignas.</p>}
      <div className="hoja-grupos">
        {(materia.bancoTareas ?? materia.temas).map((u) => (
          <details key={u.tema} open={u.ejercicios.some((e) => t.ejercicios.includes(e.id))}>
            <summary>
              Tema {u.tema} · {u.titulo}
            </summary>
            <div className="pr-lista">
              {u.ejercicios.map((e) => (
                <label key={e.id} className="pr-item">
                  <input type="checkbox" checked={t.ejercicios.includes(e.id)} onChange={() => alternar(e.id)} />
                  <span>
                    {e.titulo} <span className="muted">{e.nivel}</span>
                  </span>
                </label>
              ))}
            </div>
          </details>
        ))}
      </div>
      {error && (
        <p className="pr-aviso" role="alert">
          {error}
        </p>
      )}
    </Hoja>
  );
}

export function Calificaciones({ datos, paralelo, abrir }: { datos: Datos; paralelo: Paralelo; abrir: (t: string, c: string) => void }) {
  const tareas = datos.tareas.filter((t) => t.paraleloId === paralelo.id && t.publicada);
  const examenes = datos.examenes.filter((x) => x.paraleloId === paralelo.id && x.publicado && x.tipo === "calificado");
  const descargar = () => {
    // BOM: para que las hojas de cálculo lean bien las tildes.
    const blob = new Blob(["﻿", calificacionesCsv(datos, paralelo)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Calificaciones ${paralelo.nombre}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <div className="pf-cab">
        <h2>Calificaciones</h2>
        <span className="spacer" />
        <button className="btn sm" onClick={descargar} disabled={!tareas.length && !examenes.length}>
          Descargar CSV
        </button>
      </div>
      <p className="muted">Haz clic en una nota para revisar la entrega. El signo * indica que falta una revisión a mano.</p>
      <div className="pf-scroll">
        <table className="pf-tabla">
          <thead>
            <tr>
              <th>Estudiante</th>
              {tareas.map((t) => (
                <th key={t.id} className="der">
                  {t.titulo} <span className="muted">/{t.puntos}</span>
                </th>
              ))}
              {examenes.map((x) => (
                <th key={x.id} className="der">
                  {x.titulo} <span className="muted">/{puntosExamen(x)}</span>
                </th>
              ))}
              <th className="der">Total</th>
            </tr>
          </thead>
          <tbody>
            {paralelo.estudiantes.map((e) => {
              const notas = tareas.map((t) => notaTarea(datos, t, e.correo));
              const deExamenes = examenes.map((x) => notaExamen(x, datos.intentos, e.correo));
              return (
                <tr key={e.correo}>
                  <td>{e.nombre}</td>
                  {tareas.map((t, i) => (
                    <td key={t.id} className="der">
                      <button className="btn ghost xs" onClick={() => abrir(t.id, e.correo)} aria-label={`Revisar a ${e.nombre} en ${t.titulo}`}>
                        {notas[i].entregados === 0 ? "—" : notas[i].nota}
                        {notas[i].porRevisar > 0 ? " *" : ""}
                      </button>
                    </td>
                  ))}
                  {deExamenes.map((n, i) => (
                    <td key={examenes[i].id} className="der">
                      {n ? n.nota : "—"}
                      {n && n.porRevisar > 0 ? " *" : ""}
                    </td>
                  ))}
                  <td className="der">
                    <strong>{redondear(notas.reduce((a, n) => a + n.nota, 0) + deExamenes.reduce((a, n) => a + (n?.nota ?? 0), 0))}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

interface Solucion {
  solucion?: string;
  llamadas?: string;
  revisar?: string;
}

export function Revisar({ datos, materia, paralelo, tareaId, correo, cambiar, volver }: { datos: Datos; materia: Materia; paralelo: Paralelo; tareaId: string; correo: string; cambiar: (x: { tareaId: string; correo: string }) => void; volver: () => void }) {
  const tarea = datos.tareas.find((t) => t.id === tareaId);
  const estudiante = paralelo.estudiantes.find((e) => e.correo === correo);
  const [soluciones, setSoluciones] = useState<Record<string, Solucion>>({});
  useEffect(() => {
    void fetch(`/materia-profesor/soluciones.json${paralelo.materiaId && paralelo.materiaId !== "fp" ? `?m=${paralelo.materiaId}` : ""}`)
      .then((r) => (r.ok ? r.json() : {}))
      .then(setSoluciones)
      .catch(() => setSoluciones({}));
  }, []);
  const ejercicios = useMemo(() => new Map([...materia.temas, ...(materia.bancoTareas ?? [])].flatMap((u) => u.ejercicios).map((e) => [e.id, e])), [materia]);
  if (!tarea || !estudiante) return null;
  const i = paralelo.estudiantes.indexOf(estudiante);
  const total = notaTarea(datos, tarea, correo);
  return (
    <div className="pr-pagina pf">
      <button className="btn ghost sm" onClick={volver}>
        <Icon.arrowLeft className="ico" /> Volver al panel
      </button>
      <div className="pf-cab">
        <h1>{estudiante.nombre}</h1>
        <span className="spacer" />
        <button className="btn sm" disabled={i === 0} onClick={() => cambiar({ tareaId, correo: paralelo.estudiantes[i - 1].correo })}>
          <Icon.arrowLeft className="ico" /> Anterior
        </button>
        <button className="btn sm" disabled={i === paralelo.estudiantes.length - 1} onClick={() => cambiar({ tareaId, correo: paralelo.estudiantes[i + 1].correo })}>
          Siguiente <Icon.arrowRight className="ico" />
        </button>
      </div>
      <p className="muted">
        {tarea.titulo} · Nota: <strong>{total.nota}</strong> de {tarea.puntos}
        {total.porRevisar > 0 ? ` · ${total.porRevisar} por revisar` : ""}
      </p>
      {tarea.ejercicios.map((id) => {
        const ej = ejercicios.get(id);
        if (!ej) return null;
        const entrega = datos.entregas.find((x) => x.tareaId === tareaId && x.ejercicioId === id && x.correo === correo);
        return <RevisarEjercicio key={`${id}-${correo}`} ejercicio={ej} tarea={tarea} entrega={entrega} solucion={soluciones[id]} />;
      })}
    </div>
  );
}

function RevisarEjercicio({ ejercicio: ej, tarea, entrega, solucion }: { ejercicio: Ejercicio; tarea: Tarea; entrega?: Entrega; solucion?: Solucion }) {
  const [nota, setNota] = useState(entrega?.nota?.toString() ?? "");
  const [comentario, setComentario] = useState(entrega?.comentario ?? "");
  const [estado, setEstado] = useState("");
  const [guardado, setGuardado] = useState(false);
  const maximo = redondear(puntosPorEjercicio(tarea));
  const notaActual = notaEjercicio(entrega, tarea);
  const valor = nota === "" ? null : Number(nota);
  const notaInvalida = valor !== null && (!Number.isFinite(valor) || valor < 0 || valor > maximo);

  if (!entrega) {
    return (
      <section className="pf-revision">
        <h3>{ej.titulo}</h3>
        <p className="muted">Sin entrega.</p>
      </section>
    );
  }
  const recalcular = async () => {
    setEstado("Ejecutando en tu navegador…");
    const r = await revisarEjercicio(ej, entrega.codigo);
    await conDatos((b) => b.guardarEntrega({ ...entrega, aprobado: r.aprobado, detalle: resumenRevision(r) }));
    setEstado("");
  };
  const guardar = async () => {
    await conDatos((b) => b.guardarEntrega({ ...entrega, nota: valor, comentario }));
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2000);
  };
  return (
    <section className="pf-revision">
      <div className="pf-cab">
        <h3>{ej.titulo}</h3>
        <span className="spacer" />
        {entrega.aprobado === null ? <span className="pf-estado programada">Revisión a mano</span> : <span className={`pf-estado ${entrega.aprobado ? "abierta" : "cerrada"}`}>{entrega.aprobado ? "Correcto" : "Incorrecto"}</span>}
      </div>
      <p className="muted pf-meta">
        Entregado {verFecha(entrega.enviada)}
        {new Date(entrega.enviada) > new Date(tarea.cierra) ? " · fuera de plazo" : ""}
        {entrega.detalle ? ` · ${entrega.detalle}` : ""}
      </p>
      <pre className="pr-codigo">{entrega.codigo || " "}</pre>
      {ej.tipo !== "pregunta" && (
        <div className="pr-acciones pf-recalcular">
          <button className="btn sm" onClick={() => void recalcular()} disabled={!!estado}>
            Recalcular
          </button>
          <span className="muted py-estado">{estado || "El resultado lo calculó el navegador del estudiante: recalcúlalo para confirmarlo."}</span>
        </div>
      )}
      {solucion && (
        <details className="pr-referencia">
          <summary>{ej.tipo === "pregunta" ? "Respuesta esperada" : "Solución y qué revisar"}</summary>
          {solucion.solucion && <pre className="pr-codigo">{solucion.solucion}</pre>}
          {solucion.revisar && <p>{solucion.revisar.replace(/`/g, "")}</p>}
        </details>
      )}
      <div className="pf-linea pf-nota">
        <label>
          Nota (máx. {maximo})
          <input type="number" min={0} max={maximo} step="any" value={nota} placeholder={notaActual === null ? "Pendiente" : String(redondear(notaActual))} onChange={(e) => setNota(e.target.value)} />
        </label>
        <label className="crece">
          Comentario
          <input value={comentario} onChange={(e) => setComentario(e.target.value)} />
        </label>
        <button className="btn sm primary" onClick={() => void guardar()} disabled={notaInvalida}>
          Guardar
        </button>
        {guardado && <span className="pf-guardado" role="status">Guardado</span>}
      </div>
      {notaInvalida && <p className="pr-aviso">La nota debe estar entre 0 y {maximo}.</p>}
    </section>
  );
}
