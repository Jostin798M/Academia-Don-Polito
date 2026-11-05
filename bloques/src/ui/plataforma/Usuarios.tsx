// Cuentas de estudiantes: el profesor pega correos, se generan las cuentas y copia las credenciales.
import { useEffect, useMemo, useState } from "react";
import { confirmDialog } from "../Dialog";
import { Icon } from "../icons";
import { Selector } from "../Selector";
import { toast, useAtom } from "../state";
import { OjoAbierto, OjoCerrado } from "./Acceso";
import { conDatos, datosAtom, sesionAtom } from "./almacen";
import { actualizarEnlace, crearCuentas, credencialesDe, desconectar, eliminarCuenta, olvidarDispositivo, recargarUsuarios, restablecerAcceso, textoCredenciales, usuariosAtom, type Credencial, type Usuario } from "./cuentas";
import { nombreCurso, subtituloCurso } from "./cursos";
import { leerListaBlanca, type IdParcial, type Paralelo } from "./modelo";
import { AccesoEstudiante, SeleccionParciales } from "./Parciales";
import { Formularios } from "./Formularios";
import { NoEncontrada } from "./Paginas";

export const IconoUsuarios = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.5-3.6 3.1-5.6 6.5-5.6s6 2 6.5 5.6" />
    <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.9c1.7.8 2.8 2.5 3 5.1" />
  </svg>
);

export async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    // Sin permiso o sin conexión segura.
    const t = document.createElement("textarea");
    t.value = texto;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.append(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
}

export const textoDe = textoCredenciales;

/** Las credenciales de quienes aún no entran. Copiar nunca cambia una contraseña ya entregada. */
export async function credencialesVigentes(lista: { correo: string; nombre: string }[]): Promise<Credencial[]> {
  await actualizarEnlace();
  const vigentes = await credencialesDe(lista.map((u) => u.correo));
  // Quien viene de un curso anterior puede no tener cuenta todavía.
  const faltan = lista.filter((u) => !vigentes.some((c) => c.correo === u.correo));
  for (const u of faltan) vigentes.push(await restablecerAcceso(u.correo, u.nombre));
  return vigentes;
}

const hace = (t: number, ahora = Date.now()) => {
  const min = Math.floor((ahora - t) / 60_000);
  if (min < 2) return "Conectado ahora";
  if (min < 60) return `Activo hace ${min} min`;
  return `Activo hace ${Math.floor(min / 60)} h`;
};
const ahoraMismo = (t: number) => Date.now() - t < 2 * 60_000;
const contar = (n: number) => (n === 1 ? "1 dispositivo" : `${n} dispositivos`);

const fecha = (t: number) => new Date(t).toLocaleDateString("es-EC", { dateStyle: "medium" });
const ultimoUso = (t: number) => `Último uso ${new Date(t).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" })}`;

