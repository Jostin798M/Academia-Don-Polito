// Ruta del curso: los 16 temas en orden de clase. Cada apartado se abre para ver qué aprende y sus ejercicios.
import { useState } from "react";
import { Icon } from "../icons";
import { actualizarProgreso, materiaAtom, progresoAtom, type ApartadoRuta } from "../practica/modelo";
import { apartadoDestinoAtom, navegarCurso, navegarPractica, useAtom } from "../state";
import { datosAtom } from "./almacen";
import { Hoja } from "./Hoja";
import { nombreParcial, parcialDeUnidad, unidadVisible, type Paralelo } from "./modelo";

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
  const [abierto, setAbierto] = useState<{ a: ApartadoRuta; unidad: number; tema: number; estado: Estado } | null>(null);
  const [repaso, setRepaso] = useState<{ tema: number; unidad: number } | null>(null);
  if (!materia?.ruta) return null;
  const titulos = new Map(materia.unidades.flatMap((u) => u.ejercicios).map((e) => [e.id, e.titulo]));
  const hecho = (id: string) => progreso[id]?.estado === "resuelto";
  const bloqueadas = new Set((materia.bloqueadas ?? []).map((b) => b.unidad));
  const accesible = (unidad: number) => profesor || (!bloqueadas.has(unidad) && unidadVisible(curso, unidad));

  // Un apartado sin ejercicios se completa al estudiarlo; con ejercicios, al resolverlos todos.
  const claveEstudiado = (a: ApartadoRuta) => `apartado:${a.id}`;
  const estudiado = (a: ApartadoRuta) => progreso[claveEstudiado(a)]?.estado === "resuelto";
  const completo = (a: ApartadoRuta) => (a.ejercicios.length > 0 ? a.ejercicios.every(hecho) : estudiado(a));
  const marcarEstudiado = (a: ApartadoRuta, si: boolean) => {
    if (si) return actualizarProgreso(claveEstudiado(a), { estado: "resuelto" });
    // actualizarProgreso nunca revierte un «resuelto»: quitar la marca es borrar la entrada.
    progresoAtom.set(({ [claveEstudiado(a)]: _quitado, ...resto }) => resto);
  };

  // Lo siguiente es el primer apartado disponible sin completar, tenga o no ejercicios.
  let siguiente: string | null = null;
  for (const u of materia.ruta.unidades) {
    if (!accesible(u.unidad)) continue;
    for (const a of u.apartados) {
      if (!siguiente && !completo(a)) siguiente = a.id;
    }
  }
  const estadoDe = (unidad: number, a: ApartadoRuta): Estado => {
    if (!profesor && bloqueadas.has(unidad)) return "bloqueado";
    if (!accesible(unidad)) return "oculto";
    if (a.id === siguiente) return "siguiente";
    return completo(a) ? "hecho" : "pendiente";
  };
  const disponibles = materia.ruta.unidades.filter((u) => accesible(u.unidad)).flatMap((u) => u.apartados.flatMap((a) => a.ejercicios));
  const resueltos = disponibles.filter(hecho).length;

  // Lo que refuerza cada tema además de sus ejercicios: solo lo que este curso tiene publicado.
  const ocultaSeccion = (x: string) => !profesor && !!curso.seccionesOcultas?.includes(x);
  const dos = (n: number) => String(n).padStart(2, "0");
  const pdfDe = (grupo: string, tema: number) => materia.pdfs.find((p) => p.grupo === grupo && p.titulo.startsWith(`Tema ${dos(tema)} `) && (profesor || !curso.pdfsOcultos?.includes(p.archivo)));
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
  const refuerzo = repaso === null ? null : refuerzoDe(repaso.tema, repaso.unidad);
  // El apunte del tema en sus módulos: el estudiante solo recibe los módulos que puede abrir.
  const apunteDe = (tema: number) => {
    const patron = new RegExp(`Tema ${tema}\\b`);
    return (curso.modulos ?? []).filter((m) => profesor || m.publicado).flatMap((m) => m.items).find((i) => i.tipo === "apunte" && patron.test(i.paginaTitulo ?? i.titulo));
  };
  const diapositivasDe = (tema: number) => pdfDe("Diapositivas", tema);
  const guiaDe = (tema: number) => pdfDe("Guías", tema);

  return (
    <div className="rt">
      <section className="rt-resumen">
        <div>
          <strong>
            {resueltos} de {disponibles.length}
          </strong>
          <span className="muted"> ejercicios resueltos</span>
        </div>
        <span className="rt-barra" role="progressbar" aria-valuemin={0} aria-valuemax={disponibles.length} aria-valuenow={resueltos} aria-label="Avance del curso">
          <span style={{ transform: `scaleX(${disponibles.length ? resueltos / disponibles.length : 0})` }} />
        </span>
        <p className="muted">Cada apartado solo usa lo que ya se explicó antes. Toca uno para ver qué aprendes y practicarlo.</p>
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
                const estado = estadoDe(u.unidad, a);
                const hechos = a.ejercicios.filter(hecho).length;
                return (
                  <li key={a.id} className={`rt-fila ${i % 2 ? "der" : "izq"}`}>
                    <span className={`rt-punto ${estado}`} aria-hidden="true">
                      {estado === "hecho" ? <Icon.check size={13} /> : estado === "bloqueado" || estado === "oculto" ? <Candado /> : null}
                    </span>
                    <button className={`rt-nodo ${estado}`} aria-haspopup="dialog" onClick={() => setAbierto({ a, unidad: u.unidad, tema: u.tema, estado })}>
                      <span className="rt-num">{a.id}</span>
                      <strong>{a.titulo}</strong>
                      {estado === "siguiente" && <span className="rt-sigue">Sigue aquí</span>}
                      {a.aprendes.length > 0 && <small className="rt-temas">{a.aprendes.slice(0, 4).join(" · ")}</small>}
                      {a.ejercicios.length > 0 && estado !== "bloqueado" && estado !== "oculto" && (
                        <small className="rt-cuenta">
                          {hechos} de {a.ejercicios.length} ejercicios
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
                  return (
                    <li className={`rt-fila ${u.apartados.length % 2 ? "der" : "izq"}`}>
                      <span className="rt-punto pendiente" aria-hidden="true" />
                      <button className="rt-nodo rt-repaso" aria-haspopup="dialog" onClick={() => setRepaso({ tema: u.tema, unidad: u.unidad })}>
                        <span className="rt-num">Repaso</span>
                        <strong>Refuerza el Tema {u.tema}</strong>
                        <small className="rt-temas">{partes.join(" · ")}</small>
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
          subtitulo="Material y evaluaciones de práctica de este tema"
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
                      <span>{x.titulo}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Hoja>
      )}

      {abierto && (
        <Hoja
          titulo={abierto.a.titulo}
          subtitulo={`Tema ${abierto.tema} · apartado ${abierto.a.id}`}
          cerrar={() => setAbierto(null)}
          pie={(salir) => (
            <button type="button" className="btn ghost" onClick={salir}>
              Cerrar
            </button>
          )}
        >
          {abierto.estado === "bloqueado" && (
            <p className="pa-bloqueado">
              <Candado />
              Incluido en el {nombreParcial(parcialDeUnidad(curso, abierto.unidad)).toLowerCase()}. Escríbele a tu profesor para adquirirlo.
            </p>
          )}
          {abierto.estado === "oculto" && <p className="pa-bloqueado">Esta unidad aún no está publicada.</p>}
          {abierto.a.aprendes.length > 0 && (
            <div>
              <h3 className="hoja-seccion">Aprendes</h3>
              <p className="rt-chips">
                {abierto.a.aprendes.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </p>
            </div>
          )}
          {abierto.estado !== "bloqueado" && (apunteDe(abierto.tema) || (abierto.estado !== "oculto" && (diapositivasDe(abierto.tema) || guiaDe(abierto.tema)))) && (
            <div>
              <h3 className="hoja-seccion">Estudia este apartado</h3>
              <ul className="rt-ejercicios">
                {apunteDe(abierto.tema) && (
                  <li>
                    <button
                      onClick={() => {
                        const item = apunteDe(abierto.tema)!;
                        if (!abierto.a.ejercicios.length) marcarEstudiado(abierto.a, true);
                        apartadoDestinoAtom.set(abierto.a.id);
                        setAbierto(null);
                        navegarCurso(curso.id, "modulos", item.id);
                      }}
                    >
                      <span>Leer el apartado {abierto.a.id} en el apunte</span>
                    </button>
                  </li>
                )}
                {abierto.estado !== "oculto" && diapositivasDe(abierto.tema) && (
                  <li>
                    <a href={`/materia/pdfs/${encodeURIComponent(diapositivasDe(abierto.tema)!.archivo)}`} target="_blank" rel="noreferrer">
                      <span>Diapositivas del tema</span>
                      <small className="muted">PDF</small>
                    </a>
                  </li>
                )}
                {abierto.estado !== "oculto" && guiaDe(abierto.tema) && (
                  <li>
                    <a href={`/materia/pdfs/${encodeURIComponent(guiaDe(abierto.tema)!.archivo)}`} target="_blank" rel="noreferrer">
                      <span>Guía del tema</span>
                      <small className="muted">PDF</small>
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
          {abierto.estado !== "bloqueado" && abierto.estado !== "oculto" && (
            <div>
              <h3 className="hoja-seccion">Practica</h3>
              {abierto.a.ejercicios.length === 0 && (
                <>
                  <p className="muted">Este apartado no tiene ejercicios propios: se completa al estudiarlo.</p>
                  <button type="button" className="btn ghost rt-estudiado" onClick={() => marcarEstudiado(abierto.a, !estudiado(abierto.a))}>
                    {estudiado(abierto.a) ? "Quitar la marca de estudiado" : "Marcar como estudiado"}
                  </button>
                </>
              )}
              <ul className="rt-ejercicios">
                {abierto.a.ejercicios.map((id) => (
                  <li key={id}>
                    <button
                      onClick={() => {
                        setAbierto(null);
                        navegarPractica(id);
                      }}
                    >
                      <span className={`rt-marca${hecho(id) ? " hecho" : ""}`} aria-hidden="true">
                        {hecho(id) ? <Icon.check size={12} /> : null}
                      </span>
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
