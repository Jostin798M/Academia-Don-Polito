// Formularios de registro: el profesor crea un enlace y los estudiantes se registran solos en un curso.
import { useEffect, useState } from "react";
import { confirmDialog } from "../Dialog";
import { Selector } from "../Selector";
import { toast } from "../state";
import { api } from "./api";
import { recargarDatos } from "./almacen";
import { actualizarEnlace, enlaceDeEntrada, recargarUsuarios } from "./cuentas";
import { nombreCurso, subtituloCurso } from "./cursos";
import { Hoja } from "./Hoja";
import type { IdParcial, Paralelo } from "./modelo";
import { SeleccionParciales } from "./Parciales";
import { copiar } from "./Usuarios";

interface Registrado {
  correo: string;
  nombre: string;
  fecha: string;
}
interface ClaseForm {
  url: string;
  horario: string;
}
interface Formulario {
  clase?: ClaseForm | null;
  id: string;
  titulo: string;
  paraleloId: string;
  parciales: IdParcial[];
  activo: boolean;
  registros: Registrado[];
}

/** Enlace y horario de la clase, a mano o tomados de una clase ya programada en el curso. */
function CamposClase({ valor, cambiar, curso }: { valor: ClaseForm; cambiar: (c: ClaseForm) => void; curso?: Paralelo }) {
  const programadas = curso?.clases ?? [];
  return (
    <div className="fm-clase">
      {programadas.length > 0 && (
        <Selector
          aria-label="Usar una clase del curso"
          value=""
          onChange={(e) => {
            const c = programadas.find((x) => x.id === e.target.value);
            if (c) cambiar({ url: c.url, horario: c.horario ?? "" });
          }}
        >
          <option value="">Usar una clase del curso…</option>
          {programadas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.titulo}
            </option>
          ))}
        </Selector>
      )}
      <input aria-label="Enlace de la reunión" type="url" inputMode="url" placeholder="https://… enlace de la reunión" autoCapitalize="off" spellCheck={false} value={valor.url} onChange={(e) => cambiar({ ...valor, url: e.target.value })} />
      <input aria-label="Fecha y hora" placeholder="Fecha y hora, por ejemplo: sábado 7 de noviembre, 15:00" maxLength={120} value={valor.horario} onChange={(e) => cambiar({ ...valor, horario: e.target.value })} />
    </div>
  );
}