/** Todos los dispositivos que ha usado la cuenta, con sesión abierta o no. */
function Dispositivos({ usuario: u }: { usuario: Usuario }) {
  const [abierto, setAbierto] = useState(false);
  const n = u.historial.length;
  const activos = u.dispositivos.length;
  const conectado = u.dispositivos.some((d) => ahoraMismo(d.actividad));
  const propio = u.rol === "profesor";
  const sesiones = activos === 0 ? "sin sesión" : `${activos} con sesión`;
  return (
    <div className="us-dispositivos">
      <button className={`us-contador${n ? " activo" : ""}`} disabled={n === 0} aria-expanded={abierto} onClick={() => setAbierto(!abierto)} aria-label={`Historial de ${u.nombre}: ${contar(n)}, ${sesiones}`}>
        <span className={`us-punto${conectado ? " conectado" : ""}`} aria-hidden="true" />
        {n === 0 ? "Sin dispositivos" : `${contar(n)} · ${sesiones}`}
      </button>
      {abierto && n > 0 && (
        <ul>
          {u.historial.map((h) => {
            const sesion = u.dispositivos.find((d) => d.id === h.id);
            return (
              <li key={h.id}>
                <span>
                  <strong>{h.etiqueta}</strong>
                  {sesion?.actual && <em> · este dispositivo</em>}
                  <small>{sesion ? hace(sesion.actividad) : ultimoUso(h.ultimo)}</small>
                  <small>
                    Desde {fecha(h.primero)} · {h.accesos === 1 ? "1 acceso" : `${h.accesos} accesos`}
                  </small>
                </span>
                {sesion
                  ? !sesion.actual && (
                      <button className="btn ghost xs" onClick={() => void desconectar(u.correo, h.id).then(() => toast("Sesión cerrada en ese dispositivo"))}>
                        Cerrar sesión
                      </button>
                    )
                  : (
                    <button className="btn ghost xs" aria-label={`Quitar ${h.etiqueta} del historial de ${u.nombre}`} onClick={() => void olvidarDispositivo(u.correo, h.id).then(() => toast("Dispositivo quitado del historial"))}>
                      Quitar
                    </button>
                  )}
              </li>
            );
          })}
          {!propio && activos > 1 && (
            <li className="us-todos">
              <button className="btn ghost xs" onClick={() => void desconectar(u.correo).then(() => toast("Sesiones cerradas"))}>
                Cerrar en todos
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

/** Sus cursos con los parciales que compró, y cómo sumarlo a otro. */
function CursosDe({ usuario: u, paralelos }: { usuario: Usuario; paralelos: Paralelo[] }) {
  const suyos = paralelos.filter((p) => p.estudiantes.some((e) => e.correo === u.correo));
  const otros = paralelos.filter((p) => !p.archivado && !suyos.includes(p));
  const agregar = (id: string) => {
    const p = paralelos.find((x) => x.id === id);
    if (p) void conDatos((b) => b.guardarParalelo({ ...p, estudiantes: [...p.estudiantes, { correo: u.correo, nombre: u.nombre, parciales: [] }] }));
  };
  return (
    <div className="us-accesos">
      {suyos.map((p) => (
        <div key={p.id} className="us-acceso">
          <span className="us-acceso-curso">
            {p.nombre} · {p.periodo}
          </span>
          <AccesoEstudiante paralelo={p} correo={u.correo} nombre={u.nombre} />
        </div>
      ))}
      {otros.length > 0 && (
        <div className="us-acceso">
          <Selector aria-label={`Agregar a ${u.nombre} a un curso`} value="" onChange={(e) => agregar(e.target.value)}>
            <option value="">{suyos.length ? "Agregar a otro curso" : "Agregar a un curso"}</option>
            {otros.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre} · {p.periodo}
              </option>
            ))}
          </Selector>
        </div>
      )}
    </div>
  );
}

function Fila({ usuario: u, paralelos, nuevo }: { usuario: Usuario; paralelos: Paralelo[]; nuevo: boolean }) {
  const [visible, setVisible] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const esProfesor = u.rol === "profesor";
  const marcarCopia = () => {
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };
  const copiarCredencial = async () => {
    await copiar(textoDe(await credencialesVigentes([u])));
    marcarCopia();
    toast(`Credenciales de ${u.nombre} copiadas`);
  };
  const verClave = async () => {
    if (visible) {
      setVisible(null);
      return;
    }
    const [c] = await credencialesDe([u.correo]);
    if (c) setVisible(c.clave);
  };
  const nuevaClave = async () => {
    if (!(await confirmDialog(`${u.nombre} ya tiene una contraseña propia. Si continúas, se reemplazará por una temporal y sus dispositivos tendrán que volver a entrar. Sus notas y entregas se conservan.`, { confirmLabel: "Reemplazar y copiar" }))) return;
    await actualizarEnlace();
    const c = await restablecerAcceso(u.correo, u.nombre);
    await copiar(textoDe([c]));
    toast(`Credenciales de ${u.nombre} copiadas`);
  };
  const eliminar = async () => {
    if (!(await confirmDialog(`¿Eliminar la cuenta de ${u.nombre}? Ya no podrá entrar y saldrá de sus cursos. Sus entregas se conservan por si se revisa una nota.`, { danger: true, confirmLabel: "Eliminar" }))) return;
    await eliminarCuenta(u.correo);
    toast("Cuenta eliminada");
  };
  const iniciales = u.nombre.split(/\s+/).slice(0, 2).map((x) => x[0]?.toUpperCase()).join("");
  return (
    <li className={`us-fila${nuevo ? " nuevo" : ""}`}>
      <div className="us-fila-datos">
        <span className="sb-avatar" aria-hidden="true">
          {iniciales}
        </span>
        <div className="us-persona">
          <strong>
            {u.nombre}
            {esProfesor && <span className="us-tu"> · Tú</span>}
          </strong>
          <small>{u.correo}</small>
        </div>
        <Dispositivos usuario={u} />
      </div>
      {!esProfesor && <CursosDe usuario={u} paralelos={paralelos} />}
      {!esProfesor && (
        <div className="us-fila-acciones">
          {u.estado === "pendiente" ? (
            <span className="us-clave">
              <code aria-label={visible ? "Contraseña temporal" : "Contraseña temporal oculta"}>{visible ?? "••••-••••-••••"}</code>
              <button className="ac-ojo" aria-pressed={!!visible} aria-label={visible ? `Ocultar la contraseña de ${u.nombre}` : `Ver la contraseña de ${u.nombre}`} onClick={() => void verClave()}>
                {visible ? <OjoCerrado /> : <OjoAbierto />}
              </button>
            </span>
          ) : (
            <span className="pf-estado abierta">Ya creó su contraseña</span>
          )}
          <span className="spacer" />
          {u.estado === "pendiente" ? (
            <button className="btn sm primary" aria-label={`Copiar credenciales de ${u.nombre}`} onClick={() => void copiarCredencial()}>
              {copiado ? <Icon.check size={14} /> : null}
              {copiado ? "Copiadas" : "Copiar credenciales"}
            </button>
          ) : (
            <button className="btn sm" aria-label={`Generar y copiar credenciales de ${u.nombre}`} onClick={() => void nuevaClave()}>
              Generar y copiar credenciales
            </button>
          )}
          <button className="btn ghost sm" aria-label={`Eliminar la cuenta de ${u.nombre}`} onClick={() => void eliminar()}>
            Eliminar
          </button>
        </div>
      )}
    </li>
  );
}

export function Usuarios() {
  const sesion = useAtom(sesionAtom);
  const datos = useAtom(datosAtom);
  const [texto, setTexto] = useState("");
  const [curso, setCurso] = useState("");
  const [parciales, setParciales] = useState<IdParcial[]>([]);
  const [filtro, setFiltro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [resultado, setResultado] = useState<{ nuevas: Credencial[]; existentes: number; invalidos: number; profesor: boolean } | null>(null);
  const [copiadasNuevas, setCopiadasNuevas] = useState(false);
  const todos = useAtom(usuariosAtom);
  const lectura = useMemo(() => leerListaBlanca(texto), [texto]);
  const esProfesor = sesion.rol === "profesor";
  // Mantiene al día los dispositivos conectados.
  useEffect(() => {
    if (!esProfesor) return;
    void recargarUsuarios();
    const reloj = setInterval(() => void recargarUsuarios().catch(() => {}), 15_000);
    return () => clearInterval(reloj);
  }, [esProfesor]);
  if (!esProfesor) return <NoEncontrada />;

  const cursosActivos = datos.paralelos.filter((p) => !p.archivado);
  const usuarios = todos.filter((u) => u.rol === "estudiante").sort((a, b) => (a.estado === b.estado ? a.nombre.localeCompare(b.nombre, "es") : a.estado === "pendiente" ? -1 : 1));
  const propia = todos.find((u) => u.rol === "profesor");
  const pendientes = usuarios.filter((u) => u.estado === "pendiente");
  const dispositivos = todos.reduce((n, u) => n + u.dispositivos.length, 0);
  const usados = todos.reduce((n, u) => n + u.historial.length, 0);
  const conSesion = todos.filter((u) => u.dispositivos.length > 0).length;
  const f = filtro.trim().toLowerCase();
  const visibles = f ? usuarios.filter((u) => u.correo.includes(f) || u.nombre.toLowerCase().includes(f)) : usuarios;
  const nuevasCorreos = new Set(resultado?.nuevas.map((c) => c.correo));

  const crear = async () => {
    setOcupado(true);
    // Se limpia ya, para no borrar lo que se pegue mientras se crean las cuentas.
    setTexto(lectura.invalidos.join("\n"));
    try {
      const r = await crearCuentas(lectura.validos);
      await actualizarEnlace();
      const destino = datos.paralelos.find((p) => p.id === curso);
      if (destino) {
        const ya = new Set(destino.estudiantes.map((e) => e.correo));
        const profesor = new Set(r.usuarios.filter((u) => u.rol === "profesor").map((u) => u.correo));
        await conDatos((b) => b.guardarParalelo({ ...destino, estudiantes: [...destino.estudiantes, ...lectura.validos.filter((e) => !ya.has(e.correo) && !profesor.has(e.correo)).map((e) => ({ ...e, parciales }))] }));
      }
      setResultado({ nuevas: r.creadas, existentes: r.existentes, invalidos: lectura.invalidos.length, profesor: r.omitidos > 0 });
      setCopiadasNuevas(false);
    } finally {
      setOcupado(false);
    }
  };
  const copiarTodas = async () => {
    const lista = await credencialesVigentes(pendientes);
    await copiar(textoDe(lista));
    toast(lista.length === 1 ? "Credencial copiada" : `${lista.length} credenciales copiadas`);
  };

  return (
    <div className="pr-pagina pf us">
      <h1>Usuarios</h1>
      <p className="muted us-intro">Crea formularios de registro o pega correos para generar las cuentas tú mismo.</p>
      <div className="pf-datos us-resumen">
        <div>
          <strong>{usuarios.length}</strong>
          <span>{usuarios.length === 1 ? "usuario" : "usuarios"}</span>
        </div>
        <div>
          <strong>{conSesion}</strong>
          <span>{conSesion === 1 ? "cuenta con sesión activa" : "cuentas con sesión activa"}</span>
        </div>
        <div>
          <strong>{dispositivos}</strong>
          <span>{dispositivos === 1 ? "dispositivo conectado" : "dispositivos conectados"}</span>
        </div>
        <div>
          <strong>{usados}</strong>
          <span>{usados === 1 ? "dispositivo en el historial" : "dispositivos en el historial"}</span>
        </div>
      </div>

      <Formularios cursos={datos.paralelos} />

      <section className="cu-tarjeta us-crear">
        <label className="us-campo">
          <span>Correos</span>
          <textarea
            value={texto}
            rows={4}
            spellCheck={false}
            autoCapitalize="off"
            placeholder={"ana@espol.edu.ec\nluis@espol.edu.ec, Luis Rodríguez\nmarta@espol.edu.ec pedro@espol.edu.ec"}
            onChange={(e) => setTexto(e.target.value)}
          />
        </label>
        {cursosActivos.length > 0 && (
          <label className="us-campo">
            <span>Agregar a un curso (opcional)</span>
            <Selector value={curso} onChange={(e) => setCurso(e.target.value)}>
              <option value="">Sin curso por ahora</option>
              {cursosActivos.map((p) => (
                <option key={p.id} value={p.id}>
                  {nombreCurso(p)} · {subtituloCurso(p)}
                </option>
              ))}
            </Selector>
          </label>
        )}
        {curso && (
          <div className="us-campo">
            <span>Parciales que compraron</span>
            <SeleccionParciales valor={parciales} cambiar={setParciales} etiqueta="Parciales de los usuarios nuevos" />
          </div>
        )}
        <div className="us-pie">
          <span className="muted" role="status">
            {texto.trim() ? `${lectura.validos.length} ${lectura.validos.length === 1 ? "correo válido" : "correos válidos"}${lectura.invalidos.length ? ` · ${lectura.invalidos.length} con error` : ""}` : "Por línea, o separados por comas o espacios. El nombre es opcional."}
          </span>
          <button className="btn primary" disabled={ocupado || lectura.validos.length === 0} onClick={() => void crear()}>
            {ocupado ? "Creando…" : lectura.validos.length > 1 ? `Crear ${lectura.validos.length} usuarios` : "Crear usuario"}
          </button>
        </div>
      </section>

      {resultado && (
        <section className="us-resultado" role="status">
          <div>
            <strong>{resultado.nuevas.length === 1 ? "1 usuario creado" : `${resultado.nuevas.length} usuarios creados`}</strong>
            <small className="muted">
              {[resultado.existentes ? `${resultado.existentes} ya tenía${resultado.existentes === 1 ? "" : "n"} cuenta` : "", resultado.invalidos ? `${resultado.invalidos} con correo inválido: corrígelo${resultado.invalidos === 1 ? "" : "s"} arriba` : "", resultado.profesor ? "se omitió tu propia cuenta" : ""].filter(Boolean).join(" · ") || "Cópialas y entrégalas a cada persona."}
            </small>
          </div>
          {resultado.nuevas.length > 0 && (
            <button
              className="btn primary"
              onClick={() => {
                void copiar(textoDe(resultado.nuevas)).then(() => {
                  setCopiadasNuevas(true);
                  toast("Credenciales copiadas");
                });
              }}
            >
              {copiadasNuevas ? <Icon.check size={14} /> : null}
              {copiadasNuevas ? "Copiadas" : resultado.nuevas.length === 1 ? "Copiar credenciales" : "Copiar las nuevas"}
            </button>
          )}
        </section>
      )}

      <section className="us-lista">
        <header>
          <h2>
            Todos los usuarios <span className="muted">{usuarios.length}</span>
          </h2>
          <span className="spacer" />
          {usuarios.length > 5 && <input className="us-buscar" type="search" aria-label="Buscar usuario" placeholder="Buscar" value={filtro} onChange={(e) => setFiltro(e.target.value)} />}
          {pendientes.length > 0 && (
            <button className="btn sm primary" onClick={() => void copiarTodas()}>
              {pendientes.length === 1 ? "Copiar la credencial" : `Copiar todas las credenciales (${pendientes.length})`}
            </button>
          )}
        </header>
        {pendientes.length > 0 && usuarios.length > pendientes.length && <p className="muted us-nota">Quienes ya entraron usan una contraseña propia que nadie puede ver: no se incluyen al copiar.</p>}
        {usuarios.length === 0 && <p className="muted">Aún no hay usuarios.</p>}
        {usuarios.length > 0 && visibles.length === 0 && <p className="muted">Nadie coincide con la búsqueda.</p>}
        <ul>
          {visibles.map((u) => (
            <Fila key={u.correo} usuario={u} paralelos={datos.paralelos} nuevo={nuevasCorreos.has(u.correo)} />
          ))}
          {propia && !f && <Fila usuario={propia} paralelos={[]} nuevo={false} />}
        </ul>
      </section>
    </div>
  );
}
