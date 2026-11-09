// Sección Práctica: lista de ejercicios por tema, editor, comprobación automática y descargas.
import { EsqueletoPractica } from "../plataforma/Paginas";
import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ejecutarPython, leerEntradas, prepararPython, TEXTO_ESTADO, usaInput } from "../../python/client";
import type { PythonResult } from "../../python/protocol";
import { datosAtom, recargarDatos, sesionAtom } from "../plataforma/almacen";
import { avisosDeReglas, revisarEjercicio, type Revision } from "../plataforma/evaluar";
import { apunteDeTema, estadoTarea, MATERIAS, materiaDe, paraleloDe, temaVisible } from "../plataforma/modelo";
import { EntregarEjercicio } from "../plataforma/MisTareas";
import { apartadoDestinoAtom, navegarCurso, navegarPractica, routeAtom, useAtom } from "../state";
import { RecursosPorTema } from "./RecursosTema";
import { actualizarProgreso, materiaAtom, materiaDeEjercicio, materiaIdAtom, materiaLista, progresoAtom, usarMateria, type Ejercicio, type Tema } from "./modelo";
import katex from "katex";
import { EnLinea } from "./EnLinea";
export { EnLinea };
import { recortar, SalidaPython } from "./PythonCell";
import { Icon } from "../icons";

const NIVELES = ["Fácil", "Intermedio", "Avanzado"] as const;

