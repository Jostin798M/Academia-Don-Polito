// Sección Práctica: lista de ejercicios por tema, editor, comprobación automática y descargas.
import { EsqueletoPractica } from "../plataforma/Paginas";
import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ejecutarPython, leerEntradas, prepararPython, TEXTO_ESTADO, usaInput } from "../../python/client";
import type { PythonResult } from "../../python/protocol";
import { datosAtom, recargarDatos, sesionAtom } from "../plataforma/almacen";
import { avisosDeReglas, revisarEjercicio, type Revision } from "../plataforma/evaluar";
import { estadoTarea, paraleloDe, unidadVisible } from "../plataforma/modelo";
import { EntregarEjercicio } from "../plataforma/MisTareas";
import { navegarCurso, navegarPractica, routeAtom, useAtom } from "../state";
import { actualizarProgreso, materiaAtom, pdfsPorTema, progresoAtom, temaDeEjercicio, type Ejercicio, type Unidad } from "./modelo";
import { recortar, SalidaPython } from "./PythonCell";

const NIVELES = ["Fácil", "Intermedio", "Avanzado"] as const;

function EnLinea({ texto }: { texto: string }) {
  const partes: ReactNode[] = texto.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((p, i) => {
    if (p.startsWith("`")) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    return <Fragment key={i}>{p}</Fragment>;
  });
  return <>{partes}</>;
}

export function Practica() {
  const materia = useAtom(materiaAtom);
  const route = useAtom(routeAtom);
  const sesion = useAtom(sesionAtom);
  const datos = useAtom(datosAtom);
  useEffect(() => prepararPython(), []);
  useEffect(() => void recargarDatos(), []);
  const paralelo = sesion.rol === "estudiante" && sesion.correo ? paraleloDe(datos, sesion.correo) : undefined;
  // Sin ejercicio elegido, el estudiante vuelve a la sección de su curso.
  useEffect(() => {
    if (sesion.rol === "estudiante" && !route.ejercicio && paralelo) navegarCurso(paralelo.id, "ejercicios");
  }, [sesion.rol, route.ejercicio, paralelo?.id]);
  if (!materia) return <EsqueletoPractica />;
  const unidad = [...materia.unidades, ...(materia.bancoTareas ?? [])].find((u) => u.ejercicios.some((e) => e.id === route.ejercicio));
  // Un enunciado de tarea solo se abre si está en una de sus tareas, aunque la unidad esté publicada.
  const esDeTarea = !!materia.bancoTareas?.includes(unidad as never);
  const ejercicio = unidad?.ejercicios.find((e) => e.id === route.ejercicio);
  // Un estudiante solo abre ejercicios de unidades publicadas o de sus tareas.
  const permitido =
    sesion.rol === "profesor" ||
    (!!paralelo && !!unidad && !!ejercicio && ((!esDeTarea && unidadVisible(paralelo, unidad.unidad)) || datos.tareas.some((t) => t.paraleloId === paralelo.id && t.ejercicios.includes(ejercicio.id) && ["abierta", "cerrada"].includes(estadoTarea(t)))));
  if (unidad && ejercicio && permitido) return <VistaEjercicio key={ejercicio.id} unidad={unidad} ejercicio={ejercicio} volverATareas={esDeTarea ? (paralelo?.id ?? null) : undefined} />;
  return <Lista />;
}

