// Exámenes del profesor: lista, edición, vista previa, moderación, calificación y estadísticas.
import { ControlSeccion, SelectorParcial } from "./Parciales";
import { Selector } from "../Selector";
import { useEffect, useState } from "react";
import { ejecutarPython } from "../../python/client";
import { materiaIdAtom, normalizar } from "../practica/modelo";
import { backend, conDatos, nuevoId, recargarDatos, datosAtom } from "./almacen";
import { avisosDeReglas } from "./evaluar";
import { EnLinea, Toma } from "./ExamenEstudiante";
import {
  buscarPregunta,
  estadisticas,
  examenNuevo,
  iniciarIntento,
  intentosDe,
  notaExamen,
  problemasExamen,
  puntajePregunta,
  puntosExamen,
  resultadoIntento,
  vencido,
  type Examen,
  type Grupo,
  type Intento,
  type Pregunta,
  type TipoPregunta,
} from "./examenes";
import type { Datos, Paralelo } from "./modelo";
import { Icon } from "../icons";

const NOMBRE_TIPO: Record<TipoPregunta, string> = {
  opcion: "Opción múltiple",
  vf: "Verdadero o falso",
  multiple: "Varias respuestas",
  corta: "Respuesta corta",
  numerica: "Numérica",
  emparejar: "Emparejar",
  ensayo: "Ensayo",
  codigo: "Código Python",
  texto: "Solo texto",
};
const verFecha = (iso: string) => new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });
const aLocal = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const deLocal = (v: string) => (v ? new Date(v).toISOString() : undefined);
const redondear = (n: number) => Math.round(n * 100) / 100;
const lineas = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);

type Vista = { modo: "lista" } | { modo: "editar"; examen: Examen } | { modo: "previa"; examen: Examen } | { modo: "moderar"; id: string } | { modo: "calificar"; id: string; correo: string } | { modo: "estadisticas"; id: string };