/** Datos del enunciado en una tabla; la primera fila son los encabezados. */
function TablaDatos({ filas }: { filas: string[][] }) {
  return (
    <div className="pr-tabla">
      <table>
        <thead>
          <tr>
            {filas[0].map((c, i) => (
              <th key={i}>
                <EnLinea texto={c} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.slice(1).map((f, i) => (
            <tr key={i}>
              {f.map((c, j) => (
                <td key={j}>
                  <EnLinea texto={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Respuestas de un ejercicio numérico o de opción. Se guardan como texto JSON, igual que el código de los demás. */
const leerRespuestas = (t: string): string[] => {
  try {
    const v = JSON.parse(t);
    return Array.isArray(v) ? v.map((x) => String(x ?? "")) : [];
  } catch {
    return [];
  }
};

function Respuestas({ e, valor, cambiar, revision }: { e: Ejercicio; valor: string; cambiar: (v: string) => void; revision: Revision | null }) {
  const lista = leerRespuestas(valor);
  const poner = (i: number, v: string) => {
    const nueva = e.casos.map((_, k) => lista[k] ?? "");
    nueva[i] = v;
    cambiar(JSON.stringify(nueva));
  };
  if (e.tipo === "opcion") {
    return (
      <fieldset className="pr-opciones">
        <legend>Elige una respuesta</legend>
        {(e.opciones ?? []).map((o, i) => (
          <label key={i} className={`pr-opcion${lista[0] === String(i) ? " elegida" : ""}`}>
            <input type="radio" name={`op-${e.id}`} checked={lista[0] === String(i)} onChange={() => poner(0, String(i))} />
            <span>
              <EnLinea texto={o} />
            </span>
          </label>
        ))}
      </fieldset>
    );
  }
  return (
    <div className="pr-numericas">
      {e.casos.map((c, i) => {
        const estado = revision?.casos[i] ? (revision.casos[i].bien ? "bien" : "mal") : "";
        return (
          <label key={i} className={`pr-numerica ${estado}`}>
            <span>
              <EnLinea texto={c.etiqueta ?? (e.casos.length > 1 ? `Respuesta ${i + 1}` : "Tu respuesta")} />
            </span>
            <span className="pr-numerica-campo">
              <input inputMode="decimal" autoComplete="off" spellCheck={false} value={lista[i] ?? ""} onChange={(ev) => poner(i, ev.target.value)} aria-label={c.etiqueta ?? `Respuesta ${i + 1}`} />
              {c.unidad && <small className="muted">{c.unidad}</small>}
              {estado && <span className={`pr-numerica-marca ${estado}`}>{estado === "bien" ? <Icon.check className="ico" /> : <Icon.close className="ico" />}</span>}
            </span>
          </label>
        );
      })}
      <p className="muted pr-nota">Escribe números con punto o coma decimal; también se aceptan fracciones (3/8) y porcentajes (12,5%). Redondea a 4 decimales si no se indica otra cosa.</p>
    </div>
  );
}

/** Cómo abrir un tema o apartado en el apunte, o null si la persona aún no tiene ese apunte disponible. */
function useAbrirApunte() {
  const sesion = useAtom(sesionAtom);
  const datos = useAtom(datosAtom);
  const profesor = sesion.rol === "profesor";
  const materiaId = useAtom(materiaIdAtom);
  const propio = sesion.correo ? paraleloDe(datos, sesion.correo, materiaId) : undefined;
  const cursos = profesor ? datos.paralelos.filter((p) => materiaDe(p).id === materiaId) : propio ? [propio] : [];
  return (destino: string) => {
    const tema = Number(destino.split(".")[0]);
    for (const curso of cursos) {
      const item = apunteDeTema(curso, tema, profesor);
      if (item)
        return () => {
          if (destino.includes(".")) apartadoDestinoAtom.set(destino);
          navegarCurso(curso.id, "modulos", item.id);
        };
    }
    return null;
  };
}

/** «Tema 4.2 y 8.1»: cada apartado con apunte disponible es un botón que lleva a esa parte. */
function TemaConEnlaces({ tema }: { tema: string }) {
  const abrir = useAbrirApunte();
  const apartados = tema.match(/\d+\.\d+/g) ?? [];
  if (!apartados.some((a) => abrir(a))) return <>Tema {tema}</>;
  return (
    <>
      {apartados.map((a) => {
        const accion = abrir(a);
        return accion ? (
          <button key={a} className="pr-apunte" data-apartado={a} aria-label={`Abrir el apartado ${a} en el apunte`} onClick={accion}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 6.5C10.5 5 8 4.5 4 4.5v14c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-14c-4 0-6.5.5-8 2zM12 6.5v14" />
            </svg>
            Tema {a}
            <small>Ver en el apunte</small>
          </button>
        ) : (
          <span key={a} className="pr-apunte-texto">
            Tema {a}
          </span>
        );
      })}
    </>
  );
}

function VerApunteTema({ tema }: { tema: number }) {
  const accion = useAbrirApunte()(String(tema));
  if (!accion) return null;
  return (
    <button className="btn ghost xs" aria-label={`Ver el apunte del Tema ${tema}`} onClick={accion}>
      Ver apunte
    </button>
  );
}

export function Practica() {
  const materia = useAtom(materiaAtom);
  const materiaId = useAtom(materiaIdAtom);
  const route = useAtom(routeAtom);
  const sesion = useAtom(sesionAtom);
  const datos = useAtom(datosAtom);
  useEffect(() => prepararPython(), []);
  useEffect(() => void recargarDatos(), []);
  // Un ejercicio abre el material de su materia (los de Estadística empiezan por «es» o «et»).
  useEffect(() => {
    if (route.ejercicio) usarMateria(materiaDeEjercicio(route.ejercicio));
  }, [route.ejercicio]);
  const paralelo = sesion.rol === "estudiante" && sesion.correo ? paraleloDe(datos, sesion.correo, route.ejercicio ? materiaDeEjercicio(route.ejercicio) : materiaId) : undefined;
  // Sin ejercicio elegido, el estudiante vuelve a la sección de su curso.
  useEffect(() => {
    if (sesion.rol === "estudiante" && !route.ejercicio && paralelo) navegarCurso(paralelo.id, "ejercicios");
  }, [sesion.rol, route.ejercicio, paralelo?.id]);
  if (!materiaLista(materia, route.ejercicio ? materiaDeEjercicio(route.ejercicio) : materiaId)) return <EsqueletoPractica />;
  const tema = [...materia.temas, ...(materia.bancoTareas ?? [])].find((u) => u.ejercicios.some((e) => e.id === route.ejercicio));
  // Un enunciado de tarea solo se abre si está en una de sus tareas, aunque el tema esté publicada.
  const esDeTarea = !!materia.bancoTareas?.includes(tema as never);
  const ejercicio = tema?.ejercicios.find((e) => e.id === route.ejercicio);
  // Un estudiante solo abre ejercicios de temas publicadas o de sus tareas.
  const permitido =
    sesion.rol === "profesor" ||
    (!!paralelo && !!tema && !!ejercicio && ((!esDeTarea && temaVisible(paralelo, tema.tema)) || datos.tareas.some((t) => t.paraleloId === paralelo.id && t.ejercicios.includes(ejercicio.id) && ["abierta", "cerrada"].includes(estadoTarea(t)))));
  if (tema && ejercicio && permitido) return <VistaEjercicio key={ejercicio.id} tema={tema} ejercicio={ejercicio} volverATareas={esDeTarea ? (paralelo?.id ?? null) : undefined} />;
  return <Lista />;
}

function Lista() {
  const materia = useAtom(materiaAtom)!;
  return (
    <div className="pr-pagina">
      <h1>Todos los ejercicios</h1>
      <p className="muted">{MATERIAS[materia.materia ?? "fp"]?.lenguaje === false ? `${MATERIAS[materia.materia ?? "fp"].nombre}: escribe tu respuesta y se corrige al instante.` : "Programa en el navegador, sin instalar nada."}</p>
      <ListaTemas temas={materia.temas} />
      <section className="pr-unidad" id="descargas">
        <h2>Descargas</h2>
        <RecursosPorTema pdfs={materia.pdfs} />
      </section>
    </div>
  );
}

export function ListaTemas({ temas }: { temas: Tema[] }) {
  const progreso = useAtom(progresoAtom);
  return (
    <>
      {temas
        .filter((t) => t.ejercicios.length)
        .map((t) => {
          const hechos = t.ejercicios.filter((e) => progreso[e.id]?.estado === "resuelto").length;
          return (
            <section key={t.tema} className="pr-unidad">
              <div className="pr-unidad-cab">
                <h2>
                  Tema {t.tema} · {t.titulo}
                </h2>
                <VerApunteTema tema={t.tema} />
                <span className="muted">
                  {hechos} de {t.ejercicios.length}
                </span>
              </div>
              <div className="pr-barra" role="progressbar" aria-valuemin={0} aria-valuemax={t.ejercicios.length} aria-valuenow={hechos}>
                <span style={{ width: `${(hechos / t.ejercicios.length) * 100}%` }} />
              </div>
              {NIVELES.filter((nivel) => t.ejercicios.some((e) => e.nivel === nivel)).map((nivel) => (
                <div key={nivel} className="pr-nivel">
                  <h3 data-nivel={nivel}>{nivel}</h3>
                  <div className="pr-lista">
                    {t.ejercicios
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

function VistaEjercicio({ tema, ejercicio: e, volverATareas }: { tema: Tema; ejercicio: Ejercicio; volverATareas?: string | null }) {
  const progreso = useAtom(progresoAtom)[e.id];
  const [codigo, setCodigo] = useState(progreso?.codigo ?? e.inicial ?? "");
  const [entradas, setEntradas] = useState((e.casos[0]?.entradas ?? []).join("\n"));
  const [estado, setEstado] = useState("");
  const [salida, setSalida] = useState<PythonResult | null>(null);
  const [revision, setRevision] = useState<Revision | null>(null);
  const ocupado = estado !== "";
  const todos = tema.ejercicios;
  const i = todos.findIndex((x) => x.id === e.id);
  const esCodigo = e.tipo === "codigo";
  const conRespuestas = e.tipo === "numerica" || e.tipo === "opcion";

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
            <Icon.arrowLeft className="ico" /> Todos los ejercicios
          </button>
        ) : (
          <button className="btn ghost sm" onClick={() => (volverATareas ? navegarCurso(volverATareas, "tareas") : history.back())}>
            <Icon.arrowLeft className="ico" /> Tareas
          </button>
        )}
        <p className="pr-ruta muted">
          <TemaConEnlaces tema={e.tema} /> · {e.nivel}
        </p>
        <h1>
          {e.titulo} {progreso?.estado === "resuelto" && <span className="pr-resuelto">Resuelto</span>}
        </h1>
        <p>
          <EnLinea texto={e.enunciado} />
        </p>
        {e.tabla && e.tabla.length > 1 && <TablaDatos filas={e.tabla} />}
        {e.formula && <div className="pr-formula-bloque" dangerouslySetInnerHTML={{ __html: katex.renderToString(e.formula, { throwOnError: false, displayMode: true }) }} />}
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
          <summary>{conRespuestas ? "Fórmulas de referencia" : "Funciones de referencia"}</summary>
          {tema.referencia.map(([t, lista]) => (
            <div key={t}>
              <strong>{t}</strong>
              <div>
                {lista.map((x) =>
                  x.startsWith("$") ? (
                    <span key={x} className="pr-ref-formula">
                      <EnLinea texto={x} />
                    </span>
                  ) : (
                    <code key={x}>{x}</code>
                  ),
                )}
              </div>
            </div>
          ))}
        </details>
        <p className="pr-indicacion muted">
          <EnLinea texto={tema.indicacion} />
        </p>
      </div>

      <div className="pr-trabajo">
        {conRespuestas ? (
          <Respuestas e={e} valor={codigo} cambiar={setCodigo} revision={revision} />
        ) : e.tipo === "pregunta" ? (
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
              <Icon.play className="ico" size={12} /> Ejecutar
            </button>
          )}
          {e.tipo === "pregunta" ? (
            <button className="btn sm primary" disabled={!codigo.trim()} onClick={() => actualizarProgreso(e.id, { estado: "resuelto" })}>
              Marcar como hecho
            </button>
          ) : (
            <button className="btn sm primary" onClick={() => void comprobar()} disabled={ocupado || !codigo.trim() || (conRespuestas && !leerRespuestas(codigo).some((x) => x.trim()))}>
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
        {revision && (conRespuestas ? <ResultadoRespuestas revision={revision} e={e} /> : <Resultado revision={revision} traza={e.tipo === "traza"} />)}
        <div className="pr-navegar">
          <button className="btn ghost sm" disabled={i === 0} onClick={() => navegarPractica(todos[i - 1].id)}>
            <Icon.arrowLeft className="ico" /> Anterior
          </button>
          <button className="btn ghost sm" disabled={i === todos.length - 1} onClick={() => navegarPractica(todos[i + 1].id)}>
            Siguiente <Icon.arrowRight className="ico" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ResultadoRespuestas({ revision, e }: { revision: Revision; e: Ejercicio }) {
  const bien = revision.casos.filter((c) => c.bien).length;
  return (
    <div className={`pr-resultado ${revision.aprobado ? "bien" : "mal"}`} role="status">
      <strong>{revision.aprobado ? "¡Correcto!" : e.tipo === "opcion" ? "Todavía no" : `Todavía no: ${bien} de ${revision.casos.length} correctas`}</strong>
      {!revision.aprobado && <p className="muted">{e.tipo === "opcion" ? "Revisa el planteamiento y vuelve a intentarlo." : "Las marcadas con una equis no coinciden. Revisa el cálculo y el redondeo, y vuelve a intentarlo."}</p>}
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
