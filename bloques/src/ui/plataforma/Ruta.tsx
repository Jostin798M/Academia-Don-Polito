// Ruta del curso: los 16 temas en orden de clase. Un apartado se completa cuando se hace todo lo que pide: leer, abrir y resolver.
import { useState } from "react";
import { Icon } from "../icons";
import { claveApunte, clavePdf, materiaAtom, progresoAtom, type ApartadoRuta } from "../practica/modelo";
import { apartadoDestinoAtom, navegarCurso, navegarPractica, useAtom } from "../state";
import { datosAtom, sesionAtom } from "./almacen";
import { Hoja } from "./Hoja";
import { estadoTarea, nombreParcial, notaTarea, parcialDeUnidad, unidadVisible, type Paralelo } from "./modelo";

const Candado = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
  </svg>
);

type Estado = "hecho" | "siguiente" | "pendiente" | "bloqueado" | "oculto";

export function Ruta({ curso, profesor }: { curso: Paralelo; profesor: boolean }) {
  const materia = useAtom(materiaAtom);
  const progreso = useAtom(progresoAtom);
  const datos = useAtom(datosAtom);
  const [abierto, setAbierto] = useState<{ id: string; unidad: number; tema: number } | null>(null);
  const [repaso, setRepaso] = useState<{ tema: number; unidad: number } | null>(null);
  if (!materia?.ruta) return null;
  const titulos = new Map(materia.unidades.flatMap((u) => u.ejercicios).map((e) => [e.id, e.titulo]));
  const hecho = (id: string) => progreso[id]?.estado === "resuelto";
  const bloqueadas = new Set((materia.bloqueadas ?? []).map((b) => b.unidad));
  const accesible = (unidad: number) => profesor || (!bloqueadas.has(unidad) && unidadVisible(curso, unidad));

  const ocultaSeccion = (x: string) => !profesor && !!curso.seccionesOcultas?.includes(x);
  const dos = (n: number) => String(n).padStart(2, "0");
  const pdfDe = (grupo: string, tema: number) => materia.pdfs.find((p) => p.grupo === grupo && p.titulo.startsWith(`Tema ${dos(tema)} `) && (profesor || !curso.pdfsOcultos?.includes(p.archivo)));
  // El apunte del tema en sus módulos: el estudiante solo recibe los módulos que puede abrir.
  const apunteDe = (tema: number) => {
    const patron = new RegExp(`Tema ${tema}\\b`);
    return (curso.modulos ?? []).filter((m) => profesor || m.publicado).flatMap((m) => m.items).find((i) => i.tipo === "apunte" && patron.test(i.paginaTitulo ?? i.titulo));
  };
  const diapositivasDe = (tema: number) => pdfDe("Diapositivas", tema);
  const visto = (clave: string) => progreso[clave]?.estado === "resuelto";

  // Pasos de un apartado: solo cuenta lo que este estudiante puede abrir.
  const pasosDe = (tema: number, a: ApartadoRuta) => {
    const pasos: { clave: string; hecho: boolean }[] = [];
    if (apunteDe(tema)) pasos.push({ clave: claveApunte(a.id), hecho: visto(claveApunte(a.id)) });
    const diapositivas = diapositivasDe(tema);
    if (diapositivas) pasos.push({ clave: clavePdf(diapositivas.archivo), hecho: visto(clavePdf(diapositivas.archivo)) });
    for (const e of a.ejercicios) pasos.push({ clave: e, hecho: hecho(e) });
    return pasos;
  };

  // Lo que refuerza cada tema además de sus ejercicios: solo lo que este curso tiene publicado.
  const refuerzoDe = (tema: number, unidad: number) => {
    const parcial = parcialDeUnidad(curso, unidad);
    // Los simulacros van al final del último tema de cada parcial.
    const ultimoDelParcial = Math.max(...materia.ruta!.unidades.filter((t) => parcialDeUnidad(curso, t.unidad) === parcial).map((t) => t.tema)) === tema;
    const delTema = new RegExp(`Tema ${tema}\\b`);
    return {
      pdfs: ocultaSeccion("recursos") ? [] : [pdfDe("Guías", tema), pdfDe("Hojas de ejercicios", tema)].filter((p) => !!p),
      tareas: ocultaSeccion("tareas") ? [] : datos.tareas.filter((t) => t.paraleloId === curso.id && t.publicada && !t.oculta && delTema.test(t.titulo)),
      simulacros: ocultaSeccion("examenes") || !ultimoDelParcial ? [] : datos.examenes.filter((x) => x.paraleloId === curso.id && x.tipo === "practica" && x.publicado && !x.oculto && x.parcial === parcial),
    };
  };
  const correo = sesionAtom.get().correo ?? "";
  const tareaHecha = (t: (typeof datos.tareas)[number]) => notaTarea(datos, t, correo).entregados === t.ejercicios.length;
  const simulacroHecho = (id: string) => datos.intentos.some((i) => i.examenId === id && i.correo === correo && !!i.enviado);
  // Una tarea o un simulacro que ya no se puede hacer no impide completar el repaso.
  const pasosRepaso = (tema: number, unidad: number) => {
    const r = refuerzoDe(tema, unidad);
    const ahora = new Date();
    return [
      ...r.pdfs.map((p) => ({ clave: clavePdf(p.archivo), hecho: visto(clavePdf(p.archivo)) })),
      ...r.tareas.filter((t) => tareaHecha(t) || estadoTarea(t) === "abierta").map((t) => ({ clave: `tarea:${t.id}`, hecho: tareaHecha(t) })),
      ...r.simulacros.filter((x) => simulacroHecho(x.id) || ((!x.abre || new Date(x.abre) <= ahora) && (!x.cierra || ahora <= new Date(x.cierra)))).map((x) => ({ clave: `simulacro:${x.id}`, hecho: simulacroHecho(x.id) })),
    ];
  };
  const claveRepaso = (tema: number) => `repaso:${tema}`;

  // Lo siguiente es el primer paso sin completar, en orden de clase. Lo que aún no tiene pasos no detiene el camino.
  let siguiente: string | null = null;
  const unicos = new Map<string, boolean>();
  for (const u of materia.ruta.unidades) {
    if (!accesible(u.unidad)) continue;
    for (const a of u.apartados) {
      const pasos = pasosDe(u.tema, a);
      for (const p of pasos) unicos.set(p.clave, p.hecho);
      if (!siguiente && pasos.some((p) => !p.hecho)) siguiente = a.id;
    }
    const repasoTema = pasosRepaso(u.tema, u.unidad);
    for (const p of repasoTema) unicos.set(p.clave, p.hecho);
    if (!siguiente && repasoTema.some((p) => !p.hecho)) siguiente = claveRepaso(u.tema);
  }
  const estadoDe = (unidad: number, id: string, pasos: { hecho: boolean }[]): Estado => {
    if (!profesor && bloqueadas.has(unidad)) return "bloqueado";
    if (!accesible(unidad)) return "oculto";
    if (id === siguiente) return "siguiente";
    return pasos.length > 0 && pasos.every((p) => p.hecho) ? "hecho" : "pendiente";
  };
  const totalPasos = unicos.size;
  const pasosHechos = [...unicos.values()].filter(Boolean).length;
  const refuerzo = repaso === null ? null : refuerzoDe(repaso.tema, repaso.unidad);
  const abiertoApartado = abierto ? materia.ruta.unidades.find((u) => u.tema === abierto.tema)?.apartados.find((a) => a.id === abierto.id) : undefined;
  const abiertoPasos = abierto && abiertoApartado ? pasosDe(abierto.tema, abiertoApartado) : [];
  const abiertoEstado: Estado = abierto ? estadoDe(abierto.unidad, abierto.id, abiertoPasos) : "pendiente";
  const Marca = ({ si }: { si: boolean }) => (
    <span className={`rt-marca${si ? " hecho" : ""}`} aria-label={si ? "Hecho" : "Pendiente"}>
      {si ? <Icon.check size={12} /> : null}
    </span>
  );

  return (
    <div className="rt">
      <section className="rt-resumen">
        <div>
          <strong>
            {pasosHechos} de {totalPasos}
          </strong>
          <span className="muted"> pasos completados</span>
        </div>
        <span className="rt-barra" role="progressbar" aria-valuemin={0} aria-valuemax={totalPasos} aria-valuenow={pasosHechos} aria-label="Avance del curso">
          <span style={{ transform: `scaleX(${totalPasos ? pasosHechos / totalPasos : 0})` }} />
        </span>
        <p className="muted">Un apartado se completa al hacer todo lo que pide: leer el apunte, abrir las diapositivas y resolver sus ejercicios.</p>
      </section>

      {materia.ruta.unidades.map((u) => {
        const parcial = nombreParcial(parcialDeUnidad(curso, u.unidad));
        const candado = !profesor && bloqueadas.has(u.unidad);
        return (
          <section key={u.tema} className={`rt-unidad${candado ? " bloqueada" : ""}`}>
            <h2>
              <small>
                Tema {u.tema} · Unidad {u.unidad} · {parcial}
              </small>
              {u.titulo}
            </h2>
            <ol className="rt-camino">
              {u.apartados.map((a, i) => {
                const pasos = pasosDe(u.tema, a);
                const estado = estadoDe(u.unidad, a.id, pasos);
                const hechos = pasos.filter((p) => p.hecho).length;
                return (
                  <li key={a.id} className={`rt-fila ${i % 2 ? "der" : "izq"}`}>
                    <span className={`rt-punto ${estado}`} aria-hidden="true">
                      {estado === "hecho" ? <Icon.check size={13} /> : estado === "bloqueado" || estado === "oculto" ? <Candado /> : null}
                    </span>
                    <button className={`rt-nodo ${estado}`} aria-haspopup="dialog" onClick={() => setAbierto({ id: a.id, unidad: u.unidad, tema: u.tema })}>
                      <span className="rt-num">{a.id}</span>
                      <strong>{a.titulo}</strong>
                      {estado === "siguiente" && <span className="rt-sigue">Sigue aquí</span>}
                      {a.aprendes.length > 0 && <small className="rt-temas">{a.aprendes.slice(0, 4).join(" · ")}</small>}
                      {pasos.length > 0 && estado !== "bloqueado" && estado !== "oculto" && (
                        <small className="rt-cuenta">
                          {hechos} de {pasos.length} pasos
                        </small>
                      )}
                    </button>
                  </li>
                );
              })}
              {accesible(u.unidad) &&
                (() => {
                  const r = refuerzoDe(u.tema, u.unidad);
                  const partes = [r.pdfs.length && (r.pdfs.length > 1 ? "Guía y hoja en PDF" : "Material en PDF"), r.tareas.length && (r.tareas.length === 1 ? "1 tarea" : `${r.tareas.length} tareas`), r.simulacros.length && (r.simulacros.length === 1 ? "1 simulacro" : `${r.simulacros.length} simulacros`)].filter(Boolean);
                  if (!partes.length) return null;
                  const pasos = pasosRepaso(u.tema, u.unidad);
                  const estado = estadoDe(u.unidad, claveRepaso(u.tema), pasos);
                  return (
                    <li className={`rt-fila ${u.apartados.length % 2 ? "der" : "izq"}`}>
                      <span className={`rt-punto ${estado}`} aria-hidden="true">
                        {estado === "hecho" ? <Icon.check size={13} /> : null}
                      </span>
                      <button className={`rt-nodo rt-repaso ${estado}`} aria-haspopup="dialog" onClick={() => setRepaso({ tema: u.tema, unidad: u.unidad })}>
                        <span className="rt-num">Repaso</span>
                        <strong>Refuerza el Tema {u.tema}</strong>
                        {estado === "siguiente" && <span className="rt-sigue">Sigue aquí</span>}
                        <small className="rt-temas">{partes.join(" · ")}</small>
                        {pasos.length > 0 && (
                          <small className="rt-cuenta">
                            {pasos.filter((p) => p.hecho).length} de {pasos.length} pasos
                          </small>
                        )}
                      </button>
                    </li>
                  );
                })()}
            </ol>
          </section>
        );
      })}

      {refuerzo && (
        <Hoja
          titulo={`Refuerza el Tema ${repaso!.tema}`}
          subtitulo="Para completarlo: abre el material, entrega la tarea y, si aparece, haz el simulacro"
          cerrar={() => setRepaso(null)}
          pie={(salir) => (
            <button type="button" className="btn ghost" onClick={salir}>
              Cerrar
            </button>
          )}
        >
          {refuerzo.pdfs.length > 0 && (
            <div>
              <h3 className="hoja-seccion">Para estudiar</h3>
              <ul className="rt-ejercicios">
                {refuerzo.pdfs.map((p) => (
                  <li key={p.archivo}>
                    <a href={`/materia/pdfs/${encodeURIComponent(p.archivo)}`} target="_blank" rel="noreferrer">
                      <Marca si={visto(clavePdf(p.archivo))} />
                      <span>{p.grupo === "Guías" ? "Guía del tema" : "Hoja de ejercicios"}</span>
                      <small className="muted">PDF</small>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {refuerzo.tareas.length > 0 && (
            <div>
              <h3 className="hoja-seccion">Tareas</h3>
              <ul className="rt-ejercicios">
                {refuerzo.tareas.map((t) => (
                  <li key={t.id}>
                    <button onClick={() => navegarCurso(curso.id, "tareas")}>
                      <Marca si={tareaHecha(t)} />
                      <span>{t.titulo}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {refuerzo.simulacros.length > 0 && (
            <div>
              <h3 className="hoja-seccion">Simulacros del {nombreParcial(parcialDeUnidad(curso, repaso!.unidad)).toLowerCase()}</h3>
              <ul className="rt-ejercicios">
                {refuerzo.simulacros.map((x) => (
                  <li key={x.id}>
                    <button onClick={() => navegarCurso(curso.id, "examenes")}>
                      <Marca si={simulacroHecho(x.id)} />
                      <span>{x.titulo}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Hoja>
      )}

      {abierto && abiertoApartado && (
        <Hoja
          titulo={abiertoApartado.titulo}
          subtitulo={`Tema ${abierto.tema} · apartado ${abierto.id}${abiertoPasos.length ? ` · ${abiertoPasos.filter((p) => p.hecho).length} de ${abiertoPasos.length} pasos` : ""}`}
          cerrar={() => setAbierto(null)}
          pie={(salir) => (
            <button type="button" className="btn ghost" onClick={salir}>
              Cerrar
            </button>
          )}
        >
          {abiertoEstado === "bloqueado" && (
            <p className="pa-bloqueado">
              <Candado />
              Incluido en el {nombreParcial(parcialDeUnidad(curso, abierto.unidad)).toLowerCase()}. Escríbele a tu profesor para adquirirlo.
            </p>
          )}
          {abiertoEstado === "oculto" && <p className="pa-bloqueado">Esta unidad aún no está publicada.</p>}
          {abiertoApartado.aprendes.length > 0 && (
            <div>
              <h3 className="hoja-seccion">Aprendes</h3>
              <p className="rt-chips">
                {abiertoApartado.aprendes.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </p>
            </div>
          )}
          {abiertoEstado !== "bloqueado" && (apunteDe(abierto.tema) || (abiertoEstado !== "oculto" && diapositivasDe(abierto.tema))) && (
            <div>
              <h3 className="hoja-seccion">Estudia este apartado</h3>
              <ul className="rt-ejercicios">
                {apunteDe(abierto.tema) && (
                  <li>
                    <button
                      onClick={() => {
                        const item = apunteDe(abierto.tema)!;
                        apartadoDestinoAtom.set(abierto.id);
                        setAbierto(null);
                        navegarCurso(curso.id, "modulos", item.id);
                      }}
                    >
                      <Marca si={visto(claveApunte(abierto.id))} />
                      <span>Leer el apartado {abierto.id} en el apunte</span>
                    </button>
                  </li>
                )}
                {abiertoEstado !== "oculto" && diapositivasDe(abierto.tema) && (
                  <li>
                    <a href={`/materia/pdfs/${encodeURIComponent(diapositivasDe(abierto.tema)!.archivo)}`} target="_blank" rel="noreferrer">
                      <Marca si={visto(clavePdf(diapositivasDe(abierto.tema)!.archivo))} />
                      <span>Abrir las diapositivas del tema</span>
                      <small className="muted">PDF</small>
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
          {abiertoEstado !== "bloqueado" && abiertoEstado !== "oculto" && (
            <div>
              <h3 className="hoja-seccion">Practica</h3>
              {abiertoApartado.ejercicios.length === 0 && <p className="muted">Este apartado no tiene ejercicios propios.</p>}
              <ul className="rt-ejercicios">
                {abiertoApartado.ejercicios.map((id) => (
                  <li key={id}>
                    <button
                      onClick={() => {
                        setAbierto(null);
                        navegarPractica(id);
                      }}
                    >
                      <Marca si={hecho(id)} />
                      <span>{titulos.get(id) ?? id}</span>
                      {hecho(id) && <small className="muted">Resuelto</small>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Hoja>
      )}
    </div>
  );
}