export function ExamenesProfesor({ datos, paralelo }: { datos: Datos; paralelo: Paralelo }) {
  const [vista, setVista] = useState<Vista>({ modo: "lista" });
  const lista = datos.examenes.filter((e) => e.paraleloId === paralelo.id);
  const volver = () => setVista({ modo: "lista" });

  if (vista.modo === "editar") return <Editor inicial={vista.examen} conIntentos={datos.intentos.some((i) => i.examenId === vista.examen.id)} volver={volver} previa={(examen) => setVista({ modo: "previa", examen })} />;
  if (vista.modo === "previa") return <VistaPrevia examen={vista.examen} volver={() => setVista({ modo: "editar", examen: vista.examen })} />;
  const ex = "id" in vista ? lista.find((e) => e.id === vista.id) : undefined;
  if (vista.modo === "moderar" && ex) return <Moderar datos={datos} paralelo={paralelo} examen={ex} volver={volver} calificar={(correo) => setVista({ modo: "calificar", id: ex.id, correo })} />;
  if (vista.modo === "calificar" && ex) return <Calificar datos={datos} paralelo={paralelo} examen={ex} correo={vista.correo} cambiar={(correo) => setVista({ modo: "calificar", id: ex.id, correo })} volver={() => setVista({ modo: "moderar", id: ex.id })} />;
  if (vista.modo === "estadisticas" && ex) return <Estadisticas datos={datos} examen={ex} volver={volver} />;

  return (
    <>
      <ControlSeccion curso={paralelo} seccion="examenes" nombre="Exámenes" />
      <div className="pf-cab">
        <h2>Exámenes</h2>
        <span className="spacer" />
        <button className="btn sm primary" onClick={() => setVista({ modo: "editar", examen: examenNuevo(nuevoId(), paralelo.id) })}>
          Nuevo examen
        </button>
      </div>
      <table className="pf-tabla">
        <thead>
          <tr>
            <th>Examen</th>
            <th>Estado</th>
            <th>Tiempo</th>
            <th>Puntos</th>
            <th>Entregas</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lista.map((e) => {
            const entregas = new Set(datos.intentos.filter((i) => i.examenId === e.id && i.enviado).map((i) => i.correo)).size;
            return (
              <tr key={e.id}>
                <td>{e.titulo}</td>
                <td>
                  <span className={`pf-estado ${e.publicado ? "abierta" : "borrador"}`}>{e.publicado ? "Publicado" : "Borrador"}</span>
                  {e.oculto && <span className="pf-estado borrador oc-marca">Oculto</span>}
                </td>
                <td>{e.minutos ? `${e.minutos} min` : "Sin límite"}</td>
                <td>{puntosExamen(e)}</td>
                <td>
                  {entregas} de {paralelo.estudiantes.length}
                </td>
                <td className="der">
                  <button className="btn ghost xs" onClick={() => setVista({ modo: "editar", examen: e })}>
                    Editar
                  </button>
                  <button className="btn ghost xs" aria-label={`${e.oculto ? "Mostrar" : "Ocultar"} ${e.titulo}`} onClick={() => void conDatos((b) => b.guardarExamen({ ...e, oculto: !e.oculto }))}>
                    {e.oculto ? "Mostrar" : "Ocultar"}
                  </button>
                  <button className="btn ghost xs" onClick={() => setVista({ modo: "moderar", id: e.id })}>
                    Moderar
                  </button>
                  <button className="btn ghost xs" onClick={() => setVista({ modo: "estadisticas", id: e.id })}>
                    Estadísticas
                  </button>
                  <button
                    className="btn ghost xs"
                    onClick={() => {
                      const n = datos.intentos.filter((i) => i.examenId === e.id).length;
                      if (confirm(`¿Eliminar «${e.titulo}»${n ? ` y sus ${n} intentos` : ""}? No se puede deshacer.`)) void conDatos((b) => b.borrarExamen(e.id));
                    }}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            );
          })}
          {lista.length === 0 && (
            <tr>
              <td colSpan={6} className="muted">
                Aún no hay exámenes.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}

// ---- Edición ----

function preguntaNueva(tipo: TipoPregunta): Pregunta {
  const id = nuevoId();
  const base: Pregunta = { id, tipo, enunciado: "" };
  if (tipo === "opcion" || tipo === "multiple") base.opciones = [{ id: `${id}-a`, texto: "", correcta: true }, { id: `${id}-b`, texto: "" }];
  if (tipo === "vf") base.opciones = [{ id: `${id}-v`, texto: "Verdadero", correcta: true }, { id: `${id}-f`, texto: "Falso" }];
  if (tipo === "corta") base.aceptadas = [];
  if (tipo === "numerica") base.numerica = { modo: "exacta", valor: 0, margen: 0 };
  if (tipo === "emparejar") base.pares = [{ izq: "", der: "" }];
  if (tipo === "codigo") base.codigo = { casos: [{ entradas: [], esperada: "" }], prohibir: ["break", "continue", "pass", "externas"] };
  return base;
}

function Editor({ inicial, conIntentos, volver, previa }: { inicial: Examen; conIntentos: boolean; volver: () => void; previa: (e: Examen) => void }) {
  const [ex, setEx] = useState(inicial);
  const [problemas, setProblemas] = useState<string[]>([]);
  const [banco, setBanco] = useState<Pregunta[] | null>(null);
  const cambiar = (c: Partial<Examen>) => setEx((e) => ({ ...e, ...c }));
  const cambiarGrupo = (id: string, c: Partial<Grupo>) => setEx((e) => ({ ...e, grupos: e.grupos.map((g) => (g.id === id ? { ...g, ...c } : g)) }));
  const guardar = async (publicado: boolean) => {
    const final = { ...ex, publicado };
    const lista = publicado ? problemasExamen(final) : [];
    setProblemas(lista);
    if (lista.length) return;
    await conDatos((b) => b.guardarExamen(final));
    volver();
  };
  const abrirBanco = async () => {
    const r = await fetch(`/materia-profesor/banco.json${materiaIdAtom.get() === "fp" ? "" : `?m=${materiaIdAtom.get()}`}`);
    setBanco(r.ok ? ((await r.json()) as Pregunta[]) : []);
  };
  return (
    <div className="pf-form ex-editor">
      <button className="btn ghost sm" onClick={volver}>
        <Icon.arrowLeft className="ico" /> Volver a exámenes
      </button>
      <h2>{inicial.titulo ? "Editar examen" : "Nuevo examen"}</h2>
      <label>
        Título
        <input value={ex.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} />
      </label>
      <label>
        Instrucciones
        <textarea className="pr-editor ex-sin-mono" rows={3} value={ex.instrucciones} onChange={(e) => cambiar({ instrucciones: e.target.value })} />
      </label>
      <label>
        Compromiso de honor (opcional)
        <textarea className="pr-editor ex-sin-mono" rows={2} value={ex.compromiso ?? ""} onChange={(e) => cambiar({ compromiso: e.target.value || undefined })} />
      </label>

      <h3>Disponibilidad</h3>
      <div className="pf-linea">
        <label>
          Parcial
          <SelectorParcial etiqueta="Parcial del examen" valor={ex.parcial} cambiar={(v) => cambiar({ parcial: v })} />
        </label>
        <label>
          Abre
          <input type="datetime-local" value={aLocal(ex.abre)} onChange={(e) => cambiar({ abre: deLocal(e.target.value) })} />
        </label>
        <label>
          Fecha de entrega
          <input type="datetime-local" value={aLocal(ex.entrega)} onChange={(e) => cambiar({ entrega: deLocal(e.target.value) })} />
        </label>
        <label>
          Cierra
          <input type="datetime-local" value={aLocal(ex.cierra)} onChange={(e) => cambiar({ cierra: deLocal(e.target.value) })} />
        </label>
        <label>
          Código de acceso
          <input value={ex.codigoAcceso ?? ""} onChange={(e) => cambiar({ codigoAcceso: e.target.value || undefined })} />
        </label>
      </div>

      <h3>Tiempo e intentos</h3>
      <div className="pf-linea">
        <label>
          Minutos (vacío: sin límite)
          <input type="number" min={1} value={ex.minutos ?? ""} onChange={(e) => cambiar({ minutos: e.target.value ? Number(e.target.value) : undefined })} />
        </label>
        <label>
          Intentos (-1: ilimitados)
          <input type="number" min={-1} value={ex.intentos} onChange={(e) => cambiar({ intentos: Number(e.target.value) || 1 })} />
        </label>
        <label>
          Nota que cuenta
          <Selector value={ex.politica} onChange={(e) => cambiar({ politica: e.target.value as Examen["politica"] })}>
            <option value="mejor">La más alta</option>
            <option value="ultimo">La del último intento</option>
          </Selector>
        </label>
      </div>

      <h3>Presentación y resultados</h3>
      <div className="ex-casillas">
        <label>
          <input type="checkbox" checked={ex.mezclarOpciones} onChange={(e) => cambiar({ mezclarOpciones: e.target.checked })} /> Mezclar las opciones
        </label>
        <label>
          <input type="checkbox" checked={ex.unaALaVez} onChange={(e) => cambiar({ unaALaVez: e.target.checked, sinRetroceder: e.target.checked && ex.sinRetroceder })} /> Una pregunta a la vez
        </label>
        <label>
          <input type="checkbox" disabled={!ex.unaALaVez} checked={ex.sinRetroceder} onChange={(e) => cambiar({ sinRetroceder: e.target.checked })} /> Sin volver a las anteriores
        </label>
        <label>
          <input type="checkbox" checked={ex.verCorrectas} onChange={(e) => cambiar({ verCorrectas: e.target.checked })} /> Mostrar las respuestas correctas
        </label>
      </div>
      <div className="pf-linea">
        <label>
          Ver resultados
          <Selector value={ex.resultados} onChange={(e) => cambiar({ resultados: e.target.value as Examen["resultados"] })}>
            <option value="siempre">Al enviar</option>
            <option value="tras_ultimo">Tras el último intento</option>
            <option value="nunca">Nunca</option>
          </Selector>
        </label>
        <label>
          Correctas visibles desde
          <input type="datetime-local" disabled={!ex.verCorrectas} value={aLocal(ex.correctasDesde)} onChange={(e) => cambiar({ correctasDesde: deLocal(e.target.value) })} />
        </label>
      </div>

      <div className="pf-cab ex-cab-preguntas">
        <h3>Preguntas · {puntosExamen(ex)} puntos</h3>
        <span className="spacer" />
        {!conIntentos && (
          <>
            <button className="btn sm" onClick={() => cambiar({ grupos: [...ex.grupos, { id: nuevoId(), titulo: `Grupo ${ex.grupos.length + 1}`, elegir: 1, puntos: 1, preguntas: [] }] })}>
              Nuevo grupo
            </button>
            <button className="btn sm" onClick={() => void abrirBanco()}>
              Agregar del banco
            </button>
          </>
        )}
      </div>
      {conIntentos && <p className="pr-aviso">Este examen ya tiene intentos: las preguntas quedan bloqueadas para no alterar lo que ya se rindió.</p>}
      <p className="muted">Cada estudiante recibe de cada grupo la cantidad indicada de preguntas, elegidas al azar.</p>
      {banco && (
        <Banco
          banco={banco}
          cerrar={() => setBanco(null)}
          agregar={(preguntas) => {
            cambiar({ grupos: [...ex.grupos, { id: nuevoId(), titulo: `Grupo ${ex.grupos.length + 1}`, elegir: preguntas.length, puntos: 1, preguntas: preguntas.map((p) => copiarPregunta(p)) }] });
            setBanco(null);
          }}
        />
      )}
      {ex.grupos.map((g) => (
        <fieldset key={g.id} className="ex-grupo" disabled={conIntentos}>
          <div className="pf-linea">
            <label className="crece">
              Grupo
              <input value={g.titulo} onChange={(e) => cambiarGrupo(g.id, { titulo: e.target.value })} />
            </label>
            <label>
              Elegir
              <input type="number" min={1} value={g.elegir} onChange={(e) => cambiarGrupo(g.id, { elegir: Number(e.target.value) || 1 })} />
            </label>
            <label>
              Puntos por pregunta
              <input type="number" min={0} step="any" value={g.puntos} onChange={(e) => cambiarGrupo(g.id, { puntos: Number(e.target.value) })} />
            </label>
            <button type="button" className="btn ghost xs" onClick={() => cambiar({ grupos: ex.grupos.filter((x) => x.id !== g.id) })}>
              Quitar grupo
            </button>
          </div>
          {g.preguntas.map((p, i) => (
            <EditorPregunta
              key={p.id}
              numero={i + 1}
              pregunta={p}
              cambiar={(c) => cambiarGrupo(g.id, { preguntas: g.preguntas.map((x) => (x.id === p.id ? { ...x, ...c } : x)) })}
              quitar={() => cambiarGrupo(g.id, { preguntas: g.preguntas.filter((x) => x.id !== p.id) })}
            />
          ))}
          <label className="ex-agregar">
            Agregar pregunta:{" "}
            <Selector
              value=""
              aria-label={`Agregar pregunta a ${g.titulo}`}
              onChange={(e) => {
                if (e.target.value) cambiarGrupo(g.id, { preguntas: [...g.preguntas, preguntaNueva(e.target.value as TipoPregunta)] });
              }}
            >
              <option value="">Elegir tipo…</option>
              {Object.entries(NOMBRE_TIPO).map(([t, n]) => (
                <option key={t} value={t}>
                  {n}
                </option>
              ))}
            </Selector>
          </label>
        </fieldset>
      ))}
      {problemas.length > 0 && (
        <ul className="ex-problemas" role="alert">
          {problemas.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <div className="pr-acciones ex-guardar">
        <button className="btn sm primary" onClick={() => void guardar(true)}>
          Publicar
        </button>
        <button className="btn sm" onClick={() => void guardar(false)}>
          Guardar borrador
        </button>
        <button className="btn sm" disabled={!ex.grupos.some((g) => g.preguntas.length)} onClick={() => previa(ex)}>
          Vista previa
        </button>
        <button className="btn ghost sm" onClick={volver}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function copiarPregunta(p: Pregunta): Pregunta {
  const id = nuevoId();
  return { ...p, id, opciones: p.opciones?.map((o, i) => ({ ...o, id: `${id}-${i}` })) };
}

function Banco({ banco, agregar, cerrar }: { banco: Pregunta[]; agregar: (p: Pregunta[]) => void; cerrar: () => void }) {
  const [elegidas, setElegidas] = useState<string[]>([]);
  const temas = [...new Set(banco.map((p) => p.tema ?? 0))].sort((a, b) => a - b);
  return (
    <div className="ex-banco">
      <h3>Banco de preguntas (borrador)</h3>
      {temas.map((t) => (
        <details key={t} open>
          <summary>Tema {t}</summary>
          {banco
            .filter((p) => (p.tema ?? 0) === t)
            .map((p) => (
              <label key={p.id} className="pr-item">
                <input type="checkbox" checked={elegidas.includes(p.id)} onChange={(e) => setElegidas((x) => (e.target.checked ? [...x, p.id] : x.filter((y) => y !== p.id)))} />
                <span>
                  <span className="muted">{NOMBRE_TIPO[p.tipo]}:</span> {p.enunciado.replace(/`/g, "").slice(0, 80)}
                  {p.codigoDado ? <code className="ex-banco-codigo"> {p.codigoDado.split("\n")[0]}</code> : null}
                </span>
              </label>
            ))}
        </details>
      ))}
      <div className="pr-acciones">
        <button className="btn sm primary" disabled={!elegidas.length} onClick={() => agregar(banco.filter((p) => elegidas.includes(p.id)))}>
          Agregar {elegidas.length} como grupo
        </button>
        <button className="btn ghost sm" onClick={cerrar}>
          Cerrar
        </button>
      </div>
    </div>
  );
}

function EditorPregunta({ numero, pregunta: p, cambiar, quitar }: { numero: number; pregunta: Pregunta; cambiar: (c: Partial<Pregunta>) => void; quitar: () => void }) {
  const opciones = p.opciones ?? [];
  const cambiarOpcion = (id: string, c: { texto?: string; correcta?: boolean }) =>
    cambiar({ opciones: opciones.map((o) => (o.id === id ? { ...o, ...c } : c.correcta && p.tipo !== "multiple" ? { ...o, correcta: false } : o)) });
  return (
    <div className="ex-editar-pregunta">
      <div className="pf-cab">
        <strong>
          {numero}. {NOMBRE_TIPO[p.tipo]}
        </strong>
        <span className="spacer" />
        <button type="button" className="btn ghost xs" onClick={quitar}>
          Quitar
        </button>
      </div>
      <label>
        Enunciado
        <textarea className="pr-editor ex-sin-mono" rows={2} value={p.enunciado} onChange={(e) => cambiar({ enunciado: e.target.value })} />
      </label>
      {p.tipo !== "texto" && p.tipo !== "ensayo" && p.tipo !== "codigo" && (
        <label>
          Código del enunciado (opcional)
          <textarea className="pr-editor" rows={Math.max(2, (p.codigoDado ?? "").split("\n").length)} spellCheck={false} value={p.codigoDado ?? ""} onChange={(e) => cambiar({ codigoDado: e.target.value || undefined })} />
        </label>
      )}
      {opciones.length > 0 &&
        opciones.map((o) => (
          <div key={o.id} className="ex-editar-opcion">
            <input
              type={p.tipo === "multiple" ? "checkbox" : "radio"}
              name={`correcta-${p.id}`}
              aria-label="Respuesta correcta"
              checked={!!o.correcta}
              onChange={(e) => cambiarOpcion(o.id, { correcta: e.target.checked })}
            />
            <input aria-label="Texto de la opción" readOnly={p.tipo === "vf"} value={o.texto} onChange={(e) => cambiarOpcion(o.id, { texto: e.target.value })} />
            {p.tipo !== "vf" && opciones.length > 2 && (
              <button type="button" className="btn ghost xs" onClick={() => cambiar({ opciones: opciones.filter((x) => x.id !== o.id) })}>
                Quitar
              </button>
            )}
          </div>
        ))}
      {(p.tipo === "opcion" || p.tipo === "multiple") && (
        <button type="button" className="btn ghost xs" onClick={() => cambiar({ opciones: [...opciones, { id: nuevoId(), texto: "" }] })}>
          Agregar opción
        </button>
      )}
      {p.tipo === "corta" && (
        <label>
          Respuestas aceptadas, una por línea
          <textarea className="pr-editor ex-sin-mono" rows={2} value={(p.aceptadas ?? []).join("\n")} onChange={(e) => cambiar({ aceptadas: e.target.value.split("\n") })} onBlur={(e) => cambiar({ aceptadas: lineas(e.target.value) })} />
        </label>
      )}
      {p.tipo === "numerica" && p.numerica && (
        <div className="pf-linea">
          <label>
            Modo
            <Selector value={p.numerica.modo} onChange={(e) => cambiar({ numerica: e.target.value === "rango" ? { modo: "rango", desde: 0, hasta: 0 } : { modo: "exacta", valor: 0, margen: 0 } })}>
              <option value="exacta">Valor y margen</option>
              <option value="rango">Rango</option>
            </Selector>
          </label>
          {p.numerica.modo === "exacta" ? (
            <>
              <label>
                Valor
                <input type="number" step="any" value={p.numerica.valor} onChange={(e) => cambiar({ numerica: { modo: "exacta", valor: Number(e.target.value), margen: (p.numerica as { margen: number }).margen } })} />
              </label>
              <label>
                Margen
                <input type="number" min={0} step="any" value={p.numerica.margen} onChange={(e) => cambiar({ numerica: { modo: "exacta", valor: (p.numerica as { valor: number }).valor, margen: Number(e.target.value) } })} />
              </label>
            </>
          ) : (
            <>
              <label>
                Desde
                <input type="number" step="any" value={p.numerica.desde} onChange={(e) => cambiar({ numerica: { modo: "rango", desde: Number(e.target.value), hasta: (p.numerica as { hasta: number }).hasta } })} />
              </label>
              <label>
                Hasta
                <input type="number" step="any" value={p.numerica.hasta} onChange={(e) => cambiar({ numerica: { modo: "rango", desde: (p.numerica as { desde: number }).desde, hasta: Number(e.target.value) } })} />
              </label>
            </>
          )}
        </div>
      )}
      {p.tipo === "emparejar" && (
        <>
          {(p.pares ?? []).map((x, i) => (
            <div key={i} className="pf-linea">
              <input aria-label="Lado izquierdo" placeholder="Izquierda" value={x.izq} onChange={(e) => cambiar({ pares: (p.pares ?? []).map((y, j) => (j === i ? { ...y, izq: e.target.value } : y)) })} />
              <input aria-label="Lado derecho" placeholder="Derecha" value={x.der} onChange={(e) => cambiar({ pares: (p.pares ?? []).map((y, j) => (j === i ? { ...y, der: e.target.value } : y)) })} />
            </div>
          ))}
          <button type="button" className="btn ghost xs" onClick={() => cambiar({ pares: [...(p.pares ?? []), { izq: "", der: "" }] })}>
            Agregar par
          </button>
        </>
      )}
      {p.tipo === "codigo" && p.codigo && (
        <>
          <label>
            Código inicial para el estudiante (opcional)
            <textarea className="pr-editor" rows={2} spellCheck={false} value={p.codigo.inicial ?? ""} onChange={(e) => cambiar({ codigo: { ...p.codigo!, inicial: e.target.value || undefined } })} />
          </label>
          <label>
            Llamadas de prueba, ocultas
            <textarea className="pr-editor" rows={2} spellCheck={false} value={p.codigo.llamadas ?? ""} onChange={(e) => cambiar({ codigo: { ...p.codigo!, llamadas: e.target.value || undefined } })} />
          </label>
          {p.codigo.casos.map((c, i) => (
            <div key={i} className="pf-linea ex-caso">
              <label className="crece">
                Entradas del caso {i + 1}, una por línea
                <textarea className="pr-editor" rows={2} spellCheck={false} value={c.entradas.join("\n")} onChange={(e) => cambiar({ codigo: { ...p.codigo!, casos: p.codigo!.casos.map((x, j) => (j === i ? { ...x, entradas: e.target.value ? e.target.value.split("\n") : [] } : x)) } })} />
              </label>
              <label className="crece">
                Salida esperada
                <textarea className="pr-editor" rows={2} spellCheck={false} value={c.esperada} onChange={(e) => cambiar({ codigo: { ...p.codigo!, casos: p.codigo!.casos.map((x, j) => (j === i ? { ...x, esperada: e.target.value } : x)) } })} />
              </label>
            </div>
          ))}
          <button type="button" className="btn ghost xs" onClick={() => cambiar({ codigo: { ...p.codigo!, casos: [...p.codigo!.casos, { entradas: [], esperada: "" }] } })}>
            Agregar caso oculto
          </button>
        </>
      )}
    </div>
  );
}

function VistaPrevia({ examen: ex, volver }: { examen: Examen; volver: () => void }) {
  const [semilla] = useState(() => `previa-${Date.now()}`);
  const inicial = iniciarIntento(ex, semilla, [], semilla);
  return (
    <div>
      <p className="pf-demo">
        Vista previa: así lo verá un estudiante. No se guarda nada.{" "}
        <button className="btn xs" onClick={volver}>
          Volver a editar
        </button>
      </p>
      <Toma examen={ex} inicial={inicial} alTerminar={volver} vistaPrevia />
    </div>
  );
}

// ---- Moderación ----

function Moderar({ datos, paralelo, examen: ex, volver, calificar }: { datos: Datos; paralelo: Paralelo; examen: Examen; volver: () => void; calificar: (correo: string) => void }) {
  const [estado, setEstado] = useState("");
  const [prorroga, setProrroga] = useState<string | null>(null);
  const [minutos, setMinutos] = useState("");
  const [intentos, setIntentos] = useState("");

  // Un intento vencido cuyo estudiante no volvió se envía aquí, con la hora de vencimiento.
  useEffect(() => {
    const vencidos = datos.intentos.filter((i) => i.examenId === ex.id && vencido(i));
    if (vencidos.length) void Promise.all(vencidos.map((i) => backend.guardarIntento({ ...i, enviado: i.vence!, autoenviado: true, eventos: [...i.eventos, { tipo: "autoenvio", t: i.vence! }] }))).then(recargarDatos);
  }, [datos.intentos, ex.id]);

  const calificarCodigoTodos = async () => {
    const pendientes = datos.intentos.filter((i) => i.examenId === ex.id && i.enviado);
    let hechos = 0;
    for (const it of pendientes) {
      setEstado(`Ejecutando pruebas ocultas: ${++hechos} de ${pendientes.length}…`);
      await backend.guardarIntento(await calificarCodigo(ex, it));
    }
    await recargarDatos();
    setEstado(pendientes.length ? "Pruebas de código ejecutadas." : "Todavía no hay entregas.");
  };

  const guardarProrroga = async (correo: string) => {
    const previa = ex.prorrogas[correo] ?? {};
    const nueva = { ...previa, minutos: minutos ? Number(minutos) : undefined, intentos: intentos ? Number(intentos) : undefined };
    await conDatos((b) => b.guardarExamen({ ...ex, prorrogas: { ...ex.prorrogas, [correo]: nueva } }));
    // Un intento en curso recibe el tiempo extra al momento.
    const activo = intentosDe(datos.intentos, ex.id, correo).find((i) => !i.enviado);
    if (activo?.vence) {
      const extra = (nueva.minutos ?? 0) - (previa.minutos ?? 0);
      await conDatos((b) => b.guardarIntento({ ...activo, vence: new Date(new Date(activo.vence!).getTime() + extra * 60_000).toISOString() }));
    }
    setProrroga(null);
  };

  return (
    <>
      <button className="btn ghost sm" onClick={volver}>
        <Icon.arrowLeft className="ico" /> Volver a exámenes
      </button>
      <div className="pf-cab">
        <h2>Moderar · {ex.titulo}</h2>
        <span className="spacer" />
        <button className="btn sm" onClick={() => void calificarCodigoTodos()}>
          Ejecutar pruebas de código
        </button>
      </div>
      {estado && <p className="muted" role="status">{estado}</p>}
      <p className="muted">Las salidas de la página son un dato para revisar, no una prueba de falta: pueden deberse a una notificación o a un cambio de ventana.</p>
      <div className="pf-scroll">
        <table className="pf-tabla">
          <thead>
            <tr>
              <th>Estudiante</th>
              <th>Intentos</th>
              <th>Estado</th>
              <th>Salidas</th>
              <th>Nota</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {paralelo.estudiantes.map((e) => {
              const propios = intentosDe(datos.intentos, ex.id, e.correo);
              const activo = propios.find((i) => !i.enviado);
              const nota = notaExamen(ex, datos.intentos, e.correo);
              const salidas = propios.reduce((a, i) => a + i.eventos.filter((x) => x.tipo === "salio").length, 0);
              const extra = ex.prorrogas[e.correo];
              return (
                <tr key={e.correo}>
                  <td>
                    {e.nombre}
                    {extra && (extra.minutos || extra.intentos) ? <span className="muted"> · prórroga{extra.minutos ? ` +${extra.minutos} min` : ""}{extra.intentos ? ` +${extra.intentos} intento` : ""}</span> : null}
                  </td>
                  <td>{propios.filter((i) => i.enviado).length}</td>
                  <td>{activo ? <span className="pf-estado programada">Rindiendo</span> : nota ? <span className="pf-estado abierta">Entregado</span> : <span className="muted">Sin empezar</span>}</td>
                  <td className={salidas > 0 ? "ex-salidas" : ""}>{salidas}</td>
                  <td>
                    {nota ? `${nota.nota} de ${nota.maximo}` : "—"}
                    {nota && nota.porRevisar > 0 ? " *" : ""}
                  </td>
                  <td className="der">
                    <button className="btn ghost xs" disabled={!propios.some((i) => i.enviado)} onClick={() => calificar(e.correo)}>
                      Calificar
                    </button>
                    <button
                      className="btn ghost xs"
                      onClick={() => {
                        setProrroga(e.correo);
                        setMinutos(String(extra?.minutos ?? ""));
                        setIntentos(String(extra?.intentos ?? ""));
                      }}
                    >
                      Prórroga
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {prorroga && (
        <form
          className="pf-linea ex-prorroga"
          onSubmit={(ev) => {
            ev.preventDefault();
            void guardarProrroga(prorroga);
          }}
        >
          <strong>Prórroga para {paralelo.estudiantes.find((x) => x.correo === prorroga)?.nombre}</strong>
          <label>
            Minutos extra
            <input type="number" min={0} value={minutos} onChange={(e) => setMinutos(e.target.value)} />
          </label>
          <label>
            Intentos extra
            <input type="number" min={0} value={intentos} onChange={(e) => setIntentos(e.target.value)} />
          </label>
          <button className="btn sm primary">Guardar prórroga</button>
          <button type="button" className="btn ghost sm" onClick={() => setProrroga(null)}>
            Cancelar
          </button>
        </form>
      )}
    </>
  );
}

/** Pruebas ocultas: se ejecutan aquí, desde la cuenta del profesor, y nunca llegan al estudiante. */
async function calificarCodigo(ex: Examen, it: Intento): Promise<Intento> {
  const resultado = { ...it.codigo };
  for (const v of it.version) {
    const p = buscarPregunta(ex, v.preguntaId);
    const codigo = it.respuestas[v.preguntaId];
    if (p?.tipo !== "codigo" || !p.codigo || typeof codigo !== "string" || !codigo.trim()) continue;
    let aprobados = 0;
    let avisos: string[] = [];
    let error: string | null = null;
    for (const c of p.codigo.casos) {
      const r = await ejecutarPython({ codigo, llamadas: p.codigo.llamadas, entradas: c.entradas, prohibir: p.codigo.prohibir, sinUsar: p.codigo.sinUsar, exige: p.codigo.exige });
      avisos = avisosDeReglas(r);
      error = r.error ?? error;
      if (!r.error && normalizar(r.salida) === normalizar(c.esperada)) aprobados++;
    }
    // Romper una regla del curso no aprueba aunque la salida coincida.
    if (avisos.length) aprobados = 0;
    resultado[v.preguntaId] = { aprobados, total: p.codigo.casos.length, detalle: [...avisos, error ?? ""].filter(Boolean).join(" ") || undefined };
  }
  return { ...it, codigo: resultado };
}

function Calificar({ datos, paralelo, examen: ex, correo, cambiar, volver }: { datos: Datos; paralelo: Paralelo; examen: Examen; correo: string; cambiar: (c: string) => void; volver: () => void }) {
  const propios = intentosDe(datos.intentos, ex.id, correo).filter((i) => i.enviado);
  const cuenta = notaExamen(ex, datos.intentos, correo);
  const [elegido, setElegido] = useState<string | null>(null);
  const it = propios.find((i) => i.id === elegido) ?? cuenta?.intento;
  const conEntrega = paralelo.estudiantes.filter((e) => intentosDe(datos.intentos, ex.id, e.correo).some((i) => i.enviado));
  const pos = conEntrega.findIndex((e) => e.correo === correo);
  const persona = paralelo.estudiantes.find((e) => e.correo === correo);
  const [estado, setEstado] = useState("");
  if (!it) return null;
  const res = resultadoIntento(ex, it);
  // Cada cambio parte de lo último guardado: varios seguidos no se pisan aunque la red tarde.
  const guardar = (c: Partial<Intento> | ((actual: Intento) => Partial<Intento>)) =>
    conDatos(async (b) => {
      const actual = datosAtom.get().intentos.find((x) => x.id === it.id) ?? it;
      await b.guardarIntento({ ...actual, ...(typeof c === "function" ? c(actual) : c) });
    });
  const salidas = it.eventos.filter((e) => e.tipo === "salio").length;
  return (
    <>
      <button className="btn ghost sm" onClick={volver}>
        <Icon.arrowLeft className="ico" /> Volver a moderar
      </button>
      <div className="pf-cab">
        <h2>{persona?.nombre}</h2>
        <span className="muted">
          {res.nota} de {res.maximo}
          {res.porRevisar ? ` · ${res.porRevisar} por revisar` : ""}
        </span>
        <span className="spacer" />
        {propios.length > 1 && (
          <Selector aria-label="Intento" value={it.id} onChange={(e) => setElegido(e.target.value)}>
            {propios.map((i) => (
              <option key={i.id} value={i.id}>
                Intento {i.numero}
              </option>
            ))}
          </Selector>
        )}
        <button className="btn sm" disabled={pos <= 0} onClick={() => cambiar(conEntrega[pos - 1].correo)}>
          <Icon.arrowLeft className="ico" /> Anterior
        </button>
        <button className="btn sm" disabled={pos < 0 || pos >= conEntrega.length - 1} onClick={() => cambiar(conEntrega[pos + 1].correo)}>
          Siguiente <Icon.arrowRight className="ico" />
        </button>
      </div>
      <p className="muted">
        Enviado {verFecha(it.enviado!)}
        {it.autoenviado ? " · se envió solo al terminar el tiempo" : ""} · salió de la página {salidas} {salidas === 1 ? "vez" : "veces"}
      </p>
      <details className="pr-referencia">
        <summary>Registro del intento ({it.eventos.length} eventos)</summary>
        <ul className="ex-registro">
          {it.eventos.map((e, i) => (
            <li key={i}>
              {new Date(e.t).toLocaleTimeString("es-EC")} · {{ inicio: "Empezó", respuesta: "Respondió", marca: "Marcó", salio: "Dejó de ver la página", volvio: "Volvió a la página", envio: "Envió", autoenvio: "Envío automático" }[e.tipo]}
            </li>
          ))}
        </ul>
      </details>
      <div className="pr-acciones ex-acciones-codigo">
        {it.version.some((v) => buscarPregunta(ex, v.preguntaId)?.tipo === "codigo") && (
          <button
            className="btn sm"
            disabled={!!estado}
            onClick={async () => {
              setEstado("Ejecutando pruebas ocultas…");
              const nuevo = await calificarCodigo(ex, it);
              await conDatos((b) => b.guardarIntento(nuevo));
              setEstado("");
            }}
          >
            Ejecutar pruebas de código
          </button>
        )}
        {estado && <span className="muted py-estado">{estado}</span>}
      </div>
      {it.version.map((v, i) => {
        const p = buscarPregunta(ex, v.preguntaId);
        if (!p || p.tipo === "texto") return null;
        const r = puntajePregunta(ex, it, v);
        const manual = it.manual[v.preguntaId] ?? {};
        return (
          <section key={`${it.id}-${v.preguntaId}`} className="pf-revision">
            <div className="pf-cab">
              <h3>
                Pregunta {i + 1} · {NOMBRE_TIPO[p.tipo]}
              </h3>
              <span className="spacer" />
              <span className={`pf-estado ${r.puntos === null ? "programada" : r.puntos >= r.maximo ? "abierta" : "cerrada"}`}>{r.puntos === null ? "Por revisar" : `${redondear(r.puntos)} de ${r.maximo}`}</span>
            </div>
            <p>
              <EnLinea texto={p.enunciado} />
            </p>
            {p.codigoDado && <pre className="pr-codigo">{p.codigoDado}</pre>}
            <span className="ex-rotulo">Respuesta</span>
            <pre className="pr-codigo">{textoDe(p, it.respuestas[v.preguntaId])}</pre>
            <RespuestaEsperada pregunta={p} />
            {it.codigo[v.preguntaId] && (
              <p className="muted">
                Pruebas ocultas: {it.codigo[v.preguntaId].aprobados} de {it.codigo[v.preguntaId].total}
                {it.codigo[v.preguntaId].detalle ? ` · ${it.codigo[v.preguntaId].detalle}` : ""}
              </p>
            )}
            <div className="pf-linea pf-nota">
              <label>
                Puntos (máx. {r.maximo})
                <input
                  type="number"
                  min={0}
                  max={r.maximo}
                  step="any"
                  aria-label={`Puntos de la pregunta ${i + 1}`}
                  defaultValue={manual.puntos ?? ""}
                  placeholder={r.puntos === null ? "Pendiente" : String(redondear(r.puntos))}
                  onBlur={(e) => {
                    const valor = e.target.value === "" ? undefined : Math.min(r.maximo, Math.max(0, Number(e.target.value)));
                    e.target.value = valor == null ? "" : String(valor);
                    void guardar((a) => ({ manual: { ...a.manual, [v.preguntaId]: { ...a.manual?.[v.preguntaId], puntos: valor } } }));
                  }}
                />
              </label>
              <label className="crece">
                Comentario
                <input defaultValue={manual.comentario ?? ""} aria-label={`Comentario de la pregunta ${i + 1}`} onBlur={(e) => { const comentario = e.target.value; void guardar((a) => ({ manual: { ...a.manual, [v.preguntaId]: { ...a.manual?.[v.preguntaId], comentario } } })); }} />
              </label>
            </div>
          </section>
        );
      })}
      <section className="pf-revision">
        <div className="pf-linea pf-nota">
          <label>
            Ajuste de puntos (+ o -)
            <input type="number" step="any" aria-label="Ajuste de puntos" defaultValue={it.ajuste || ""} onBlur={(e) => void guardar({ ajuste: Number(e.target.value) || 0 })} />
          </label>
          <label className="crece">
            Comentario general
            <input aria-label="Comentario general" defaultValue={it.comentario ?? ""} onBlur={(e) => void guardar({ comentario: e.target.value })} />
          </label>
        </div>
      </section>
    </>
  );
}

function textoDe(p: Pregunta, r: unknown): string {
  if (r == null || r === "") return "Sin responder";
  const nombre = (id: unknown) => p.opciones?.find((o) => o.id === id)?.texto ?? String(id);
  if (Array.isArray(r)) return r.length ? r.map(nombre).join(", ") : "Sin responder";
  if (typeof r === "object") return Object.entries(r as Record<string, string>).map(([a, b]) => `${a} → ${b}`).join("\n");
  return p.opciones ? nombre(r) : String(r);
}

function RespuestaEsperada({ pregunta: p }: { pregunta: Pregunta }) {
  let texto: string | undefined;
  if (p.opciones) texto = p.opciones.filter((o) => o.correcta).map((o) => o.texto).join(", ");
  else if (p.aceptadas) texto = p.aceptadas.join(" · ");
  else if (p.numerica) texto = p.numerica.modo === "exacta" ? `${p.numerica.valor} ± ${p.numerica.margen}` : `${p.numerica.desde} a ${p.numerica.hasta}`;
  else if (p.pares) texto = p.pares.map((x) => `${x.izq} → ${x.der}`).join("\n");
  else if (p.codigo?.solucion) texto = p.codigo.solucion;
  if (!texto) return null;
  return (
    <details className="pr-referencia">
      <summary>Respuesta esperada</summary>
      <pre className="pr-codigo">{texto}</pre>
    </details>
  );
}

function Estadisticas({ datos, examen: ex, volver }: { datos: Datos; examen: Examen; volver: () => void }) {
  const e = estadisticas(ex, datos.intentos);
  return (
    <>
      <button className="btn ghost sm" onClick={volver}>
        <Icon.arrowLeft className="ico" /> Volver a exámenes
      </button>
      <h2>Estadísticas · {ex.titulo}</h2>
      {e.personas === 0 ? (
        <p className="muted">Todavía no hay entregas.</p>
      ) : (
        <>
          <div className="pf-datos">
            <div>
              <strong>{e.personas}</strong> entregas
            </div>
            <div>
              <strong>{e.promedio}</strong> promedio
            </div>
            <div>
              <strong>{e.mediana}</strong> mediana
            </div>
            <div>
              <strong>{e.alta}</strong> más alta
            </div>
            <div>
              <strong>{e.baja}</strong> más baja
            </div>
          </div>
          {e.preguntas
            .filter((p) => p.respuestas > 0)
            .map((p) => (
              <section key={p.pregunta.id} className="pf-revision">
                <div className="pf-cab">
                  <h3>
                    <EnLinea texto={p.pregunta.enunciado} />
                  </h3>
                  <span className="spacer" />
                  <span className="muted">
                    Promedio {p.promedio} de {p.maximo} · {p.respuestas} {p.respuestas === 1 ? "respuesta" : "respuestas"}
                  </span>
                </div>
                {p.pregunta.codigoDado && <pre className="pr-codigo">{p.pregunta.codigoDado}</pre>}
                {p.distribucion?.map((d) => (
                  <div key={d.texto} className={`ex-barra${d.correcta ? " correcta" : ""}`}>
                    <span className="ex-barra-texto">
                      {d.texto}
                      {d.correcta ? " (correcta)" : ""}
                    </span>
                    <span className="ex-barra-pista">
                      <span style={{ width: `${(d.veces / p.respuestas) * 100}%` }} />
                    </span>
                    <span className="muted">{d.veces}</span>
                  </div>
                ))}
              </section>
            ))}
        </>
      )}
    </>
  );
}
