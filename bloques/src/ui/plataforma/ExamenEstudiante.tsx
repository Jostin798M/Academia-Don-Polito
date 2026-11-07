// Pantallas del estudiante: lista de exámenes, portada, rendición con tiempo y resultados.
import { EsqueletoExamen, NoEncontrada } from "./Paginas";
import { Selector } from "../Selector";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { ejecutarPython, leerEntradas, TEXTO_ESTADO, usaInput } from "../../python/client";
import type { PythonResult } from "../../python/protocol";
import { SalidaPython } from "../practica/PythonCell";
import { navegarCurso, navegarExamen, routeAtom, useAtom } from "../state";
import { backend, datosAtom, recargarDatos, sesionAtom } from "./almacen";
import { api } from "./api";
import {
  buscarPregunta,
  enviarIntento,
  estadoExamen,
  intentosDe,
  intentosPermitidos,
  notaExamen,
  preguntaPublica,
  puedeVerCorrectas,
  puedeVerResultados,
  puntajePregunta,
  puntosExamen,
  resultadoIntento,
  responder,
  sinResponder,
  vencido,
  type EstadoExamen,
  type Examen,
  type Intento,
  type Pregunta,
  type PreguntaPublica,
} from "./examenes";
import { Icon } from "../icons";

const verFecha = (iso: string) => new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });

export function EnLinea({ texto }: { texto: string }) {
  const partes: ReactNode[] = texto.split(/(`[^`]+`)/).map((p, i) => (p.startsWith("`") ? <code key={i}>{p.slice(1, -1)}</code> : <Fragment key={i}>{p}</Fragment>));
  return <>{partes}</>;
}

const TEXTO_ESTADO_EXAMEN: Record<EstadoExamen, string> = {
  borrador: "No publicado",
  programado: "Aún no abre",
  disponible: "Disponible",
  en_curso: "En curso",
  agotado: "Sin intentos",
  cerrado: "Cerrado",
};

export function MisExamenes() {
  const datos = useAtom(datosAtom);
  const sesion = useAtom(sesionAtom);
  const route = useAtom(routeAtom);
  const cursoAbierto = (d: typeof datos, correo: string) => d.paralelos.find((p) => p.id === route.curso && p.estudiantes.some((e) => e.correo === correo));
  if (sesion.rol !== "estudiante" || !sesion.correo) return null;
  const correo = sesion.correo;
  const paralelo = cursoAbierto(datos, correo);
  if (!paralelo) return null;
  const lista = datos.examenes.filter((e) => e.paraleloId === paralelo.id && e.publicado);
  return (
    <section>
      {lista.length === 0 && <p className="muted">No tienes exámenes por ahora.</p>}
      {lista.map((ex) => {
        const estado = estadoExamen(ex, correo, datos.intentos);
        return (
          <button key={ex.id} className="pr-tarea ex-fila" onClick={() => navegarExamen(ex.id)}>
            <span className="ex-fila-titulo">{ex.titulo}</span>
            <span className={`pf-estado ex-${estado}`}>{TEXTO_ESTADO_EXAMEN[estado]}</span>
            <span className="muted ex-fila-datos">
              {ex.minutos ? `${ex.minutos} minutos` : "Sin límite de tiempo"} · {puntosExamen(ex)} puntos
              {ex.cierra ? ` · cierra ${verFecha(ex.cierra)}` : ""}
            </span>
          </button>
        );
      })}
    </section>
  );
}

export function RendirExamen() {
  const route = useAtom(routeAtom);
  const datos = useAtom(datosAtom);
  const sesion = useAtom(sesionAtom);
  const [cargado, setCargado] = useState(false);
  const [resultadoDe, setResultadoDe] = useState<string | null>(null);
  useEffect(() => {
    void recargarDatos().then(() => setCargado(true));
  }, []);
  const ex = datos.examenes.find((e) => e.id === route.examen);
  if (!cargado) return <EsqueletoExamen />;
  const correo = sesion.correo;
  const paralelo = ex && correo ? datos.paralelos.find((p) => p.id === ex.paraleloId && p.estudiantes.some((e) => e.correo === correo)) : undefined;
  if (!ex || !correo || !paralelo || !ex.publicado) {
    return <NoEncontrada />;
  }
  const propios = intentosDe(datos.intentos, ex.id, correo);
  const activo = propios.find((i) => !i.enviado);
  if (activo && !resultadoDe) return <Toma key={activo.id} examen={ex} inicial={activo} alTerminar={(id) => setResultadoDe(id)} />;
  return <Portada examen={ex} correo={correo} propios={propios} iniciar={() => setResultadoDe(null)} />;
}

function Portada({ examen: ex, correo, propios, iniciar }: { examen: Examen; correo: string; propios: Intento[]; iniciar: () => void }) {
  const datos = useAtom(datosAtom);
  const [codigo, setCodigo] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [error, setError] = useState("");
  const estado = estadoExamen(ex, correo, datos.intentos);
  const enviados = propios.filter((i) => i.enviado);
  const permitidos = intentosPermitidos(ex, correo);
  const nota = notaExamen(ex, datos.intentos, correo);
  const verNota = puedeVerResultados(ex, correo, datos.intentos);

  const empezar = async () => {
    try {
      await api("/api/examen/iniciar", { examenId: ex.id, codigo: codigo.trim() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo empezar el examen.");
      await recargarDatos();
      return;
    }
    await recargarDatos();
    iniciar();
  };

  return (
    <div className="pr-pagina ex-portada">
      <button className="btn ghost sm" onClick={() => navegarCurso(ex.paraleloId, "examenes")}>
        <Icon.arrowLeft className="ico" /> Volver a exámenes
      </button>
      <h1>{ex.titulo}</h1>
      {ex.instrucciones && <p className="ex-instrucciones">{ex.instrucciones}</p>}
      <dl className="ex-datos">
        <div>
          <dt>Tiempo</dt>
          <dd>{ex.minutos ? `${ex.minutos + (ex.prorrogas[correo]?.minutos ?? 0)} minutos` : "Sin límite"}</dd>
        </div>
        <div>
          <dt>Puntos</dt>
          <dd>{puntosExamen(ex)}</dd>
        </div>
        <div>
          <dt>Intentos</dt>
          <dd>
            {enviados.length} de {permitidos === Infinity ? "ilimitados" : permitidos}
          </dd>
        </div>
        {ex.abre && (
          <div>
            <dt>Abre</dt>
            <dd>{verFecha(ex.abre)}</dd>
          </div>
        )}
        {ex.cierra && (
          <div>
            <dt>Cierra</dt>
            <dd>{verFecha(ex.prorrogas[correo]?.cierra ?? ex.cierra)}</dd>
          </div>
        )}
      </dl>
      {estado === "disponible" && (
        <div className="ex-inicio">
          {ex.minutos && <p className="pr-aviso">Al empezar corre el tiempo, aunque cierres la página. Al terminar el tiempo se envía solo.</p>}
          {ex.unaALaVez && <p className="muted">Se muestra una pregunta a la vez{ex.sinRetroceder ? " y no se puede volver a las anteriores" : ""}.</p>}
          {ex.compromiso && (
            <label className="ex-compromiso">
              <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
              <span>{ex.compromiso}</span>
            </label>
          )}
          {ex.requiereCodigo && (
            <label className="py-entradas">
              <span>Código de acceso</span>
              <input
                className="ex-codigo-acceso"
                value={codigo}
                onChange={(e) => {
                  setCodigo(e.target.value);
                  setError("");
                }}
              />
            </label>
          )}
          {error && <p className="pr-aviso" role="alert">{error}</p>}
          <button className="btn primary" disabled={!!ex.compromiso && !acepta} onClick={() => void empezar()}>
            {enviados.length ? "Volver a intentar" : "Empezar el examen"}
          </button>
        </div>
      )}
      {estado === "programado" && <p className="muted">El examen todavía no abre.</p>}
      {estado === "cerrado" && !enviados.length && <p className="muted">El examen ya cerró.</p>}
      {estado === "agotado" && <p className="muted">Ya usaste todos tus intentos.</p>}
      {enviados.length > 0 && (
        <section className="ex-resultado">
          <h2>Resultados</h2>
          {!verNota && <p className="muted">Tu entrega se registró. Los resultados no están disponibles por ahora.</p>}
          {verNota && nota && (
            <p className="ex-nota">
              Nota: <strong>{nota.nota}</strong> de {nota.maximo}
              {nota.porRevisar > 0 && <span className="muted"> · faltan {nota.porRevisar} por revisar</span>}
            </p>
          )}
          {enviados.map((i) => (
            <p key={i.id} className="muted ex-intento-linea">
              Intento {i.numero} · enviado {verFecha(i.enviado!)}
              {i.autoenviado ? " · se envió solo al terminar el tiempo" : ""}
              {verNota ? ` · ${resultadoIntento(ex, i).nota} puntos` : ""}
            </p>
          ))}
          {verNota && nota && <DetalleResultados examen={ex} intento={nota.intento} correctas={puedeVerCorrectas(ex, correo, datos.intentos)} />}
        </section>
      )}
    </div>
  );
}

function textoRespuesta(p: Pregunta, r: unknown): string {
  if (r == null || r === "") return "Sin responder";
  const nombre = (id: unknown) => p.opciones?.find((o) => o.id === id)?.texto ?? String(id);
  if (Array.isArray(r)) return r.length ? r.map(nombre).join(", ") : "Sin responder";
  if (typeof r === "object") return Object.entries(r as Record<string, string>).map(([a, b]) => `${a} → ${b}`).join(", ");
  return p.opciones ? nombre(r) : String(r);
}

function textoCorrecto(p: Pregunta): string | null {
  if (p.opciones) return p.opciones.filter((o) => o.correcta).map((o) => o.texto).join(", ");
  if (p.aceptadas) return p.aceptadas[0];
  if (p.numerica) return p.numerica.modo === "exacta" ? String(p.numerica.valor) : `Entre ${p.numerica.desde} y ${p.numerica.hasta}`;
  if (p.pares) return p.pares.map((x) => `${x.izq} → ${x.der}`).join(", ");
  return null;
}

function DetalleResultados({ examen: ex, intento: it, correctas }: { examen: Examen; intento: Intento; correctas: boolean }) {
  return (
    <div className="ex-detalle">
      {it.comentario && <p className="pr-comentario">Comentario: {it.comentario}</p>}
      {it.ajuste !== 0 && <p className="muted">Ajuste del profesor: {it.ajuste > 0 ? "+" : ""}{it.ajuste} puntos.</p>}
      {it.version.map((v, i) => {
        const p = buscarPregunta(ex, v.preguntaId);
        if (!p || p.tipo === "texto") return null;
        const r = puntajePregunta(ex, it, v);
        const completo = r.puntos !== null && r.puntos >= r.maximo;
        const comentario = correctas ? (completo ? p.comentarioCorrecto : p.comentarioIncorrecto) : undefined;
        const correcto = correctas ? textoCorrecto(p) : null;
        return (
          <article key={v.preguntaId} className="ex-resuelta">
            <h3>
              Pregunta {i + 1}{" "}
              <span className="muted">
                {r.puntos === null ? "por revisar" : `${Math.round(r.puntos * 100) / 100} de ${r.maximo}`}
              </span>
            </h3>
            <p>
              <EnLinea texto={p.enunciado} />
            </p>
            {p.codigoDado && <pre className="pr-codigo">{p.codigoDado}</pre>}
            <p className="ex-tu-respuesta">
              <span className="muted">Tu respuesta:</span>
            </p>
            <pre className="pr-codigo">{textoRespuesta(p, it.respuestas[v.preguntaId])}</pre>
            {correcto && (
              <p className="ex-correcta">
                Respuesta correcta: <span>{correcto}</span>
              </p>
            )}
            {comentario && (
              <p className="muted">
                <EnLinea texto={comentario} />
              </p>
            )}
            {it.manual[v.preguntaId]?.comentario && <p className="pr-comentario">{it.manual[v.preguntaId].comentario}</p>}
          </article>
        );
      })}
    </div>
  );
}

function formatoTiempo(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(seg).padStart(2, "0")}` : `${m}:${String(seg).padStart(2, "0")}`;
}

/** Rendición. Con `vistaPrevia`, el profesor la prueba sin guardar nada. */
export function Toma({ examen: ex, inicial, alTerminar, vistaPrevia }: { examen: Examen; inicial: Intento; alTerminar: (id: string) => void; vistaPrevia?: boolean }) {
  const [it, setIt] = useState(inicial);
  const actual = useRef(inicial);
  const [ahora, setAhora] = useState(() => Date.now());
  const [confirmar, setConfirmar] = useState(false);
  const [guardado, setGuardado] = useState<string | null>(null);
  const terminando = useRef(false);

  const aplicar = (cambio: (i: Intento) => Intento) => {
    const nuevo = cambio(actual.current);
    if (nuevo === actual.current) return;
    actual.current = nuevo;
    setIt(nuevo);
    if (!vistaPrevia) {
      void backend.guardarAvance(nuevo).then((vigente) => {
        sincronizar(vigente);
        setGuardado(new Date().toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      });
    }
  };

  /** El vencimiento lo decide lo guardado: así llega una prórroga sin recargar. */
  const sincronizar = (vigente?: Intento) => {
    if (vigente && vigente.vence !== actual.current.vence) {
      actual.current = { ...actual.current, vence: vigente.vence };
      setIt(actual.current);
    }
  };

  const terminar = async (auto: boolean) => {
    if (terminando.current) return;
    terminando.current = true;
    const final = enviarIntento(actual.current, auto);
    actual.current = final;
    if (!vistaPrevia) {
      await backend.guardarAvance(final);
      await recargarDatos();
    }
    alTerminar(final.id);
  };

  // Reloj y envío automático, también al volver a una pestaña o reabrir un intento ya vencido.
  useEffect(() => {
    if (vencido(actual.current)) void terminar(true);
    const t = setInterval(() => {
      setAhora(Date.now());
      if (vencido(actual.current)) void terminar(true);
    }, 1000);
    const consulta = vistaPrevia ? undefined : setInterval(() => void backend.leerIntento(actual.current.id).then(sincronizar), 5000);
    return () => {
      clearInterval(t);
      if (consulta) clearInterval(consulta);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Registro de cuando deja de ver la página. Es un dato para revisar: no bloquea ni prueba una falta.
  useEffect(() => {
    let fuera = false;
    const registrar = (tipo: "salio" | "volvio") => {
      if ((tipo === "salio") === fuera) return;
      fuera = tipo === "salio";
      aplicar((i) => (i.enviado ? i : { ...i, eventos: [...i.eventos, { tipo, t: new Date().toISOString() }] }));
    };
    const visible = () => registrar(document.hidden ? "salio" : "volvio");
    const salir = () => registrar("salio");
    const volver = () => registrar("volvio");
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("blur", salir);
    window.addEventListener("focus", volver);
    return () => {
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("blur", salir);
      window.removeEventListener("focus", volver);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const preguntas: PreguntaPublica[] = it.version.flatMap((v) => {
    const p = buscarPregunta(ex, v.preguntaId);
    return p ? [preguntaPublica(p, v)] : [];
  });
  const posicion = Math.min(it.posicion, preguntas.length - 1);
  const visibles = ex.unaALaVez ? [preguntas[posicion]] : preguntas;
  const restante = it.vence ? new Date(it.vence).getTime() - ahora : null;
  const pocoTiempo = restante !== null && restante <= 5 * 60_000;
  const faltan = sinResponder(it, ex);

  const irA = (i: number) => aplicar((x) => ({ ...x, posicion: i }));
  const marcar = (id: string) =>
    aplicar((x) => ({ ...x, marcadas: x.marcadas.includes(id) ? x.marcadas.filter((m) => m !== id) : [...x.marcadas, id], eventos: [...x.eventos, { tipo: "marca", t: new Date().toISOString(), pregunta: id }] }));

  return (
    <div className="ex-toma">
      <aside className="ex-lateral">
        <h2>{ex.titulo}</h2>
        {restante !== null && (
          <div className={`ex-reloj${pocoTiempo ? " urgente" : ""}`} role="timer" aria-label="Tiempo restante">
            {formatoTiempo(restante)}
          </div>
        )}
        {pocoTiempo && <p className="pr-aviso">Queda poco tiempo. Se enviará solo.</p>}
        <div className="ex-mapa" aria-label="Preguntas">
          {preguntas.map((p, i) => {
            const bloqueada = ex.sinRetroceder && i < posicion;
            return (
              <button
                key={p.id}
                className={`ex-celda${faltan.includes(p.id) ? "" : " lista"}${it.marcadas.includes(p.id) ? " marcada" : ""}${ex.unaALaVez && i === posicion ? " actual" : ""}`}
                disabled={bloqueada || (ex.sinRetroceder && i > posicion)}
                onClick={() => (ex.unaALaVez ? irA(i) : document.getElementById(`pregunta-${p.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }))}
                aria-label={`Pregunta ${i + 1}${faltan.includes(p.id) ? ", sin responder" : ", respondida"}${it.marcadas.includes(p.id) ? ", marcada" : ""}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="muted ex-guardado" role="status">
          {vistaPrevia ? "Vista previa: no se guarda nada." : guardado ? `Guardado a las ${guardado}` : "Tus respuestas se guardan solas."}
        </p>
        <button className="btn primary ex-enviar" onClick={() => setConfirmar(true)}>
          Enviar examen
        </button>
      </aside>

      <main className="ex-preguntas">
        {ex.instrucciones && !ex.unaALaVez && <p className="ex-instrucciones">{ex.instrucciones}</p>}
        {visibles.map((p) => (
          <VistaPregunta
            key={p.id}
            pregunta={p}
            numero={preguntas.indexOf(p) + 1}
            valor={it.respuestas[p.id]}
            marcada={it.marcadas.includes(p.id)}
            alCambiar={(v) => aplicar((x) => responder(x, p.id, v))}
            alMarcar={() => marcar(p.id)}
          />
        ))}
        {ex.unaALaVez && (
          <div className="pr-navegar">
            <button className="btn sm" disabled={posicion === 0 || ex.sinRetroceder} onClick={() => irA(posicion - 1)}>
              <Icon.arrowLeft className="ico" /> Anterior
            </button>
            <button className="btn sm primary" disabled={posicion === preguntas.length - 1} onClick={() => irA(posicion + 1)}>
              Siguiente <Icon.arrowRight className="ico" />
            </button>
          </div>
        )}
      </main>

      {confirmar && (
        <div className="ex-modal" role="dialog" aria-modal="true" aria-label="Confirmar envío">
          <div>
            <h2>¿Enviar el examen?</h2>
            {faltan.length > 0 ? <p className="pr-aviso">Tienes {faltan.length} {faltan.length === 1 ? "pregunta" : "preguntas"} sin responder.</p> : <p>Respondiste todas las preguntas.</p>}
            <p className="muted">Después de enviarlo no podrás cambiar tus respuestas.</p>
            <div className="pr-acciones">
              <button className="btn primary" onClick={() => void terminar(false)}>
                Sí, enviar
              </button>
              <button className="btn" onClick={() => setConfirmar(false)}>
                Seguir respondiendo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function VistaPregunta({ pregunta: p, numero, valor, marcada, alCambiar, alMarcar }: { pregunta: PreguntaPublica; numero: number; valor: unknown; marcada: boolean; alCambiar: (v: unknown) => void; alMarcar: () => void }) {
  const nombre = `respuesta-${p.id}`;
  return (
    <article className="ex-pregunta" id={`pregunta-${p.id}`}>
      <header>
        <h3>{p.tipo === "texto" ? "Información" : `Pregunta ${numero}`}</h3>
        {p.tipo !== "texto" && <span className="muted">{p.puntos} {p.puntos === 1 ? "punto" : "puntos"}</span>}
        <span className="spacer" />
        {p.tipo !== "texto" && (
          <button className={`btn ghost xs${marcada ? " accent" : ""}`} onClick={alMarcar} aria-pressed={marcada}>
            {marcada ? "⚑ Marcada" : "⚐ Marcar"}
          </button>
        )}
      </header>
      <p>
        <EnLinea texto={p.enunciado} />
      </p>
      {p.codigoDado && <pre className="pr-codigo">{p.codigoDado}</pre>}
      {(p.tipo === "opcion" || p.tipo === "vf") &&
        p.opciones?.map((o) => (
          <label key={o.id} className="ex-opcion">
            <input type="radio" name={nombre} checked={valor === o.id} onChange={() => alCambiar(o.id)} />
            <span className="ex-opcion-texto">{o.texto}</span>
          </label>
        ))}
      {p.tipo === "multiple" &&
        p.opciones?.map((o) => {
          const lista = Array.isArray(valor) ? (valor as string[]) : [];
          return (
            <label key={o.id} className="ex-opcion">
              <input type="checkbox" checked={lista.includes(o.id)} onChange={(e) => alCambiar(e.target.checked ? [...lista, o.id] : lista.filter((x) => x !== o.id))} />
              <span className="ex-opcion-texto">{o.texto}</span>
            </label>
          );
        })}
      {p.tipo === "corta" && <input className="ex-corta" aria-label="Tu respuesta" value={(valor as string) ?? ""} onChange={(e) => alCambiar(e.target.value)} />}
      {p.tipo === "numerica" && <input className="ex-corta" inputMode="decimal" aria-label="Tu respuesta numérica" value={(valor as string) ?? ""} onChange={(e) => alCambiar(e.target.value)} />}
      {p.tipo === "emparejar" &&
        p.izquierdas?.map((izq) => {
          const dadas = (valor as Record<string, string>) ?? {};
          return (
            <label key={izq} className="ex-par">
              <code>{izq}</code>
              <Selector value={dadas[izq] ?? ""} onChange={(e) => alCambiar({ ...dadas, [izq]: e.target.value })}>
                <option value="">Elegir…</option>
                {p.derechas?.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Selector>
            </label>
          );
        })}
      {p.tipo === "ensayo" && <textarea className="pr-editor ex-ensayo" aria-label="Tu respuesta" rows={7} value={(valor as string) ?? ""} onChange={(e) => alCambiar(e.target.value)} />}
      {p.tipo === "codigo" && <EditorCodigo pregunta={p} valor={valor} alCambiar={alCambiar} />}
    </article>
  );
}

function EditorCodigo({ pregunta: p, valor, alCambiar }: { pregunta: PreguntaPublica; valor: unknown; alCambiar: (v: unknown) => void }) {
  const codigo = (valor as string | undefined) ?? p.inicial ?? "";
  const [entradas, setEntradas] = useState("");
  const [estado, setEstado] = useState("");
  const [salida, setSalida] = useState<PythonResult | null>(null);
  const ejecutar = async () => {
    setEstado(TEXTO_ESTADO.cargando);
    setSalida(await ejecutarPython({ codigo, entradas: leerEntradas(entradas) }, (s) => setEstado(TEXTO_ESTADO[s])));
    setEstado("");
  };
  return (
    <div className="ex-codigo">
      <textarea
        className="pr-editor"
        aria-label="Tu código"
        rows={10}
        spellCheck={false}
        value={codigo}
        onChange={(e) => alCambiar(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Tab" && !e.shiftKey) {
            e.preventDefault();
            document.execCommand("insertText", false, "    ");
          }
        }}
      />
      {usaInput(codigo) && (
        <label className="py-entradas">
          <span>Entradas para probar, una por línea</span>
          <textarea rows={2} value={entradas} onChange={(e) => setEntradas(e.target.value)} spellCheck={false} />
        </label>
      )}
      <div className="pr-acciones">
        <button className="btn sm" onClick={() => void ejecutar()} disabled={!!estado || !codigo.trim()}>
          <Icon.play className="ico" size={12} /> Probar mi código
        </button>
        {estado && <span className="muted py-estado">{estado}</span>}
      </div>
      {salida && <SalidaPython resultado={salida} />}
      <p className="muted pr-nota">Las pruebas de calificación son ocultas: se ejecutan después, desde la cuenta del profesor.</p>
    </div>
  );
}
