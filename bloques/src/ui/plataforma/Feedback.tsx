// Comentarios de los estudiantes: una burbuja siempre a mano y un buzón donde los lee el profesor.
import { useEffect, useState } from "react";
import { confirmDialog } from "../Dialog";
import { createAtom, routeAtom, toast, useAtom } from "../state";
import { sesionAtom } from "./almacen";
import { api, ErrorApi } from "./api";
import { Hoja } from "./Hoja";
import { NoEncontrada } from "./Paginas";

type Tipo = "error" | "duda" | "idea" | "otro";
type Estado = "nuevo" | "leido" | "resuelto";
interface Comentario {
  id: string;
  correo: string;
  nombre: string;
  tipo: Tipo;
  mensaje: string;
  pagina: string;
  titulo: string;
  dispositivo: string;
  fecha: string;
  estado: Estado;
}

const TIPOS: { id: Tipo; texto: string; ayuda: string }[] = [
  { id: "error", texto: "Algo está roto", ayuda: "Cuenta qué hiciste, qué esperabas y qué pasó." },
  { id: "duda", texto: "Tengo una duda", ayuda: "Escribe tu duda con el mayor detalle posible." },
  { id: "idea", texto: "Una idea", ayuda: "Cuenta qué mejorarías o qué te gustaría tener." },
  { id: "otro", texto: "Otra cosa", ayuda: "Escribe lo que quieras comentar." },
];
const NOMBRE_TIPO = Object.fromEntries(TIPOS.map((t) => [t.id, t.texto])) as Record<Tipo, string>;
const LARGO_MAXIMO = 2000;

export const IconoComentario = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.8 8.8 0 0 1-3.8-.8L3 21l1.9-5.2A8 8 0 0 1 3.500 11.500 8.400 8.400 0 0 1 12 3.200a8.400 8.400 0 0 1 9 8.300z" />
  </svg>
);

/** Los comentarios sin leer, para el aviso de la barra lateral. */
export const comentariosNuevosAtom = createAtom(0);
export async function contarComentarios() {
  try {
    const r = await api<{ comentarios: Comentario[] }>("/api/feedback");
    comentariosNuevosAtom.set(r.comentarios.filter((c) => c.estado === "nuevo").length);
    return r.comentarios;
  } catch {
    return null;
  }
}

