// Tablero de cursos en tarjetas y las secciones de cada curso.
import type { ErrorApi } from "./api";
import { Hoja } from "./Hoja";
import { Ruta } from "./Ruta";
import { SelectorColor } from "./SelectorColor";
import { EsqueletoApunte, EsqueletoCurso, NoEncontrada } from "./Paginas";
import { Selector } from "../Selector";
import { store } from "../../core/store";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ListaTemas } from "../practica/Practica";
import { RecursosPorTema } from "../practica/RecursosTema";
import { claveApunte, marcarVisto, temaDeEjercicio } from "../practica/modelo";
import { materiaAtom, materiaLista, urlPdf, usarMateria } from "../practica/modelo";
import { apartadoDestinoAtom, isNarrow, navegarBuzon, navegacionProtegida, navegarCurso, navegarExamen, navegarPractica, navegarUsuarios, routeAtom, soloLecturaAtom, toast, useAtom } from "../state";
import { conDatos, datosAtom, nuevoId, recargarDatos, sesionAtom } from "./almacen";
import { COLORES_CURSO, copiarCurso, esColorPropio, luminancia, moduloVisible, nombreCurso, proximasFechas, subtituloCurso, urlSegura, type Anuncio, type ClaseVirtual, type ItemModulo, type Modulo, type Recurso, type TipoItem } from "./cursos";
import { apuntesDelProfesor, esPizarra } from "./duenos";
import { ListaPizarras } from "../pizarra/ListaPizarras";
import { MisExamenes } from "./ExamenEstudiante";
import { ExamenesProfesor } from "./ExamenesProfesor";
import { notaExamen, puntosExamen } from "./examenes";
import { MisTareas } from "./MisTareas";
import { estadoTarea, MATERIAS, materiaDe, nombreParcial, notaTarea, parcialDeTema, PARCIALES, temaVisible, type Datos, type IdParcial, type Paralelo } from "./modelo";
import { abrirApunte, abrirPizarra, apunteLocalVigente, prepararApuntesDeCursos, traerPizarra } from "./material";
import { ControlSeccion, SelectorParcial } from "./Parciales";
import { Icon } from "../icons";
import { Calificaciones, Estudiantes, Publicacion, Resumen, Revisar, Tareas } from "./Profesor";

const PageView = lazy(() => import("../PageView").then((m) => ({ default: m.PageView })));

export const SECCIONES = [
  { id: "inicio", nombre: "Inicio" },
  { id: "anuncios", nombre: "Anuncios" },
  { id: "modulos", nombre: "Módulos" },
  { id: "pizarras", nombre: "Pizarras" },
  { id: "tareas", nombre: "Tareas" },
  { id: "examenes", nombre: "Exámenes" },
  { id: "ejercicios", nombre: "Ejercicios" },
  { id: "recursos", nombre: "Recursos" },
  { id: "clases", nombre: "Clases virtuales" },
  { id: "calificaciones", nombre: "Calificaciones" },
] as const;

export const seccionesDe = (profesor: boolean, curso?: Paralelo): readonly { id: string; nombre: string }[] => [
  SECCIONES[0],
  // Solo si el curso publicó su ruta.
  ...(materiaAtom.get()?.ruta ? [{ id: "ruta", nombre: "Ruta" }] : []),
  ...SECCIONES.slice(1).filter((x) => profesor || !curso?.seccionesOcultas?.includes(x.id)),
  ...(profesor ? [{ id: "estudiantes", nombre: "Estudiantes" }] : []),
];

const verFecha = (iso: string) => new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });

export function cursosDe(d: Datos, sesion: { rol: string; correo?: string }): Paralelo[] {
  return sesion.rol === "profesor" ? d.paralelos : d.paralelos.filter((p) => p.estudiantes.some((e) => e.correo === sesion.correo));
}

// ---- Tablero ----

