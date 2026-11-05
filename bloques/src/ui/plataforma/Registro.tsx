// Página pública de un formulario de registro: la persona deja su nombre y correo, y recibe sus credenciales.
import { useEffect, useState, type FormEvent } from "react";
import { Icon } from "../icons";
import { navegarCursos, routeAtom, useAtom } from "../state";
import { BotonTema, Logo, Ondas, PieLegal } from "./Acceso";
import { api, ErrorApi } from "./api";
import { copiar } from "./Usuarios";

interface Info {
  titulo: string;
  curso: string;
  clase: { horario: string } | null;
}
interface Resultado {
  nombre: string;
  correo: string;
  clave: string;
  clase: { url: string; horario: string } | null;
}

export function Registro() {
  const route = useAtom(routeAtom);
  const token = route.registro ?? "";
  const [info, setInfo] = useState<Info | null>(null);
  const [cerrado, setCerrado] = useState(false);
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [listo, setListo] = useState<Resultado | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    document.title = "Registro · Academia Don Polito";
    api<Info>(`/api/registro?token=${encodeURIComponent(token)}`).then(setInfo, () => setCerrado(true));
  }, [token]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setOcupado(true);
    try {
      setListo(await api<Resultado>("/api/registro", { token, nombre: nombre.trim(), correo: correo.trim() }));
    } catch (err) {
      setError(err instanceof ErrorApi ? err.message : "No se pudo completar. Inténtalo otra vez.");
    } finally {
      setOcupado(false);
    }
  };

  const texto = listo ? `Academia Don Polito\nEntrada: ${location.origin}/\nCorreo: ${listo.correo}\nContraseña: ${listo.clave}${listo.clase ? `\nClase virtual: ${listo.clase.url}${listo.clase.horario ? ` (${listo.clase.horario})` : ""}` : ""}` : "";

  return (
    <main className="ac-pagina">
      <Ondas />
      <BotonTema />
      <div className="ac-panel">
        <div className="ac-tarjeta">
          <Logo />
          {listo ? (
            <>
              <h1>Tu cuenta está lista</h1>
              <p className="muted">Guarda estos datos antes de salir de esta página. Al entrar por primera vez deberás crear una contraseña propia.</p>
              <dl className="rg-credenciales">
                <div>
                  <dt>Correo</dt>
                  <dd>{listo.correo}</dd>
                </div>
                <div>
                  <dt>Contraseña</dt>
                  <dd>
                    <code>{listo.clave}</code>
                  </dd>
                </div>
              </dl>
              {listo.clase && (
                <div className="rg-clase">
                  <strong>Tu clase virtual</strong>
                  {listo.clase.horario && <span>{listo.clase.horario}</span>}
                  <a className="btn primary ac-enviar" href={listo.clase.url} target="_blank" rel="noopener noreferrer">
                    Entrar a la clase virtual
                  </a>
                </div>
              )}
              <button
                type="button"
                className={`btn ${listo.clase ? "" : "primary "}ac-enviar`}
                onClick={() =>
                  void copiar(texto).then(() => {
                    setCopiado(true);
                    setTimeout(() => setCopiado(false), 2000);
                  })
                }
              >
                {copiado ? <Icon.check size={14} /> : null} {copiado ? "Copiadas" : "Copiar credenciales"}
              </button>
              <button type="button" className="btn ac-enviar rg-entrar" onClick={() => navegarCursos({ replace: true })}>
                Ir a iniciar sesión
              </button>
            </>
          ) : cerrado ? (
            <>
              <h1>Registro no disponible</h1>
              <p className="muted">Este formulario ya no recibe registros o el enlace no es correcto. Pídele a tu profesor uno nuevo.</p>
            </>
          ) : !info ? (
            <p className="muted" aria-busy="true">
              Cargando…
            </p>
          ) : (
            <>
              <h1>{info.titulo}</h1>
              <p className="muted">Te registrarás en {info.curso}.</p>
              {info.clase && <p className="rg-nota rg-aviso-clase">Incluye una clase virtual{info.clase.horario ? `: ${info.clase.horario}` : ""}. Recibirás el enlace al registrarte.</p>}
              <form onSubmit={(e) => void enviar(e)}>
                <label className="ac-campo">
                  <span>Nombre completo</span>
                  <input value={nombre} autoComplete="name" autoFocus maxLength={120} onChange={(e) => setNombre(e.target.value)} />
                </label>
                <label className="ac-campo">
                  <span>Correo institucional</span>
                  <input type="email" value={correo} autoComplete="email" autoCapitalize="off" spellCheck={false} placeholder="tucorreo@espol.edu.ec" onChange={(e) => setCorreo(e.target.value)} />
                </label>
                <p className="rg-nota">Usa tu correo institucional. Con él entrarás a la plataforma.</p>
                {error && (
                  <p className="ac-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="btn primary ac-enviar" disabled={ocupado || !nombre.trim() || !correo.trim()}>
                  {ocupado ? "Un momento…" : "Registrarme"}
                </button>
              </form>
              <div className="ac-enlaces">
                <button type="button" className="cu-enlace" onClick={() => navegarCursos({ replace: true })}>
                  Ya tengo cuenta
                </button>
              </div>
            </>
          )}
          <PieLegal />
        </div>
      </div>
    </main>
  );
}