export function BurbujaFeedback() {
  const [abierta, setAbierta] = useState(false);
  const [tipo, setTipo] = useState<Tipo>("error");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async () => {
    if (!mensaje.trim() || enviando) return;
    setEnviando(true);
    setError("");
    try {
      await api("/api/feedback", { tipo, mensaje: mensaje.trim(), pagina: location.hash || "#/", titulo: document.title });
      setMensaje("");
      setTipo("error");
      setAbierta(false);
      toast("Gracias. Tu comentario le llegó al profesor.");
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : "No se pudo enviar. Inténtalo otra vez.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <button className="fb-burbuja" onClick={() => setAbierta(true)} aria-label="Enviar un comentario al profesor" title="Enviar un comentario">
        <IconoComentario size={22} />
      </button>
      {abierta && (
        <Hoja
          titulo="Envíale un comentario al profesor"
          subtitulo="Lo recibe con tu nombre, tu correo y la página en la que estás."
          cerrar={() => setAbierta(false)}
          alEnviar={() => void enviar()}
          pie={(salir) => (
            <>
              <button type="button" className="btn ghost" onClick={salir}>
                Cancelar
              </button>
              <button className="btn primary" disabled={!mensaje.trim() || enviando}>
                {enviando ? "Enviando…" : "Enviar"}
              </button>
            </>
          )}
        >
          <div className="fb-tipos" role="group" aria-label="Tipo de comentario">
            {TIPOS.map((t) => (
              <button key={t.id} type="button" className="fb-tipo" aria-pressed={tipo === t.id} onClick={() => setTipo(t.id)}>
                {t.texto}
              </button>
            ))}
          </div>
          <label>
            Tu comentario
            <textarea rows={5} maxLength={LARGO_MAXIMO} autoFocus placeholder={TIPOS.find((t) => t.id === tipo)!.ayuda} value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
          </label>
          {error && (
            <p className="ac-error" role="alert">
              {error}
            </p>
          )}
        </Hoja>
      )}
    </>
  );
}

export function Buzon() {
  const sesion = useAtom(sesionAtom);
  useAtom(routeAtom);
  const [lista, setLista] = useState<Comentario[] | null>(null);
  const [filtro, setFiltro] = useState<"pendientes" | "todos">("pendientes");
  const esProfesor = sesion.rol === "profesor";
  const cargar = async () => {
    const r = await contarComentarios();
    if (r) setLista(r);
  };
  useEffect(() => {
    if (!esProfesor) return;
    void cargar();
    const reloj = setInterval(() => void cargar(), 30_000);
    return () => clearInterval(reloj);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esProfesor]);
  if (!esProfesor) return <NoEncontrada />;

  const cambiar = async (c: Comentario, estado: Estado) => {
    await api("/api/feedback/actualizar", { id: c.id, estado });
    await cargar();
  };
  const eliminar = async (c: Comentario) => {
    if (!(await confirmDialog("¿Eliminar este comentario? No se puede deshacer.", { danger: true, confirmLabel: "Eliminar" }))) return;
    await api("/api/feedback/eliminar", { id: c.id });
    await cargar();
  };
  const visibles = (lista ?? []).filter((c) => filtro === "todos" || c.estado !== "resuelto");

  return (
    <div className="pr-pagina fb-buzon">
      <header className="fb-cabecera">
        <h1>Comentarios</h1>
        <p className="muted">Lo que te escriben los estudiantes desde la burbuja de la plataforma.</p>
      </header>
      <div className="fb-tipos" role="group" aria-label="Filtrar comentarios">
        <button className="fb-tipo" aria-pressed={filtro === "pendientes"} onClick={() => setFiltro("pendientes")}>
          Pendientes
        </button>
        <button className="fb-tipo" aria-pressed={filtro === "todos"} onClick={() => setFiltro("todos")}>
          Todos ({lista?.length ?? 0})
        </button>
      </div>
      {lista && visibles.length === 0 && <p className="muted fb-vacio">No hay comentarios {filtro === "pendientes" ? "pendientes" : "todavía"}.</p>}
      <ul className="fb-lista">
        {visibles.map((c) => (
          <li key={c.id} className={`fb-comentario ${c.estado}`}>
            <div className="fb-datos">
              <span className={`fb-etiqueta ${c.tipo}`}>{NOMBRE_TIPO[c.tipo]}</span>
              {c.estado === "nuevo" && <span className="fb-nuevo">Nuevo</span>}
              {c.estado === "resuelto" && <span className="muted">Resuelto</span>}
              <span className="spacer" />
              <small className="muted">{new Date(c.fecha).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" })}</small>
            </div>
            <p className="fb-mensaje">{c.mensaje}</p>
            <p className="fb-autor">
              <strong>{c.nombre}</strong> · {c.correo}
            </p>
            <p className="muted fb-origen">
              {c.titulo || "Página"} · {c.dispositivo}
            </p>
            <div className="fb-acciones">
              <a className="btn sm" href={`mailto:${encodeURIComponent(c.correo)}?subject=${encodeURIComponent("Sobre tu comentario en Academia Don Polito")}`}>
                Responder
              </a>
              <button
                className="btn ghost sm"
                onClick={() => {
                  location.hash = c.pagina;
                }}
              >
                Ver la página
              </button>
              {c.estado === "nuevo" && (
                <button className="btn ghost sm" onClick={() => void cambiar(c, "leido")}>
                  Marcar como leído
                </button>
              )}
              <button className="btn ghost sm" onClick={() => void cambiar(c, c.estado === "resuelto" ? "leido" : "resuelto")}>
                {c.estado === "resuelto" ? "Reabrir" : "Resolver"}
              </button>
              <button className="btn ghost sm" aria-label={`Eliminar el comentario de ${c.nombre}`} onClick={() => void eliminar(c)}>
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Mantiene al día el aviso de comentarios nuevos en la barra lateral. */
export function useAvisoComentarios(activo: boolean) {
  useEffect(() => {
    if (!activo) return;
    void contarComentarios();
    const reloj = setInterval(() => void contarComentarios(), 60_000);
    return () => clearInterval(reloj);
  }, [activo]);
  return useAtom(comentariosNuevosAtom);
}