function ClaseDelFormulario({ f, curso, guardar }: { f: Formulario; curso?: Paralelo; guardar: (c: ClaseForm) => Promise<void> }) {
  const [valor, setValor] = useState<ClaseForm>({ url: f.clase?.url ?? "", horario: f.clase?.horario ?? "" });
  const [error, setError] = useState("");
  const distinto = valor.url.trim() !== (f.clase?.url ?? "") || valor.horario.trim() !== (f.clase?.horario ?? "");
  const enviar = async (c: ClaseForm) => {
    setError("");
    try {
      await guardar(c);
      setValor(c);
      toast(c.url ? "Clase virtual guardada" : "Clase virtual quitada");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    }
  };
  return (
    <div className="fm-fila fm-fila-clase">
      <span>Clase virtual programada</span>
      <div>
        <CamposClase valor={valor} cambiar={setValor} curso={curso} />
        {error && (
          <p className="ac-error" role="alert">
            {error}
          </p>
        )}
        <div className="fm-acciones">
          <button className="btn sm primary" disabled={!distinto} onClick={() => void enviar({ url: valor.url.trim(), horario: valor.horario.trim() })}>
            Guardar clase
          </button>
          {f.clase && (
            <button className="btn ghost sm" onClick={() => void enviar({ url: "", horario: "" })}>
              Quitar clase
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Formularios({ cursos }: { cursos: Paralelo[] }) {
  const [lista, setLista] = useState<Formulario[]>([]);
  const [creando, setCreando] = useState(false);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [titulo, setTitulo] = useState("Registro al curso");
  const activos = cursos.filter((p) => !p.archivado);
  const [curso, setCurso] = useState("");
  const [parciales, setParciales] = useState<IdParcial[]>([]);
  const [clase, setClase] = useState<ClaseForm>({ url: "", horario: "" });
  const [errorCrear, setErrorCrear] = useState("");
  const cargar = () => api<{ formularios: Formulario[] }>("/api/formularios").then((r) => setLista(r.formularios));
  useEffect(() => {
    void cargar().catch(() => {});
    const reloj = setInterval(() => void cargar().catch(() => {}), 15_000);
    return () => clearInterval(reloj);
  }, []);
  const destino = curso || activos[0]?.id || "";

  const crear = async () => {
    setErrorCrear("");
    try {
      await api("/api/formularios", { titulo: titulo.trim(), paraleloId: destino, parciales, clase });
    } catch (e) {
      setErrorCrear(e instanceof Error ? e.message : "No se pudo crear.");
      return;
    }
    setCreando(false);
    setTitulo("Registro al curso");
    setParciales([]);
    setClase({ url: "", horario: "" });
    await cargar();
    toast("Formulario creado");
  };
  const copiarEnlace = async (f: Formulario) => {
    await actualizarEnlace();
    await copiar(`${enlaceDeEntrada()}#/registro/${f.id}`);
    toast("Enlace copiado");
  };
  const actualizar = async (f: Formulario, c: Partial<Formulario>) => {
    await api("/api/formularios/actualizar", { id: f.id, ...c });
    await cargar();
  };
  const eliminar = async (f: Formulario) => {
    if (!(await confirmDialog(`¿Eliminar «${f.titulo}»? El enlace dejará de funcionar. Las cuentas creadas se conservan.`, { danger: true, confirmLabel: "Eliminar" }))) return;
    await api("/api/formularios/eliminar", { id: f.id });
    await cargar();
    await Promise.all([recargarUsuarios(), recargarDatos()]);
  };

  return (
    <section className="fm">
      <header>
        <div>
          <h2>Formularios de registro</h2>
          <p className="muted">Comparte el enlace: cada estudiante deja su nombre y correo, y recibe sus credenciales al terminar.</p>
        </div>
        <button className="btn sm primary" disabled={activos.length === 0} onClick={() => setCreando(true)}>
          Nuevo formulario
        </button>
      </header>
      {activos.length === 0 && <p className="muted">Crea primero un curso activo.</p>}
      <ul className="fm-lista">
        {lista.map((f) => (
          <li key={f.id} className="fm-tarjeta">
            <div className="fm-datos">
              <strong>{f.titulo}</strong>
              <span className={`pf-estado ${f.activo ? "abierta" : "borrador"}`}>{f.activo ? "Abierto" : "Cerrado"}</span>
            </div>
            <div className="fm-acciones">
              <button className="btn sm primary" aria-label={`Copiar enlace de ${f.titulo}`} onClick={() => void copiarEnlace(f)}>
                Copiar enlace
              </button>
              <button className="btn sm" aria-expanded={abierto === f.id} onClick={() => setAbierto(abierto === f.id ? null : f.id)}>
                Registrados ({f.registros.length})
              </button>
              <button className="btn ghost sm" onClick={() => void actualizar(f, { activo: !f.activo })}>
                {f.activo ? "Cerrar" : "Abrir"}
              </button>
              <button className="btn ghost sm" aria-label={`Eliminar ${f.titulo}`} onClick={() => void eliminar(f)}>
                Eliminar
              </button>
            </div>
            <div className="fm-config">
              <div className="fm-fila">
                <span>Curso donde se registran</span>
                <Selector
                  className="fm-curso"
                  aria-label={`Curso de ${f.titulo}`}
                  value={f.paraleloId}
                  onChange={(e) => {
                    const paraleloId = e.target.value;
                    void actualizar(f, { paraleloId }).then(() => toast("Curso del formulario actualizado"));
                  }}
                >
                  {!activos.some((p) => p.id === f.paraleloId) && (
                    <option value={f.paraleloId} disabled>
                      Curso no disponible
                    </option>
                  )}
                  {activos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {nombreCurso(p)} · {subtituloCurso(p)}
                    </option>
                  ))}
                </Selector>
              </div>
              <div className="fm-fila">
                <span>Parciales que reciben</span>
                <SeleccionParciales valor={f.parciales} etiqueta={`Parciales de ${f.titulo}`} cambiar={(v) => void actualizar(f, { parciales: v })} />
              </div>
              <ClaseDelFormulario key={`${f.id}-${f.clase?.url ?? ""}-${f.clase?.horario ?? ""}`} f={f} curso={cursos.find((p) => p.id === f.paraleloId)} guardar={(c) => actualizar(f, { clase: c })} />
              {f.registros.length > 0 && <small className="fm-aviso">Los cambios valen para los próximos registros. Quienes ya se registraron siguen en su curso.</small>}
            </div>
            {abierto === f.id && (
              <ul className="fm-registrados">
                {f.registros.length === 0 && <li className="muted">Todavía nadie se ha registrado.</li>}
                {f.registros.map((r) => (
                  <li key={r.correo}>
                    <span>
                      <strong>{r.nombre}</strong>
                      <small>{r.correo}</small>
                    </span>
                    <small className="muted">{new Date(r.fecha).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" })}</small>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {creando && (
        <Hoja
          titulo="Nuevo formulario de registro"
          subtitulo="Quien lo complete queda inscrito en el curso elegido."
          cerrar={() => setCreando(false)}
          alEnviar={() => {
            if (titulo.trim() && destino) void crear();
          }}
          pie={(salir) => (
            <>
              <button type="button" className="btn ghost" onClick={salir}>
                Cancelar
              </button>
              <button className="btn primary" disabled={!titulo.trim() || !destino}>
                Crear formulario
              </button>
            </>
          )}
        >
          <label>
            Título
            <input value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </label>
          <label>
            Curso
            <Selector aria-label="Curso del formulario" value={destino} onChange={(e) => setCurso(e.target.value)}>
              {activos.map((p) => (
                <option key={p.id} value={p.id}>
                  {nombreCurso(p)} · {subtituloCurso(p)}
                </option>
              ))}
            </Selector>
          </label>
          <div>
            <p className="hoja-seccion fm-etiqueta">Parciales que recibirán</p>
            <SeleccionParciales valor={parciales} cambiar={setParciales} etiqueta="Parciales del formulario" />
            <small className="hoja-ayuda fm-ayuda">Sin ninguno, ven el curso pero no su contenido hasta que les des acceso.</small>
          </div>
          <div>
            <p className="hoja-seccion fm-etiqueta">Clase virtual programada (opcional)</p>
            <CamposClase valor={clase} cambiar={setClase} curso={cursos.find((p) => p.id === destino)} />
            <small className="hoja-ayuda fm-ayuda">Quien se registre verá el enlace junto a sus credenciales.</small>
            {errorCrear && (
              <p className="ac-error" role="alert">
                {errorCrear}
              </p>
            )}
          </div>
        </Hoja>
      )}
    </section>
  );
}