export function Tablero() {
  const datos = useAtom(datosAtom);
  const sesion = useAtom(sesionAtom);
  const [creando, setCreando] = useState(false);
  useEffect(() => void recargarDatos(), []);
  const cursos = cursosDe(datos, sesion);
  const activos = cursos.filter((p) => !p.archivado);
  const cerrados = cursos.filter((p) => p.archivado);
  const profesor = sesion.rol === "profesor";
  const primerNombre = sesion.nombre?.split(/\s+/)[0];
  return (
    <div className="pr-pagina tb">
      <div className="pf-cab tb-hero">
        <div>
          {primerNombre && <p className="muted tb-saludo">Hola, {primerNombre}</p>}
          <h1>Mis cursos</h1>
        </div>
        <span className="spacer" />
        {profesor && (
          <>
            <button className="btn sm" onClick={() => navegarPractica()}>
              Todos los ejercicios
            </button>
            <button className="btn sm" onClick={() => navegarUsuarios()}>
              Usuarios
            </button>
            <button className="btn sm" onClick={() => navegarBuzon()}>
              Comentarios
            </button>
            <button className="btn sm primary" onClick={() => setCreando(true)}>
              Nuevo curso
            </button>
          </>
        )}
      </div>
      {creando && <NuevoCurso cursos={datos.paralelos} datos={datos} cerrar={() => setCreando(false)} />}
      <h2 className="tb-titulo">Cursos activos</h2>
      {activos.length === 0 && (
        <div className="tb-vacio">
          <img loading="lazy" decoding="async" src="/materia/marca/mascota.webp" alt="" />
          <p className="muted">{profesor ? "Crea un curso para empezar." : "No estás en ningún curso activo."}</p>
        </div>
      )}
      <div className="tb-tarjetas">
        {activos.map((p) => (
          <Tarjeta key={p.id} curso={p} datos={datos} profesor={profesor} />
        ))}
      </div>
      {cerrados.length > 0 && (
        <>
          <h2 className="tb-titulo">Cursos cerrados</h2>
          <div className="tb-tarjetas cerrados">
            {cerrados.map((p) => (
              <Tarjeta key={p.id} curso={p} datos={datos} profesor={profesor} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Tarjeta({ curso: p, datos, profesor }: { curso: Paralelo; datos: Datos; profesor: boolean }) {
  const porRevisar = datos.tareas.filter((t) => t.paraleloId === p.id).reduce((a, t) => a + p.estudiantes.filter((e) => notaTarea(datos, t, e.correo).porRevisar > 0).length, 0) + datos.examenes.filter((x) => x.paraleloId === p.id).reduce((a, x) => a + p.estudiantes.filter((e) => (notaExamen(x, datos.intentos, e.correo)?.porRevisar ?? 0) > 0).length, 0);
  const proxima = proximasFechas(datos, p)[0];
  const cambiarEstado = (archivado: boolean) => {
    if (archivado && !confirm(`¿Cerrar «${nombreCurso(p)}»? Pasará a cursos cerrados.`)) return;
    void conDatos((b) => b.guardarParalelo({ ...p, archivado }));
  };
  return (
    <article className="tb-tarjeta">
      <button className="tb-abrir" onClick={() => navegarCurso(p.id, "inicio")} aria-label={`Abrir ${nombreCurso(p)}`}>
        <span className={`tb-banda${esColorPropio(p.color) ? " color-propio" : ""}`} style={{ backgroundColor: p.color ?? COLORES_CURSO[0] }}>
          <img loading="lazy" decoding="async" src="/materia/marca/mascota.webp" alt="" />
        </span>
        <span className="tb-cuerpo">
          <strong>{nombreCurso(p)}</strong>
          <span className="muted">{subtituloCurso(p)}</span>
        </span>
      </button>
      <div className="tb-datos muted">
        {profesor ? (
          <>
            <span>{p.estudiantes.length} estudiantes</span>
            {porRevisar > 0 && <span className="tb-pendiente">{porRevisar} por revisar</span>}
          </>
        ) : (
          proxima && (
            <span>
              Próximo: {proxima.titulo} · {verFecha(proxima.fecha)}
            </span>
          )
        )}
      </div>
      <div className="tb-enlaces">
        {[
          ["modulos", "Módulos"],
          ["tareas", "Tareas"],
          ["calificaciones", "Notas"],
        ].map(([s, n]) => (
          <button key={s} className="btn ghost xs" onClick={() => navegarCurso(p.id, s)}>
            {n}
          </button>
        ))}
        <span className="spacer" />
        {profesor && (
          <button className="btn ghost xs" onClick={() => cambiarEstado(!p.archivado)}>
            {p.archivado ? "Reabrir" : "Cerrar curso"}
          </button>
        )}
      </div>
    </article>
  );
}

function NuevoCurso({ cursos, datos, cerrar }: { cursos: Paralelo[]; datos: Datos; cerrar: () => void }) {
  const [materiaId, setMateriaId] = useState("fp");
  const [materia, setMateria] = useState("Fundamentos de Programación");
  const [nombre, setNombre] = useState("");
  const [periodo, setPeriodo] = useState("");
  const [origen, setOrigen] = useState("");
  const [color, setColor] = useState(COLORES_CURSO[cursos.length % COLORES_CURSO.length]);
  const completo = !!materia.trim() && !!nombre.trim() && !!periodo.trim();
  const crear = async () => {
    if (!completo) return;
    const id = nuevoId();
    const base = cursos.find((c) => c.id === origen && materiaDe(c).id === materiaId);
    if (base) {
      const copia = copiarCurso(base, datos, { id, nombre: nombre.trim(), periodo: periodo.trim(), materia: materia.trim(), color }, nuevoId);
      copia.curso.materiaId = materiaId === "fp" ? undefined : materiaId;
      await conDatos(async (b) => {
        await b.guardarParalelo(copia.curso);
        for (const t of copia.tareas) await b.guardarTarea(t);
        for (const x of copia.examenes) await b.guardarExamen(x);
      });
    } else {
      await conDatos((b) => b.guardarParalelo({ id, materia: materia.trim(), ...(materiaId === "fp" ? {} : { materiaId }), nombre: nombre.trim(), periodo: periodo.trim(), color, estudiantes: [], temas: {} }));
    }
    cerrar();
    navegarCurso(id, "inicio");
  };
  return (
    <Hoja
      titulo="Nuevo curso"
      subtitulo="Cada paralelo de cada periodo es un curso."
      cerrar={cerrar}
      alEnviar={() => void crear()}
      pie={(salir) => (
        <>
          <button type="button" className="btn ghost" onClick={salir}>
            Cancelar
          </button>
          <button className="btn primary" disabled={!completo}>
            Crear curso
          </button>
        </>
      )}
    >
      <div className={`hoja-vista${luminancia(color) > 0.45 ? " sobre-claro" : ""}`} aria-hidden="true">
        <span className={`tb-banda${esColorPropio(color) ? " color-propio" : ""}`} style={{ backgroundColor: color }}>
          <img loading="lazy" decoding="async" src="/materia/marca/mascota.webp" alt="" />
          <span className="hoja-vista-texto">
            <strong>{materia.trim() || "Materia"}</strong>
            <small>
              {nombre.trim() || "Paralelo"} · {periodo.trim() || "Periodo"}
            </small>
          </span>
        </span>
      </div>
      <label>
        Materia
        <Selector
          aria-label="Materia del curso"
          value={materiaId}
          onChange={(e) => {
            // El nombre sigue a la materia, salvo que ya se haya escrito otro.
            if (Object.values(MATERIAS).some((m) => m.nombre === materia.trim()) || !materia.trim()) setMateria(MATERIAS[e.target.value].nombre);
            setMateriaId(e.target.value);
            setOrigen("");
          }}
        >
          {Object.values(MATERIAS).map((m) => (
            <option key={m.id} value={m.id}>
              {m.nombre}
            </option>
          ))}
        </Selector>
        <small className="hoja-ayuda">Define el material del curso: apuntes, ejercicios, ruta y recursos.</small>
      </label>
      <label>
        Nombre en la tarjeta
        <input aria-label="Nombre del curso" value={materia} onChange={(e) => setMateria(e.target.value)} />
      </label>
      <div className="hoja-fila">
        <label>
          Paralelo
          <input aria-label="Paralelo" placeholder="Paralelo 1" value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />
        </label>
        <label>
          Periodo
          <input aria-label="Periodo" placeholder="2026 · 2T" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
        </label>
      </div>
      <SelectorColor color={color} cambiar={setColor} />
      {cursos.some((c) => materiaDe(c).id === materiaId) && (
        <label>
          Contenido inicial
          <Selector value={origen} onChange={(e) => setOrigen(e.target.value)}>
            <option value="">Empezar vacío</option>
            {cursos.filter((c) => materiaDe(c).id === materiaId).map((c) => (
              <option key={c.id} value={c.id}>
                Copiar de {nombreCurso(c)} · {subtituloCurso(c)}
              </option>
            ))}
          </Selector>
          {origen && <small className="hoja-ayuda">El contenido se copia como borrador, sin estudiantes ni notas.</small>}
        </label>
      )}
    </Hoja>
  );
}

// ---- Dentro de un curso ----

export function Curso() {
  const route = useAtom(routeAtom);
  const datos = useAtom(datosAtom);
  const sesion = useAtom(sesionAtom);
  const [cargado, setCargado] = useState(false);
  const seccion = route.seccion ?? "inicio";
  const telefono = useTelefono();
  useEffect(() => {
    void recargarDatos().then(() => setCargado(true));
  }, [route.curso, seccion]);
  const curso = cursosDe(datos, sesion).find((p) => p.id === route.curso);
  // Cada curso muestra el material de su materia: mientras llega, un esqueleto (nunca el de la otra materia).
  const materiaId = curso ? materiaDe(curso).id : null;
  const materia = useAtom(materiaAtom);
  useEffect(() => {
    if (materiaId) usarMateria(materiaId);
  }, [materiaId]);
  if (!cargado || (materiaId && !materiaLista(materia, materiaId))) return <EsqueletoCurso seccion={seccion} />;
  if (!curso) {
    return <NoEncontrada />;
  }
  const profesor = sesion.rol === "profesor";
  if (!profesor && curso.seccionesOcultas?.includes(seccion)) return <NoEncontrada />;
  const apunteAbierto = seccion === "modulos" && !!route.sub;
  const pizarraAbierta = seccion === "pizarras" && !!route.sub;
  return (
    <>
      {telefono && <NavCurso curso={curso} seccion={seccion} profesor={profesor} />}
      <div key={`${seccion}/${route.sub ?? ""}`} className="vista">
        {pizarraAbierta ? <VistaPizarra curso={curso} pizarraId={route.sub!} profesor={profesor} /> : apunteAbierto ? <VistaApunte curso={curso} itemId={route.sub!} profesor={profesor} /> : (
    <div className="pr-pagina pf">
      <header className="cu-cab">
        <span className="tb-punto" style={{ background: curso.color ?? COLORES_CURSO[0] }} />
        <div>
          <p className="muted cu-ruta">
            {nombreCurso(curso)} · {subtituloCurso(curso)}
            {curso.archivado ? " · Cerrado" : ""}
          </p>
          <h1>{seccionesDe(profesor).find((s) => s.id === seccion)?.nombre ?? ""}</h1>
        </div>
      </header>
      {seccion === "inicio" && <Inicio curso={curso} datos={datos} profesor={profesor} />}
      {seccion === "ruta" && <Ruta curso={curso} profesor={profesor} />}
      {seccion === "anuncios" && <Anuncios curso={curso} profesor={profesor} />}
      {seccion === "modulos" && <Modulos curso={curso} datos={datos} profesor={profesor} />}
      {seccion === "pizarras" && <ListaPizarras curso={curso} profesor={profesor} />}
      {seccion === "tareas" && (profesor ? <Tareas datos={datos} materia={materiaAtom.get()!} paralelo={curso} /> : <MisTareas />)}
      {seccion === "examenes" && (profesor ? <ExamenesProfesor key={curso.id} datos={datos} paralelo={curso} /> : <MisExamenes />)}
      {seccion === "ejercicios" && <Ejercicios curso={curso} profesor={profesor} />}
      {seccion === "recursos" && <Recursos curso={curso} profesor={profesor} />}
      {seccion === "clases" && <Clases curso={curso} profesor={profesor} />}
      {seccion === "calificaciones" && (profesor ? <NotasProfesor curso={curso} datos={datos} sub={route.sub} /> : <MisNotas curso={curso} datos={datos} correo={sesion.correo!} />)}
      {seccion === "estudiantes" && profesor && <Estudiantes paralelo={curso} />}
    </div>
        )}
      </div>
    </>
  );
}

function useTelefono() {
  const [telefono, setTelefono] = useState(isNarrow);
  useEffect(() => {
    const m = matchMedia("(max-width: 640px)");
    const cambio = () => setTelefono(m.matches);
    m.addEventListener("change", cambio);
    return () => m.removeEventListener("change", cambio);
  }, []);
  return telefono;
}

/** En el teléfono, las secciones del curso a un toque, sin abrir el menú. */
function NavCurso({ curso, seccion, profesor }: { curso: Paralelo; seccion: string; profesor: boolean }) {
  const barra = useRef<HTMLElement>(null);
  const primera = useRef(true);
  useEffect(() => {
    const b = barra.current;
    const activa = b?.querySelector<HTMLElement>("[aria-current='page']");
    if (!b || !activa) return;
    b.scrollTo({ left: activa.offsetLeft - (b.clientWidth - activa.offsetWidth) / 2, behavior: primera.current ? "auto" : "smooth" });
    if (!primera.current) b.closest(".main-scroll")?.scrollTo({ top: 0 });
    primera.current = false;
  }, [seccion]);
  return (
    <nav ref={barra} className="cu-nav" aria-label="Secciones del curso">
      {seccionesDe(profesor, curso).map((x) => (
        <button key={x.id} aria-current={x.id === seccion ? "page" : undefined} onClick={() => navegarCurso(curso.id, x.id)}>
          {x.nombre}
        </button>
      ))}
    </nav>
  );
}

function MisParciales({ curso }: { curso: Paralelo }) {
  const correo = useAtom(sesionAtom).correo;
  const tengo = curso.estudiantes.find((e) => e.correo === correo)?.parciales ?? [];
  return (
    <section className="cu-tarjeta pa-mios">
      <h2>Tu acceso</h2>
      <div className="pa-lista">
        {PARCIALES.map((p) => (
          <span key={p.id} className={`pa-estado${tengo.includes(p.id) ? " activo" : ""}`}>
            {tengo.includes(p.id) ? <Icon.check size={13} /> : <Candado />}
            {p.nombre}
          </span>
        ))}
      </div>
      {tengo.length === 0 && <p className="muted">Aún no tienes parciales activos. Escríbele a tu profesor para adquirirlos.</p>}
    </section>
  );
}

function Inicio({ curso, datos, profesor }: { curso: Paralelo; datos: Datos; profesor: boolean }) {
  const anuncio = [...(curso.anuncios ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const proximas = proximasFechas(datos, curso).slice(0, 4);
  const clase = curso.clases?.[0];
  return (
    <div className="cu-inicio">
      {!profesor && <MisParciales curso={curso} />}
      {profesor && <Resumen datos={datos} paralelo={curso} abrir={(t, c) => navegarCurso(curso.id, "calificaciones", `${t}~${c}`)} />}
      {anuncio && (
        <section className="cu-tarjeta">
          <h2>Último anuncio</h2>
          <h3>{anuncio.titulo}</h3>
          <p className="cu-texto">{anuncio.texto}</p>
          <p className="muted cu-fecha">{verFecha(anuncio.fecha)}</p>
        </section>
      )}
      {clase && urlSegura(clase.url) && (
        <section className="cu-tarjeta">
          <h2>Próxima clase virtual</h2>
          <p>
            <strong>{clase.titulo}</strong>
            {clase.horario ? <span className="muted"> · {clase.horario}</span> : null}
          </p>
          <a className="btn sm primary" href={urlSegura(clase.url)!} target="_blank" rel="noopener noreferrer">
            Entrar a la clase
          </a>
        </section>
      )}
      <section className="cu-tarjeta">
        <h2>Próximas fechas</h2>
        {proximas.length === 0 && <p className="muted">No hay fechas próximas.</p>}
        {proximas.map((f) => (
          <button key={f.id} className="pr-item pf-fila" onClick={() => navegarCurso(curso.id, f.tipo === "tarea" ? "tareas" : "examenes")}>
            {f.titulo} <span className="muted">· cierra {verFecha(f.fecha)}</span>
          </button>
        ))}
      </section>
    </div>
  );
}

// ---- Anuncios ----

function Anuncios({ curso, profesor }: { curso: Paralelo; profesor: boolean }) {
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const lista = [...(curso.anuncios ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const guardar = (anuncios: Anuncio[]) => conDatos((b) => b.guardarParalelo({ ...curso, anuncios }));
  const publicar = async () => {
    if (!titulo.trim() || !texto.trim()) return;
    const ahora = new Date().toISOString();
    await guardar(editando ? (curso.anuncios ?? []).map((a) => (a.id === editando ? { ...a, titulo: titulo.trim(), texto: texto.trim(), editado: ahora } : a)) : [...(curso.anuncios ?? []), { id: nuevoId(), titulo: titulo.trim(), texto: texto.trim(), fecha: ahora }]);
    setEditando(null);
    setTitulo("");
    setTexto("");
    setCreando(false);
  };
  return (
    <>
      {profesor && (
        <div className="cu-acciones">
          <button
            className="btn sm primary"
            onClick={() => {
              setEditando(null);
              setTitulo("");
              setTexto("");
              setCreando(true);
            }}
          >
            Nuevo anuncio
          </button>
        </div>
      )}
      {creando && (
        <Hoja
          titulo={editando ? "Editar anuncio" : "Nuevo anuncio"}
          subtitulo="Lo verán todos los estudiantes del curso."
          cerrar={() => {
            setCreando(false);
            setEditando(null);
          }}
          alEnviar={() => void publicar()}
          pie={(salir) => (
            <>
              <button type="button" className="btn ghost" onClick={salir}>
                Cancelar
              </button>
              <button className="btn primary" disabled={!titulo.trim() || !texto.trim()}>
                {editando ? "Guardar cambios" : "Publicar anuncio"}
              </button>
            </>
          )}
        >
          <label>
            Título
            <input value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </label>
          <label>
            Mensaje
            <textarea rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} />
          </label>
        </Hoja>
      )}
      {lista.length === 0 && <p className="muted">Aún no hay anuncios.</p>}
      {lista.map((a) => (
        <article key={a.id} className="cu-tarjeta">
          <div className="pf-cab">
            <h3>{a.titulo}</h3>
            <span className="spacer" />
            {profesor && (
              <button
                className="btn ghost xs"
                aria-label={`Editar ${a.titulo}`}
                onClick={() => {
                  setEditando(a.id);
                  setTitulo(a.titulo);
                  setTexto(a.texto);
                  setCreando(true);
                }}
              >
                Editar
              </button>
            )}
            {profesor && (
              <button
                className="btn ghost xs"
                onClick={() => {
                  if (confirm(`¿Eliminar el anuncio «${a.titulo}»?`)) void guardar((curso.anuncios ?? []).filter((x) => x.id !== a.id));
                }}
              >
                Eliminar
              </button>
            )}
          </div>
          <p className="cu-texto">{a.texto}</p>
          <p className="muted cu-fecha">
            {verFecha(a.fecha)}
            {a.editado ? ` · Editado ${verFecha(a.editado)}` : ""}
          </p>
        </article>
      ))}
    </>
  );
}

// ---- Enlaces: clases virtuales y recursos ----

function FormEnlace({ boton, titulo: tituloHoja, subtitulo, etiquetaDetalle, placeholder, alGuardar }: { boton: string; titulo: string; subtitulo: string; etiquetaDetalle: string; placeholder: string; alGuardar: (titulo: string, url: string, detalle: string) => void }) {
  const [abierta, setAbierta] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [url, setUrl] = useState("");
  const [detalle, setDetalle] = useState("");
  const [error, setError] = useState("");
  const enviar = () => {
    if (!titulo.trim() || !url.trim()) return;
    const segura = urlSegura(url);
    if (!segura) {
      setError("Escribe un enlace completo que empiece con https://");
      return;
    }
    alGuardar(titulo.trim(), segura, detalle.trim());
    setTitulo("");
    setUrl("");
    setDetalle("");
    setError("");
    setAbierta(false);
  };
  return (
    <>
      <div className="cu-acciones">
        <button className="btn sm primary" onClick={() => setAbierta(true)}>
          {boton}
        </button>
      </div>
      {abierta && (
        <Hoja
          titulo={tituloHoja}
          subtitulo={subtitulo}
          cerrar={() => setAbierta(false)}
          alEnviar={enviar}
          pie={(salir) => (
            <>
              <button type="button" className="btn ghost" onClick={salir}>
                Cancelar
              </button>
              <button className="btn primary" disabled={!titulo.trim() || !url.trim()}>
                Agregar
              </button>
            </>
          )}
        >
          <label>
            Título
            <input value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </label>
          <label>
            Enlace
            <input type="url" inputMode="url" value={url} placeholder={placeholder} autoCapitalize="off" spellCheck={false} onChange={(e) => setUrl(e.target.value)} />
          </label>
          <label>
            {etiquetaDetalle}
            <input value={detalle} onChange={(e) => setDetalle(e.target.value)} />
          </label>
          {error && (
            <p className="pr-aviso" role="alert">
              {error}
            </p>
          )}
        </Hoja>
      )}
    </>
  );
}

function Clases({ curso, profesor }: { curso: Paralelo; profesor: boolean }) {
  const lista = curso.clases ?? [];
  const guardar = (clases: ClaseVirtual[]) => void conDatos((b) => b.guardarParalelo({ ...curso, clases }));
  return (
    <>
      {profesor && <FormEnlace boton="Nueva clase virtual" titulo="Nueva clase virtual" subtitulo="Pega el enlace de la reunión." etiquetaDetalle="Horario (opcional)" placeholder="https://meet.google.com/…" alGuardar={(titulo, url, horario) => guardar([...lista, { id: nuevoId(), titulo, url, horario: horario || undefined }])} />}
      {lista.length === 0 && <p className="muted">Aún no hay clases virtuales.</p>}
      {lista.map((c) => (
        <article key={c.id} className="cu-tarjeta cu-fila">
          <div>
            <h3>{c.titulo}</h3>
            {c.horario && <p className="muted cu-fecha">{c.horario}</p>}
          </div>
          <span className="spacer" />
          {urlSegura(c.url) && (
            <a className="btn sm primary" href={urlSegura(c.url)!} target="_blank" rel="noopener noreferrer">
              Entrar a la clase
            </a>
          )}
          {profesor && (
            <button className="btn ghost xs" onClick={() => guardar(lista.filter((x) => x.id !== c.id))}>
              Quitar
            </button>
          )}
        </article>
      ))}
    </>
  );
}

function Recursos({ curso, profesor }: { curso: Paralelo; profesor: boolean }) {
  const materia = useAtom(materiaAtom);
  const lista = curso.recursos ?? [];
  const guardar = (recursos: Recurso[]) => void conDatos((b) => b.guardarParalelo({ ...curso, recursos }));
  const pdfsOcultos = curso.pdfsOcultos ?? [];
  const alternarPdf = (archivo: string) => void conDatos((b) => b.guardarParalelo({ ...curso, pdfsOcultos: pdfsOcultos.includes(archivo) ? pdfsOcultos.filter((x) => x !== archivo) : [...pdfsOcultos, archivo] }));
  return (
    <>
      {profesor && <ControlSeccion curso={curso} seccion="recursos" nombre="Recursos" />}
      {profesor && <FormEnlace boton="Nuevo recurso" titulo="Nuevo recurso" subtitulo="Un enlace útil para el curso." etiquetaDetalle="Descripción (opcional)" placeholder="https://…" alGuardar={(titulo, url, descripcion) => guardar([...lista, { id: nuevoId(), titulo, url, descripcion: descripcion || undefined }])} />}
      {lista.length > 0 && <h2>Enlaces</h2>}
      {lista.map((r) => (
        <article key={r.id} className={`cu-tarjeta cu-fila${r.oculto ? " oc-apagado" : ""}`}>
          <div>
            {urlSegura(r.url) ? (
              <a href={urlSegura(r.url)!} target="_blank" rel="noopener noreferrer">
                {r.titulo}
              </a>
            ) : (
              r.titulo
            )}
            {r.descripcion && <p className="muted cu-fecha">{r.descripcion}</p>}
          </div>
          <span className="spacer" />
          {profesor && (
            <>
              {r.oculto && <span className="pf-estado borrador">Oculto</span>}
              <button className="btn ghost xs" aria-label={`${r.oculto ? "Mostrar" : "Ocultar"} ${r.titulo}`} onClick={() => guardar(lista.map((x) => (x.id === r.id ? { ...x, oculto: !x.oculto } : x)))}>
                {r.oculto ? "Mostrar" : "Ocultar"}
              </button>
              <button className="btn ghost xs" onClick={() => guardar(lista.filter((x) => x.id !== r.id))}>
                Quitar
              </button>
            </>
          )}
        </article>
      ))}
      <RecursosPorTema
        pdfs={(materia?.pdfs ?? []).filter((p) => profesor || !pdfsOcultos.includes(p.archivo))}
        oculto={(archivo) => pdfsOcultos.includes(archivo)}
        acciones={
          profesor
            ? (p) => (
                <>
                  {pdfsOcultos.includes(p.archivo) && <span className="pf-estado borrador">Oculto</span>}
                  <button className="btn ghost xs" aria-label={`${pdfsOcultos.includes(p.archivo) ? "Mostrar" : "Ocultar"} ${p.archivo}`} onClick={() => alternarPdf(p.archivo)}>
                    {pdfsOcultos.includes(p.archivo) ? "Mostrar" : "Ocultar"}
                  </button>
                </>
              )
            : undefined
        }
      />
    </>
  );
}

// ---- Ejercicios y notas ----

function Ejercicios({ curso, profesor }: { curso: Paralelo; profesor: boolean }) {
  const materia = useAtom(materiaAtom);
  if (!materia) return null;
  const temas = profesor ? materia.temas : materia.temas.filter((u) => temaVisible(curso, u.tema));
  const bloqueadas = profesor ? [] : (materia.bloqueadas ?? []).filter((u) => parcialDeTema(curso, u.tema) === u.parcial);
  return (
    <>
      {profesor && <Publicacion materia={materia} paralelo={curso} />}
      {!profesor && temas.length === 0 && !bloqueadas.length && <p className="muted">Todavía no hay temas publicados.</p>}
      <ListaTemas temas={temas} />
      {bloqueadas.map((u) => (
        <section key={u.tema} className="cu-modulo pa-unidad">
          <header className="pf-cab">
            <h2>
              Tema {u.tema} · {u.titulo}
            </h2>
          </header>
          <Bloqueado parcial={u.parcial} />
        </section>
      ))}
    </>
  );
}

function NotasProfesor({ curso, datos, sub }: { curso: Paralelo; datos: Datos; sub?: string }) {
  const materia = useAtom(materiaAtom);
  const volver = () => navegarCurso(curso.id, "calificaciones");
  if (sub && materia) {
    const [tareaId, correo] = sub.split("~");
    return <Revisar datos={datos} materia={materia} paralelo={curso} tareaId={tareaId} correo={correo} cambiar={(x) => navegarCurso(curso.id, "calificaciones", `${x.tareaId}~${x.correo}`)} volver={volver} />;
  }
  return <Calificaciones datos={datos} paralelo={curso} abrir={(t, c) => navegarCurso(curso.id, "calificaciones", `${t}~${c}`)} />;
}

function MisNotas({ curso, datos, correo }: { curso: Paralelo; datos: Datos; correo: string }) {
  const tareas = datos.tareas.filter((t) => t.paraleloId === curso.id && (estadoTarea(t) === "abierta" || estadoTarea(t) === "cerrada"));
  const examenes = datos.examenes.filter((x) => x.paraleloId === curso.id && x.publicado && x.tipo === "calificado");
  const filas = [
    ...tareas.map((t) => {
      const n = notaTarea(datos, t, correo);
      return { id: t.id, titulo: t.titulo, tipo: "Tarea", nota: n.entregados ? String(n.nota) : "—", maximo: t.puntos, revision: n.porRevisar > 0, abrir: () => navegarCurso(curso.id, "tareas") };
    }),
    ...examenes.map((x) => {
      const n = notaExamen(x, datos.intentos, correo);
      const visible = x.resultados === "siempre" || (x.resultados === "tras_ultimo" && n && x.intentos > 0 && datos.intentos.filter((i) => i.examenId === x.id && i.correo === correo && i.enviado).length >= x.intentos);
      return { id: x.id, titulo: x.titulo, tipo: "Examen", nota: n && visible ? String(n.nota) : n ? "Entregado" : "—", maximo: puntosExamen(x), revision: !!n && visible && n.porRevisar > 0, abrir: () => navegarExamen(x.id) };
    }),
  ];
  return (
    <table className="pf-tabla">
      <thead>
        <tr>
          <th>Actividad</th>
          <th>Tipo</th>
          <th className="der">Nota</th>
          <th className="der">Sobre</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f.id}>
            <td>
              <button className="cu-enlace" onClick={f.abrir}>
                {f.titulo}
              </button>
            </td>
            <td className="muted">{f.tipo}</td>
            <td className="der">
              {f.nota}
              {f.revision ? " *" : ""}
            </td>
            <td className="der muted">{f.maximo}</td>
          </tr>
        ))}
        {filas.length === 0 && (
          <tr>
            <td colSpan={4} className="muted">
              Aún no hay actividades calificadas.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}

// ---- Módulos ----

const NOMBRE_ITEM: Record<TipoItem, string> = { pdf: "Diapositivas", texto: "Texto", apunte: "Apunte", ejercicio: "Ejercicio", tarea: "Tarea", examen: "Examen", recurso: "Archivo o enlace de recurso", enlace: "Enlace" };

function abrirItem(curso: Paralelo, i: ItemModulo, profesor: boolean) {
  if (i.tipo === "apunte") navegarCurso(curso.id, "modulos", i.id);
  else if (i.tipo === "ejercicio" && i.ref) navegarPractica(i.ref);
  else if (i.tipo === "tarea") navegarCurso(curso.id, "tareas");
  else if (i.tipo === "examen" && i.ref) {
    if (profesor) navegarCurso(curso.id, "examenes");
    else navegarExamen(i.ref);
  }
}

function Modulos({ curso, datos, profesor }: { curso: Paralelo; datos: Datos; profesor: boolean }) {
  const [creando, setCreando] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [parcial, setParcial] = useState<IdParcial | undefined>("p1");
  const [editando, setEditando] = useState<string | null>(null);
  // Los estudiantes reciben los apuntes desde el servidor, no desde este navegador.
  const referencias = (curso.modulos ?? []).flatMap((m) => m.items.map((i) => i.paginaId ?? "")).join();
  useEffect(() => {
    if (!profesor) return;
    void prepararApuntesDeCursos([curso.id]).catch(() => toast("No se pudo actualizar un apunte en el servidor"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profesor, referencias]);
  const todos = curso.modulos ?? [];
  const lista = profesor ? todos : todos.filter((m) => moduloVisible(m));
  const guardar = (modulos: Modulo[]) => void conDatos((b) => b.guardarParalelo({ ...curso, modulos }));
  const cambiar = (id: string, c: Partial<Modulo>) => guardar(todos.map((m) => (m.id === id ? { ...m, ...c } : m)));
  const mover = (i: number, d: number) => {
    const copia = [...todos];
    const [m] = copia.splice(i, 1);
    copia.splice(i + d, 0, m);
    guardar(copia);
  };
  return (
    <>
      {profesor && (
        <div className="cu-acciones">
          <button className="btn sm primary" onClick={() => setCreando(true)}>
            Nuevo módulo
          </button>
        </div>
      )}
      {creando && (
        <Hoja
          titulo="Nuevo módulo"
          subtitulo="Empieza oculto. Lo publicas cuando esté listo."
          cerrar={() => setCreando(false)}
          alEnviar={() => {
            if (!titulo.trim()) return;
            guardar([...todos, { id: nuevoId(), titulo: titulo.trim(), publicado: false, parcial, items: [] }]);
            setTitulo("");
            setCreando(false);
          }}
          pie={(salir) => (
            <>
              <button type="button" className="btn ghost" onClick={salir}>
                Cancelar
              </button>
              <button className="btn primary" disabled={!titulo.trim()}>
                Crear módulo
              </button>
            </>
          )}
        >
          <label>
            Título
            <input value={titulo} placeholder="Por ejemplo: Semana 1" onChange={(e) => setTitulo(e.target.value)} />
          </label>
          <label>
            Parcial
            <SelectorParcial etiqueta="Parcial del módulo" valor={parcial} cambiar={setParcial} />
            <small className="hoja-ayuda">Solo lo abrirán quienes tengan este parcial.</small>
          </label>
        </Hoja>
      )}
      {editando && todos.some((m) => m.id === editando) && <EditarModulo modulo={todos.find((m) => m.id === editando)!} curso={curso} datos={datos} guardar={(c) => cambiar(editando, c)} cerrar={() => setEditando(null)} />}
      {lista.length === 0 && <p className="muted">{profesor ? "Aún no hay módulos." : "Todavía no hay módulos publicados."}</p>}
      {lista.map((m, i) => (
        <section key={m.id} className="cu-modulo">
          <header className="pf-cab">
            <h2>{m.titulo}</h2>
            {profesor && <span className={`pf-estado ${m.publicado ? "abierta" : "borrador"}`}>{m.publicado ? (moduloVisible(m) ? "Publicado" : "Programado") : "Oculto"}</span>}
            <span className="spacer" />
            {profesor && (
              <>
                <span className="pf-estado borrador">{nombreParcial(m.parcial)}</span>
                <button className="btn sm" aria-label={`Editar ${m.titulo}`} onClick={() => setEditando(m.id)}>
                  Editar
                </button>
                <button className="btn ghost xs" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir ${m.titulo}`}>
                  <Icon.arrowUp className="ico" />
                </button>
                <button className="btn ghost xs" disabled={i === todos.length - 1} onClick={() => mover(i, 1)} aria-label={`Bajar ${m.titulo}`}>
                  <Icon.arrowDown className="ico" />
                </button>
                <button className="btn ghost xs" onClick={() => cambiar(m.id, { publicado: !m.publicado })}>
                  {m.publicado ? "Ocultar" : "Publicar"}
                </button>
                <button
                  className="btn ghost xs"
                  onClick={() => {
                    if (confirm(`¿Eliminar el módulo «${m.titulo}»? Las tareas y los apuntes no se borran.`)) guardar(todos.filter((x) => x.id !== m.id));
                  }}
                >
                  Eliminar
                </button>
              </>
            )}
          </header>
          {m.bloqueado && <Bloqueado parcial={m.parcial} />}
          {!m.bloqueado && m.items.length === 0 && <p className="muted cu-vacio">Sin contenido.</p>}
          {m.items.map((it) => (
            <ItemVista key={it.id} item={it} curso={curso} profesor={profesor} quitar={() => cambiar(m.id, { items: m.items.filter((x) => x.id !== it.id) })} />
          ))}
          {profesor && <AgregarItem curso={curso} datos={datos} agregar={(item) => cambiar(m.id, { items: [...m.items, item] })} />}
        </section>
      ))}
    </>
  );
}

function ItemVista({ item: i, curso, profesor, quitar }: { item: ItemModulo; curso: Paralelo; profesor: boolean; quitar: () => void }) {
  let contenido: ReactNode;
  if (i.tipo === "texto") contenido = <p className="cu-texto">{i.texto}</p>;
  else if (i.tipo === "pdf") {
    contenido = (
      <a href={urlPdf(i.archivo ?? "")} target="_blank" rel="noreferrer">
        {i.titulo}
      </a>
    );
  } else if (i.tipo === "enlace" || i.tipo === "recurso") {
    const url = urlSegura(i.url ?? "");
    contenido = url ? (
      <a href={url} target="_blank" rel="noopener noreferrer">
        {i.titulo}
      </a>
    ) : (
      i.titulo
    );
  } else
    contenido = (
      <button className="cu-enlace" onClick={() => abrirItem(curso, i, profesor)}>
        {i.titulo}
      </button>
    );
  return (
    <div className={`cu-item t-${i.tipo}`}>
      {i.tipo !== "texto" && <span className="cu-etiqueta">{NOMBRE_ITEM[i.tipo]}</span>}
      <div className="cu-item-cuerpo">{contenido}</div>
      {profesor && (
        <button className="btn ghost xs" onClick={quitar}>
          Quitar
        </button>
      )}
    </div>
  );
}

const aFechaLocal = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

/** Cambia el título, el parcial, la fecha y cada elemento de un módulo. */
function EditarModulo({ modulo, curso, datos, guardar, cerrar }: { modulo: Modulo; curso: Paralelo; datos: Datos; guardar: (c: Partial<Modulo>) => void; cerrar: () => void }) {
  const materia = useAtom(materiaAtom);
  const apuntes = useMemo(() => apuntesDelProfesor(), []);
  const opcionesDe = (tipo: TipoItem): { id: string; titulo: string }[] => {
    if (tipo === "apunte") return apuntes.map((a) => ({ id: a.id, titulo: `${"— ".repeat(a.nivel)}${a.titulo}` }));
    if (tipo === "tarea") return datos.tareas.filter((t) => t.paraleloId === curso.id).map((t) => ({ id: t.id, titulo: t.titulo }));
    if (tipo === "examen") return datos.examenes.filter((x) => x.paraleloId === curso.id).map((x) => ({ id: x.id, titulo: x.titulo }));
    if (tipo === "ejercicio") return (materia?.temas ?? []).flatMap((u) => u.ejercicios.map((e) => ({ id: e.id, titulo: `Tema ${temaDeEjercicio(e)} · ${e.titulo}` })));
    if (tipo === "pdf") return (materia?.pdfs ?? []).map((p) => ({ id: p.archivo, titulo: p.archivo.replace(/\.pdf$/, "") }));
    return [];
  };
  /** Cambia a qué apunta el elemento: su nombre pasa a ser el del nuevo destino, y se puede editar después. */
  const cambiarDestino = (i: ItemModulo, id: string) => {
    const elegido = opcionesDe(i.tipo).find((o) => o.id === id);
    if (!elegido) return;
    const sinNivel = elegido.titulo.replace(/^(— )+/, "");
    const titulo = i.tipo === "apunte" ? sinNivel : sinNivel.replace(/^Tema \d+ · /, "");
    cambiarItem(i.id, i.tipo === "apunte" ? { paginaId: id, paginaTitulo: titulo, titulo } : i.tipo === "pdf" ? { archivo: id, titulo: sinNivel } : { ref: id, titulo });
  };
  const [titulo, setTitulo] = useState(modulo.titulo);
  const [parcial, setParcial] = useState(modulo.parcial);
  const [desde, setDesde] = useState(aFechaLocal(modulo.desde));
  const [items, setItems] = useState(modulo.items);
  const [error, setError] = useState("");
  const cambiarItem = (id: string, c: Partial<ItemModulo>) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...c } : i)));
  const mover = (pos: number, d: number) =>
    setItems((l) => {
      const copia = [...l];
      const [x] = copia.splice(pos, 1);
      copia.splice(pos + d, 0, x);
      return copia;
    });
  const enviar = () => {
    if (!titulo.trim()) {
      setError("Escribe un título.");
      return;
    }
    const malo = items.find((i) => i.tipo === "enlace" && !urlSegura(i.url ?? ""));
    if (malo) {
      setError(`El enlace de «${malo.titulo}» debe empezar con https://`);
      return;
    }
    guardar({ titulo: titulo.trim(), parcial, desde: desde ? new Date(desde).toISOString() : undefined, items: items.map((i) => (i.tipo === "enlace" ? { ...i, url: urlSegura(i.url ?? "")! } : i)) });
    cerrar();
  };
  return (
    <Hoja
      ancha
      titulo="Editar módulo"
      cerrar={cerrar}
      alEnviar={enviar}
      pie={(salir) => (
        <>
          <button type="button" className="btn ghost" onClick={salir}>
            Cancelar
          </button>
          <button className="btn primary">Guardar cambios</button>
        </>
      )}
    >
      <label>
        Título
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      </label>
      <div className="hoja-fila">
        <label>
          Parcial
          <SelectorParcial etiqueta="Parcial del módulo" valor={parcial} cambiar={setParcial} />
        </label>
        <label>
          Visible desde (opcional)
          <input type="datetime-local" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
      </div>
      <h3 className="hoja-seccion">Contenido ({items.length})</h3>
      {items.length === 0 && <p className="muted">Este módulo aún no tiene contenido.</p>}
      <ul className="em-items">
        {items.map((i, pos) => (
          <li key={i.id}>
            <div className="em-cab">
              <span className="pf-estado borrador">{NOMBRE_ITEM[i.tipo]}</span>
              <span className="spacer" />
              <button type="button" className="btn ghost xs" disabled={pos === 0} aria-label={`Subir ${i.titulo}`} onClick={() => mover(pos, -1)}>
                <Icon.arrowUp className="ico" />
              </button>
              <button type="button" className="btn ghost xs" disabled={pos === items.length - 1} aria-label={`Bajar ${i.titulo}`} onClick={() => mover(pos, 1)}>
                <Icon.arrowDown className="ico" />
              </button>
              <button type="button" className="btn ghost xs" aria-label={`Quitar ${i.titulo}`} onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))}>
                Quitar
              </button>
            </div>
            {i.tipo === "texto" ? (
              <label>
                Texto
                <textarea rows={3} value={i.texto ?? ""} onChange={(e) => cambiarItem(i.id, { texto: e.target.value })} />
              </label>
            ) : (
              <label>
                Nombre que ve el estudiante
                <input value={i.titulo} onChange={(e) => cambiarItem(i.id, { titulo: e.target.value })} />
              </label>
            )}
            {["apunte", "ejercicio", "tarea", "examen", "pdf"].includes(i.tipo) && (
              <label>
                {NOMBRE_ITEM[i.tipo]} al que lleva
                <Selector aria-label={`Cambiar ${NOMBRE_ITEM[i.tipo].toLowerCase()} de ${i.titulo}`} value={(i.tipo === "apunte" ? i.paginaId : i.tipo === "pdf" ? i.archivo : i.ref) ?? ""} onChange={(e) => cambiarDestino(i, e.target.value)}>
                  {!opcionesDe(i.tipo).some((o) => o.id === (i.tipo === "apunte" ? i.paginaId : i.tipo === "pdf" ? i.archivo : i.ref)) && <option value={(i.tipo === "apunte" ? i.paginaId : i.tipo === "pdf" ? i.archivo : i.ref) ?? ""}>{i.titulo} (actual)</option>}
                  {opcionesDe(i.tipo).map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.titulo}
                    </option>
                  ))}
                </Selector>
              </label>
            )}
            {i.tipo === "enlace" && (
              <label>
                Enlace
                <input type="url" value={i.url ?? ""} autoCapitalize="off" spellCheck={false} onChange={(e) => cambiarItem(i.id, { url: e.target.value })} />
              </label>
            )}
          </li>
        ))}
      </ul>
      {error && (
        <p className="pr-aviso" role="alert">
          {error}
        </p>
      )}
    </Hoja>
  );
}

const Candado = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
  </svg>
);

function Bloqueado({ parcial }: { parcial?: string }) {
  return (
    <p className="pa-bloqueado">
      <Candado />
      Incluido en el {nombreParcial(parcial).toLowerCase()}. Escríbele a tu profesor para adquirirlo.
    </p>
  );
}

function AgregarItem({ curso, datos, agregar }: { curso: Paralelo; datos: Datos; agregar: (i: ItemModulo) => void }) {
  const [abierta, setAbierta] = useState(false);
  const materia = useAtom(materiaAtom);
  const [tipo, setTipo] = useState<TipoItem | "">("");
  const [valor, setValor] = useState("");
  const [titulo, setTitulo] = useState("");
  const [error, setError] = useState("");
  const apuntes = useMemo(() => (tipo === "apunte" ? apuntesDelProfesor() : []), [tipo]);
  const opciones: { id: string; titulo: string }[] =
    tipo === "apunte"
      ? apuntes.filter((a) => !esPizarra(a.id)).map((a) => ({ id: a.id, titulo: `${"— ".repeat(a.nivel)}${a.titulo}` }))
      : tipo === "tarea"
        ? datos.tareas.filter((t) => t.paraleloId === curso.id).map((t) => ({ id: t.id, titulo: t.titulo }))
        : tipo === "examen"
          ? datos.examenes.filter((x) => x.paraleloId === curso.id).map((x) => ({ id: x.id, titulo: x.titulo }))
          : tipo === "pdf"
            ? (materia?.pdfs ?? []).map((p) => ({ id: p.archivo, titulo: p.archivo.replace(/\.pdf$/, "") }))
          : tipo === "ejercicio"
            ? (materia?.temas ?? []).flatMap((u) => u.ejercicios.map((e) => ({ id: e.id, titulo: `Tema ${temaDeEjercicio(e)} · ${e.titulo}` })))
            : [];
  const reiniciar = () => {
    setTipo("");
    setValor("");
    setTitulo("");
    setError("");
  };
  const confirmar = () => {
    if (tipo === "texto") agregar({ id: nuevoId(), tipo, titulo: "Texto", texto: valor.trim() });
    else if (tipo === "enlace") {
      const url = urlSegura(valor);
      if (!url) {
        setError("Escribe un enlace completo que empiece con https://");
        return;
      }
      agregar({ id: nuevoId(), tipo, titulo: titulo.trim() || url, url });
    } else if (tipo) {
      const elegido = opciones.find((o) => o.id === valor);
      if (!elegido) return;
      const limpio = elegido.titulo.replace(/^(— )+/, "").replace(/^Tema \d+ · /, "");
      if (tipo === "apunte") agregar({ id: nuevoId(), tipo, titulo: limpio, paginaId: valor });
      else if (tipo === "pdf") agregar({ id: nuevoId(), tipo, titulo: limpio, archivo: valor });
      else agregar({ id: nuevoId(), tipo, titulo: limpio, ref: valor });
    }
    reiniciar();
    setAbierta(false);
  };
  const TIPOS: { id: TipoItem; nombre: string; ayuda: string }[] = [
    { id: "texto", nombre: "Texto", ayuda: "Una nota breve" },
    { id: "apunte", nombre: "Apunte", ayuda: "Protegido, sin copia" },
    { id: "ejercicio", nombre: "Ejercicio", ayuda: "De los temas" },
    { id: "tarea", nombre: "Tarea", ayuda: "De este curso" },
    { id: "examen", nombre: "Examen", ayuda: "De este curso" },
    { id: "enlace", nombre: "Enlace", ayuda: "Una página web" },
    { id: "pdf", nombre: "Diapositivas", ayuda: "PDF del curso" },
  ];
  const listo = !!valor.trim();
  return (
    <div className="cu-agregar">
      <button className="btn ghost sm" onClick={() => setAbierta(true)}>
        <Icon.plus className="ico" /> Agregar contenido
      </button>
      {abierta && (
        <Hoja
          titulo="Agregar contenido"
          subtitulo="Elige qué quieres sumar a este módulo."
          cerrar={() => {
            reiniciar();
            setAbierta(false);
          }}
          alEnviar={() => {
            if (listo) confirmar();
          }}
          pie={(salir) => (
            <>
              <button type="button" className="btn ghost" onClick={salir}>
                Cancelar
              </button>
              <button className="btn primary" disabled={!listo}>
                Agregar
              </button>
            </>
          )}
        >
          <div className="hoja-tipos" role="radiogroup" aria-label="Tipo de contenido">
            {TIPOS.map((x) => (
              <button
                key={x.id}
                type="button"
                role="radio"
                aria-checked={tipo === x.id}
                onClick={() => {
                  setTipo(x.id);
                  setValor("");
                  setError("");
                }}
              >
                <strong>{x.nombre}</strong>
                <small>{x.ayuda}</small>
              </button>
            ))}
          </div>
          {tipo === "texto" && (
            <label>
              Texto
              <textarea aria-label="Texto" rows={4} value={valor} onChange={(e) => setValor(e.target.value)} />
            </label>
          )}
          {tipo === "enlace" && (
            <>
              <label>
                Título
                <input aria-label="Título del enlace" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
              </label>
              <label>
                Enlace
                <input aria-label="Enlace" type="url" inputMode="url" placeholder="https://…" autoCapitalize="off" spellCheck={false} value={valor} onChange={(e) => setValor(e.target.value)} />
              </label>
            </>
          )}
          {(tipo === "apunte" || tipo === "tarea" || tipo === "examen" || tipo === "ejercicio" || tipo === "pdf") && (
            <label>
              {NOMBRE_ITEM[tipo]}
              <Selector aria-label={`Elegir ${NOMBRE_ITEM[tipo].toLowerCase()}`} value={valor} onChange={(e) => setValor(e.target.value)}>
                <option value="">{opciones.length ? "Elegir…" : "No hay opciones todavía"}</option>
                {opciones.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.titulo}
                  </option>
                ))}
              </Selector>
            </label>
          )}
          {error && (
            <p className="pr-aviso" role="alert">
              {error}
            </p>
          )}
        </Hoja>
      )}
    </div>
  );
}

// ---- Apunte protegido ----

function marcaDeAgua(texto: string) {
  const seguro = texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260"><text x="200" y="130" text-anchor="middle" transform="rotate(-24 200 130)" font-family="sans-serif" font-size="14" font-weight="600" fill="rgba(120,125,135,.4)">${seguro}</text></svg>`;
  const imagen = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  // Dos capas intercaladas: la marca se repite a menos distancia y siempre se ve entera, también en un teléfono.
  return `${imagen}, ${imagen}`;
}

/** Un apunte de un módulo, protegido. */
function VistaApunte({ curso, itemId, profesor }: { curso: Paralelo; itemId: string; profesor: boolean }) {
  const sesion = useAtom(sesionAtom);
  const contenedor = useRef<HTMLDivElement>(null);
  const modulo = (curso.modulos ?? []).find((m) => m.items.some((i) => i.id === itemId));
  const item = modulo?.items.find((i) => i.id === itemId);
  const permitido = !!modulo && (profesor || moduloVisible(modulo));
  const identidad = sesion.correo ?? "Profesor";
  // El apunte llega del servidor solo si esta persona tiene acceso, y se queda en memoria mientras lo ve.
  const paginaId = item?.tipo === "apunte" ? item.paginaId : undefined;
  const [estadoApunte, setEstadoApunte] = useState<"cargando" | "listo" | "bloqueado" | "pendiente" | "error">("cargando");
  // Las subpáginas del apunte se abren aquí mismo, con la misma protección.
  const [subpagina, setSubpagina] = useState<string | null>(null);
  useEffect(() => {
    if (!paginaId) {
      setEstadoApunte("pendiente");
      return;
    }
    setSubpagina(null);
    if (profesor && apunteLocalVigente(paginaId)) {
      setEstadoApunte("listo");
      return;
    }
    let quitar: (() => void) | null = null;
    let cancelado = false;
    abrirApunte(curso.id, itemId).then(
      (r) => {
        if (cancelado) r.quitar();
        else {
          quitar = r.quitar;
          navegacionProtegida.abrir = (id) => {
            if (!r.paginas.has(id)) return false;
            setSubpagina(id);
            return true;
          };
          setEstadoApunte("listo");
        }
      },
      (e: ErrorApi) => setEstadoApunte(e.estado === 403 ? "bloqueado" : e.estado === 409 ? "pendiente" : "error"),
    );
    return () => {
      cancelado = true;
      navegacionProtegida.abrir = null;
      quitar?.();
    };
  }, [paginaId, profesor, curso.id, itemId]);

  // Un apartado cuenta como leído cuando su título sigue en la parte visible unos segundos, llegue desde donde llegue.
  useEffect(() => {
    const vueltas = new Map<string, number>();
    const reloj = setInterval(() => {
      for (const h of contenedor.current?.querySelectorAll<HTMLElement>(".b-h1, .b-h2, .b-h3") ?? []) {
        const id = /^(\d+\.\d+) /.exec(h.textContent?.trim() ?? "")?.[1];
        if (!id) continue;
        const r = h.getBoundingClientRect();
        const enVista = r.bottom > 0 && r.top < innerHeight * 0.6;
        const n = enVista ? (vueltas.get(id) ?? 0) + 1 : 0;
        vueltas.set(id, n);
        if (n >= 3) marcarVisto(claveApunte(id));
      }
    }, 800);
    return () => clearInterval(reloj);
  }, []);

  // Viene de la ruta: lleva al apartado en cuanto el apunte termina de pintarse.
  const apartado = useAtom(apartadoDestinoAtom);
  useEffect(() => {
    if (!apartado) return;
    let vueltas = 0;
    const reloj = setInterval(() => {
      const titulo = [...(contenedor.current?.querySelectorAll<HTMLElement>(".b-h1, .b-h2, .b-h3") ?? [])].find((h) => h.textContent?.trim().startsWith(`${apartado} `));
      if (!titulo && ++vueltas < 50) return;
      clearInterval(reloj);
      apartadoDestinoAtom.set(null);
      if (titulo) {
        titulo.scrollIntoView({ block: "start" });
        titulo.classList.add("ap-destino");
        setTimeout(() => titulo.classList.remove("ap-destino"), 2600);
      }
    }, 150);
    return () => clearInterval(reloj);
  }, [apartado]);

  const oculto = useProteccion(contenedor, true);

  if (!item || item.tipo !== "apunte" || !permitido || estadoApunte === "error") {
    return <NoEncontrada />;
  }
  if (estadoApunte === "cargando") return <EsqueletoApunte />;
  if (estadoApunte === "bloqueado" || estadoApunte === "pendiente") {
    return (
      <div className="pr-pagina pf">
        <button className="btn ghost sm" onClick={() => navegarCurso(curso.id, "modulos")}>
          <Icon.arrowLeft className="ico" /> {modulo.titulo}
        </button>
        {estadoApunte === "bloqueado" ? <Bloqueado parcial={modulo.parcial} /> : <p className="pa-bloqueado">Este apunte aún no está disponible. Avísale a tu profesor.</p>}
      </div>
    );
  }
  return (
    <div className="ap-pagina">
      <div className="ap-barra">
        <button className="btn ghost sm" onClick={() => navegarCurso(curso.id, "modulos")}>
          <Icon.arrowLeft className="ico" /> {modulo.titulo}
        </button>
        <span className="muted">Solo lectura. Tu correo aparece como marca de agua.</span>
      </div>
      <div ref={contenedor} className={`protegido${oculto ? " oculto" : ""}`}>
        {subpagina && (
          <button className="btn ghost sm ap-volver" onClick={() => setSubpagina(null)}>
            <Icon.arrowLeft className="ico" /> Volver al apunte
          </button>
        )}
        <Suspense fallback={<EsqueletoApunte />}>
          <PageView key={subpagina ?? item.paginaId} pageId={(subpagina ?? item.paginaId)!} />
        </Suspense>
        <div className="ap-agua" style={{ backgroundImage: marcaDeAgua(`${identidad} · ${new Date().toLocaleDateString("es-EC")}`) }} aria-hidden="true" />
      </div>
      {oculto && <div className="ap-velo">El contenido se oculta cuando la ventana no está activa.</div>}
    </div>
  );
}

/**
 * Dificulta copiar lo protegido: una página web no puede impedir de verdad una captura ni una foto,
 * por eso la marca de agua identifica a quien lo ve.
 */
function useProteccion(contenedor: React.RefObject<HTMLDivElement | null>, activa: boolean) {
  const [oculto, setOculto] = useState(false);
  useEffect(() => {
    if (!activa) return;
    soloLecturaAtom.set(true);
    // Se consulta al momento: mientras el apunte llega del servidor, el contenedor aún no existe.
    const impedir = (e: Event) => {
      if (contenedor.current?.contains(e.target as Node)) e.preventDefault();
    };
    const teclas = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && ["c", "x", "a", "s", "p", "u"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        toast("Este apunte está protegido.");
      }
      // Win+Shift+S y Cmd+Shift+4 empiezan con esta tecla: se oculta antes de que el recorte congele la pantalla.
      if (e.key === "Meta" || e.key === "OS") setOculto(true);
      if (e.key === "PrintScreen") capturaImprPant();
    };
    const capturaImprPant = () => {
      setOculto(true);
      void navigator.clipboard?.writeText("").catch(() => {});
      setTimeout(() => setOculto(false), 2000);
    };
    const soltar = (e: KeyboardEvent) => {
      // En Windows, Impr Pant a menudo solo avisa al soltarse.
      if (e.key === "PrintScreen") capturaImprPant();
      if (e.key === "Meta" || e.key === "OS") {
        setTimeout(() => {
          if (document.hasFocus() && !document.hidden) setOculto(false);
        }, 700);
      }
    };
    const ocultar = () => setOculto(true);
    const mostrar = () => setOculto(false);
    const visibilidad = () => setOculto(document.hidden);
    for (const ev of ["copy", "cut", "contextmenu", "dragstart", "selectstart"]) document.addEventListener(ev, impedir);
    document.addEventListener("keydown", teclas);
    document.addEventListener("keyup", soltar);
    document.addEventListener("visibilitychange", visibilidad);
    window.addEventListener("blur", ocultar);
    window.addEventListener("focus", mostrar);
    return () => {
      soloLecturaAtom.set(false);
      for (const ev of ["copy", "cut", "contextmenu", "dragstart", "selectstart"]) document.removeEventListener(ev, impedir);
      document.removeEventListener("keydown", teclas);
      document.removeEventListener("keyup", soltar);
      document.removeEventListener("visibilitychange", visibilidad);
      window.removeEventListener("blur", ocultar);
      window.removeEventListener("focus", mostrar);
    };
  }, [activa]);
  return oculto;
}

/** Una pizarra del curso: el profesor la edita en cualquier dispositivo; el estudiante solo la ve, protegida. */
function VistaPizarra({ curso, pizarraId, profesor }: { curso: Paralelo; pizarraId: string; profesor: boolean }) {
  const sesion = useAtom(sesionAtom);
  const contenedor = useRef<HTMLDivElement>(null);
  const oculto = useProteccion(contenedor, !profesor);
  const existe = !!curso.pizarras?.some((z) => z.id === pizarraId);
  const [estado, setEstado] = useState<"cargando" | "listo" | "pendiente">("cargando");
  useEffect(() => {
    if (!existe) return;
    let cancelado = false;
    let quitar: (() => void) | null = null;
    if (profesor) {
      // Sin conexión, o si aún no se subió, sigue valiendo la copia de este dispositivo.
      const fin = () => !cancelado && setEstado(store.get("block", pizarraId) ? "listo" : "pendiente");
      traerPizarra(curso.id, pizarraId).then(fin, fin);
    } else {
      abrirPizarra(curso.id, pizarraId).then(
        (q) => {
          if (cancelado) q();
          else {
            quitar = q;
            setEstado("listo");
          }
        },
        () => !cancelado && setEstado("pendiente"),
      );
    }
    return () => {
      cancelado = true;
      quitar?.();
    };
  }, [existe, profesor, curso.id, pizarraId]);
  const volver = (
    <button className="btn ghost sm" onClick={() => navegarCurso(curso.id, "pizarras")}>
      <Icon.arrowLeft className="ico" /> Pizarras
    </button>
  );
  if (!existe) return <NoEncontrada />;
  if (estado === "cargando") return <EsqueletoApunte />;
  if (estado === "pendiente") {
    return (
      <div className="pr-pagina pf">
        {volver}
        <p className="pa-bloqueado">Esta pizarra aún no está disponible.</p>
      </div>
    );
  }
  if (profesor) {
    return (
      <Suspense fallback={<EsqueletoApunte />}>
        <PageView key={pizarraId} pageId={pizarraId} />
      </Suspense>
    );
  }
  return (
    <div className="ap-pagina">
      <div className="ap-barra">
        {volver}
        <span className="muted">Solo lectura. Tu correo aparece como marca de agua.</span>
      </div>
      <div ref={contenedor} className={`protegido${oculto ? " oculto" : ""}`}>
        <Suspense fallback={<EsqueletoApunte />}>
          <PageView key={pizarraId} pageId={pizarraId} />
        </Suspense>
        <div className="ap-agua" style={{ backgroundImage: marcaDeAgua(`${sesion.correo ?? ""} · ${new Date().toLocaleDateString("es-EC")}`) }} aria-hidden="true" />
      </div>
      {oculto && <div className="ap-velo">El contenido se oculta cuando la ventana no está activa.</div>}
    </div>
  );
}