function Lista() {
  const materia = useAtom(materiaAtom)!;
  const grupos = useMemo(() => pdfsPorTema(materia.pdfs), [materia]);
  return (
    <div className="pr-pagina">
      <h1>Todos los ejercicios</h1>
      <p className="muted">Programa en el navegador, sin instalar nada.</p>
      <ListaUnidades unidades={materia.unidades} />
      <section className="pr-unidad" id="descargas">
        <h2>Descargas</h2>
        {grupos.map((g) => (
          <div key={g.tema} className="pr-nivel">
            <h3>{g.titulo}</h3>
            <div className="pr-lista">
              {g.pdfs.map((p) => (
                <a key={p.archivo} className="pr-item" href={`/materia/pdfs/${encodeURIComponent(p.archivo)}`} target="_blank" rel="noreferrer">
                  {p.nombre}
                </a>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export function ListaUnidades({ unidades }: { unidades: Unidad[] }) {
  const progreso = useAtom(progresoAtom);
  const materia = useAtom(materiaAtom);
  // Cada estudiante recibe solo sus ejercicios, y la ruta conserva los nombres de los temas.
  const nombres = new Map((materia?.ruta?.unidades ?? []).map((t) => [t.tema, t.titulo]));
  const temas = new Map<number, Ejercicio[]>();
  for (const e of unidades.flatMap((u) => u.ejercicios)) {
    const t = temaDeEjercicio(e);
    temas.set(t, [...(temas.get(t) ?? []), e]);
  }
  return (
    <>
      {[...temas.entries()]
        .sort(([a], [b]) => a - b)
        .map(([tema, ejercicios]) => {
          const hechos = ejercicios.filter((e) => progreso[e.id]?.estado === "resuelto").length;
          return (
            <section key={tema} className="pr-unidad">
              <div className="pr-unidad-cab">
                <h2>
                  Tema {tema}
                  {nombres.get(tema) ? ` · ${nombres.get(tema)}` : ""}
                </h2>
                <span className="muted">
                  {hechos} de {ejercicios.length}
                </span>
              </div>
              <div className="pr-barra" role="progressbar" aria-valuemin={0} aria-valuemax={ejercicios.length} aria-valuenow={hechos}>
                <span style={{ width: `${(hechos / ejercicios.length) * 100}%` }} />
              </div>
              {NIVELES.filter((nivel) => ejercicios.some((e) => e.nivel === nivel)).map((nivel) => (
                <div key={nivel} className="pr-nivel">
                  <h3 data-nivel={nivel}>{nivel}</h3>
                  <div className="pr-lista">
                    {ejercicios
                      .filter((e) => e.nivel === nivel)
                      .map((e) => (
                        <button key={e.id} className="pr-item" onClick={() => navegarPractica(e.id)}>
                          <span className={`pr-marca ${progreso[e.id]?.estado ?? ""}`} aria-label={progreso[e.id]?.estado ?? "pendiente"} />
                          {e.titulo}
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </section>
          );
        })}
    </>
  );
}

function VistaEjercicio({ unidad, ejercicio: e, volverATareas }: { unidad: Unidad; ejercicio: Ejercicio; volverATareas?: string | null }) {
  const progreso = useAtom(progresoAtom)[e.id];
  const [codigo, setCodigo] = useState(progreso?.codigo ?? e.inicial ?? "");
  const [entradas, setEntradas] = useState((e.casos[0]?.entradas ?? []).join("\n"));
  const [estado, setEstado] = useState("");
  const [salida, setSalida] = useState<PythonResult | null>(null);
  const [revision, setRevision] = useState<Revision | null>(null);
  const ocupado = estado !== "";
  const todos = unidad.ejercicios;
  const i = todos.findIndex((x) => x.id === e.id);
  const esCodigo = e.tipo === "codigo";

  // Guardado automático: lo escrito no se pierde al cambiar de ejercicio.
  const ultimo = useRef(codigo);
  ultimo.current = codigo;
  useEffect(() => {
    const t = setTimeout(() => actualizarProgreso(e.id, { codigo }), 400);
    return () => clearTimeout(t);
  }, [codigo, e.id]);
  useEffect(() => {
    const guardar = () => {
      if (ultimo.current || progresoAtom.get()[e.id]?.codigo) actualizarProgreso(e.id, { codigo: ultimo.current });
    };
    window.addEventListener("pagehide", guardar);
    return () => {
      window.removeEventListener("pagehide", guardar);
      guardar();
    };
  }, [e.id]);

  const peticion = (entradasCaso: string[]) => ({
    codigo,
    llamadas: e.llamadas,
    entradas: entradasCaso,
    archivos: e.archivos,
    prohibir: e.prohibir,
    sinUsar: e.sinUsar,
    exige: e.exige,
  });

  const ejecutar = async () => {
    setEstado(TEXTO_ESTADO.cargando);
    setRevision(null);
    setSalida(await ejecutarPython(peticion(leerEntradas(entradas)), (s) => setEstado(TEXTO_ESTADO[s])));
    setEstado("");
  };

  const comprobar = async () => {
    setSalida(null);
    setEstado(TEXTO_ESTADO.cargando);
    const nueva = await revisarEjercicio(e, codigo, (s) => setEstado(TEXTO_ESTADO[s]));
    setEstado("");
    setRevision(nueva);
    actualizarProgreso(e.id, { estado: nueva.aprobado ? "resuelto" : "intentado", intentos: (progreso?.intentos ?? 0) + 1 });
  };

  const tabulador = (ev: KeyboardEvent<HTMLTextAreaElement>) => {
    if (ev.key === "Tab" && !ev.shiftKey) {
      ev.preventDefault();
      document.execCommand("insertText", false, "    ");
    }
    if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey) && esCodigo) {
      ev.preventDefault();
      void ejecutar();
    }
  };

  return (
    <div className="pr-ejercicio">
      <div className="pr-enunciado">
        {volverATareas === undefined ? (
          <button className="btn ghost sm" onClick={() => navegarPractica()}>
            ← Todos los ejercicios
          </button>
        ) : (
          <button className="btn ghost sm" onClick={() => (volverATareas ? navegarCurso(volverATareas, "tareas") : history.back())}>
            ← Tareas
          </button>
        )}
        <p className="pr-ruta muted">
          {/^\d/.test(e.tema) ? `Tema ${e.tema}` : `Unidad ${unidad.unidad}`} · {e.nivel}
        </p>
        <h1>
          {e.titulo} {progreso?.estado === "resuelto" && <span className="pr-resuelto">Resuelto</span>}
        </h1>
        <p>
          <EnLinea texto={e.enunciado} />
        </p>
        {e.codigoDado && (
          <>
            <h3>Código</h3>
            <pre className="pr-codigo">{e.codigoDado}</pre>
          </>
        )}
        {Object.entries(e.archivos ?? {}).map(([nombre, contenido]) => (
          <Fragment key={nombre}>
            <h3>Archivo {nombre}</h3>
            <pre className="pr-codigo">{contenido}</pre>
          </Fragment>
        ))}
        {esCodigo && e.llamadas && (
          <>
            <h3>Tu código se probará con</h3>
            <pre className="pr-codigo">{e.llamadas}</pre>
          </>
        )}
        {esCodigo && e.casos[0] && !e.inicial && (
          <>
            <h3>Ejemplo de ejecución</h3>
            <pre className="pr-codigo">{e.casos[0].esperada?.trimEnd()}</pre>
          </>
        )}
        <details className="pr-referencia">
          <summary>Funciones de referencia</summary>
          {unidad.referencia.map(([t, lista]) => (
            <div key={t}>
              <strong>{t}</strong>
              <div>
                {lista.map((x) => (
                  <code key={x}>{x}</code>
                ))}
              </div>
            </div>
          ))}
        </details>
        <p className="pr-indicacion muted">
          <EnLinea texto={unidad.indicacion} />
        </p>
      </div>

      <div className="pr-trabajo">
        {e.tipo === "pregunta" ? (
          <label className="py-entradas">
            <span>Tu respuesta</span>
            <textarea className="pr-editor" value={codigo} onChange={(ev) => setCodigo(ev.target.value)} rows={12} />
          </label>
        ) : (
          <label className="py-entradas">
            <span>{e.tipo === "traza" ? "Escribe lo que imprime el programa" : "Tu código"}</span>
            <textarea
              className="pr-editor"
              value={codigo}
              onChange={(ev) => setCodigo(ev.target.value)}
              onKeyDown={tabulador}
              rows={16}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              placeholder={e.tipo === "traza" ? "" : "# Escribe aquí tu solución"}
            />
          </label>
        )}
        {esCodigo && usaInput(`${codigo}\n${e.llamadas ?? ""}`) && (
          <label className="py-entradas">
            <span>Entradas para «Ejecutar», una por línea</span>
            <textarea value={entradas} onChange={(ev) => setEntradas(ev.target.value)} rows={3} spellCheck={false} />
          </label>
        )}
        <div className="pr-acciones">
          {esCodigo && (
            <button className="btn sm" onClick={() => void ejecutar()} disabled={ocupado || !codigo.trim()} title="Ctrl+Enter">
              ▶ Ejecutar
            </button>
          )}
          {e.tipo === "pregunta" ? (
            <button className="btn sm primary" disabled={!codigo.trim()} onClick={() => actualizarProgreso(e.id, { estado: "resuelto" })}>
              Marcar como hecho
            </button>
          ) : (
            <button className="btn sm primary" onClick={() => void comprobar()} disabled={ocupado || !codigo.trim()}>
              Comprobar
            </button>
          )}
          {e.tipo === "codigo" && (
            <button className="btn ghost sm" onClick={() => setCodigo(e.inicial ?? "")} disabled={ocupado}>
              Reiniciar
            </button>
          )}
          {ocupado && <span className="muted py-estado">{estado}</span>}
        </div>
        {e.tipo === "pregunta" && <p className="muted pr-nota">Esta respuesta no se corrige sola: la revisa tu profesor.</p>}
        <EntregarEjercicio ejercicio={e} codigo={codigo} />
        {salida && <SalidaPython resultado={salida} />}
        {salida && avisosDeReglas(salida).map((a) => <p key={a} className="pr-aviso">{a}</p>)}
        {revision && <Resultado revision={revision} traza={e.tipo === "traza"} />}
        <div className="pr-navegar">
          <button className="btn ghost sm" disabled={i === 0} onClick={() => navegarPractica(todos[i - 1].id)}>
            ← Anterior
          </button>
          <button className="btn ghost sm" disabled={i === todos.length - 1} onClick={() => navegarPractica(todos[i + 1].id)}>
            Siguiente →
          </button>
        </div>
      </div>
    </div>
  );
}

function Resultado({ revision, traza }: { revision: Revision; traza: boolean }) {
  return (
    <div className={`pr-resultado ${revision.aprobado ? "bien" : "mal"}`} role="status">
      <strong>{revision.aprobado ? "¡Correcto!" : "Todavía no"}</strong>
      {revision.avisos.map((a) => (
        <p key={a} className="pr-aviso">
          {a}
        </p>
      ))}
      {!revision.aprobado &&
        revision.casos
          .filter((c) => !c.bien)
          .slice(0, 1)
          .map((c, i) => (
            <div key={i} className="pr-diferencia">
              {c.entradas.length > 0 && <p className="muted">Con las entradas: {c.entradas.join(", ")}</p>}
              {c.error && <pre className="py-error">{c.error}</pre>}
              {traza ? (
                <p className="muted">Sigue el valor de cada variable línea por línea y vuelve a intentarlo.</p>
              ) : (
                <div className="pr-comparar">
                  <div>
                    <span>Tu salida</span>
                    <pre>{recortar(c.obtenida) || " "}</pre>
                  </div>
                  {c.esperada && (
                    <div>
                      <span>Salida esperada</span>
                      <pre>{c.esperada}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
    </div>
  );
}
