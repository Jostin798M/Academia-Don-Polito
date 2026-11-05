// Pantalla de entrada, cambio obligatorio de contraseña y «Mi cuenta». No hay registro: las cuentas las crea el profesor.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "../icons";
import { alternarTema, navegarCursos, navegarLegal, routeAtom, temaOscuro, themeAtom, toast, useAtom } from "../state";
import { sesionAtom } from "./almacen";
import { cambiarContrasena, cambiarNombre, ErrorCuenta, hayProfesor, iniciarSesion, misDatos, REGLAS, salir, validarClave } from "./cuentas";

export const OjoAbierto = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
export const OjoCerrado = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.9 5.2A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    <path d="m3 3 18 18" />
  </svg>
);

function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="ac-campo">
      <span>{etiqueta}</span>
      {children}
    </label>
  );
}

function CampoClave({ etiqueta, valor, cambiar, nueva }: { etiqueta: string; valor: string; cambiar: (v: string) => void; nueva?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <Campo etiqueta={etiqueta}>
      <span className="ac-clave">
        <input type={visible ? "text" : "password"} value={valor} autoComplete={nueva ? "new-password" : "current-password"} spellCheck={false} autoCapitalize="off" onChange={(e) => cambiar(e.target.value)} />
        <button type="button" className="ac-ojo" onClick={() => setVisible(!visible)} aria-pressed={visible} aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}>
          {visible ? <OjoCerrado /> : <OjoAbierto />}
        </button>
      </span>
    </Campo>
  );
}

function RequisitosClave({ clave, correo }: { clave: string; correo: string }) {
  return (
    <ul className="ac-reglas" aria-label="Requisitos de la contraseña">
      {REGLAS.map((r) => {
        const ok = r.cumple(clave, correo);
        return (
          <li key={r.id} className={ok ? "ok" : ""}>
            <span aria-hidden="true">{ok ? <Icon.check size={12} /> : null}</span>
            {r.texto}
            <span className="sr-solo">{ok ? " (cumplido)" : " (pendiente)"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Decorativo: ondas de color con los azules del logo. */
export function Ondas() {
  return (
    <div className="ac-ondas" aria-hidden="true">
      <svg viewBox="0 0 600 720" preserveAspectRatio="none">
        <defs>
          <linearGradient id="ond-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3D91D1" />
            <stop offset="1" stopColor="#1154A6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ond-b" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#7FD4F5" />
            <stop offset=".55" stopColor="#3D91D1" />
            <stop offset="1" stopColor="#4B5BE0" />
          </linearGradient>
          <linearGradient id="ond-c" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1154A6" stopOpacity="0" />
            <stop offset=".5" stopColor="#6C7BFF" />
            <stop offset="1" stopColor="#BFE9FF" />
          </linearGradient>
          <filter id="ond-suave" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
        </defs>
        <g filter="url(#ond-suave)">
          <path d="M-40 250C90 130 220 330 350 240S520 80 660 170V520C520 430 420 560 290 500S60 370-40 470Z" fill="url(#ond-a)" opacity=".85" />
          <path d="M-40 460C100 370 200 560 340 470S520 300 660 380V560C520 500 400 660 270 590S60 520-40 620Z" fill="url(#ond-b)" opacity=".8" />
        </g>
        <g fill="none" strokeLinecap="round">
          <path d="M-20 350C120 250 230 450 370 350S540 200 640 270" stroke="url(#ond-c)" strokeWidth="3" />
          <path d="M-20 390C120 300 240 480 380 390S550 250 640 320" stroke="url(#ond-c)" strokeWidth="1.5" opacity=".75" />
          <path d="M-20 430C120 350 250 510 390 430S560 300 640 370" stroke="url(#ond-c)" strokeWidth="1" opacity=".55" />
        </g>
      </svg>
      <p>
        Aprende a programar
        <br />
        paso a paso.
      </p>
    </div>
  );
}

export function BotonTema() {
  useAtom(themeAtom);
  const oscuro = temaOscuro();
  return (
    <button className="ac-tema" onClick={(e) => alternarTema(e)} aria-label={oscuro ? "Cambiar a tema claro" : "Cambiar a tema oscuro"} title={oscuro ? "Tema claro" : "Tema oscuro"}>
      <span key={oscuro ? "oscuro" : "claro"} className="tema-icono">
        {oscuro ? <Icon.sun /> : <Icon.moon />}
      </span>
    </button>
  );
}

export const Logo = () => (
  <>
    <img className="ac-logo solo-claro" loading="lazy" decoding="async" src="/materia/marca/logo-color.webp" alt="Academia Don Polito. Programación, ESPOL" />
    <img className="ac-logo solo-oscuro" loading="lazy" decoding="async" src="/materia/marca/logo-blanco.webp" alt="Academia Don Polito. Programación, ESPOL" />
  </>
);

export const PieLegal = () => (
  <p className="ac-legal">
    <button type="button" className="cu-enlace" onClick={() => navegarLegal("terminos")}>
      Términos
    </button>
    <span aria-hidden="true"> · </span>
    <button type="button" className="cu-enlace" onClick={() => navegarLegal("privacidad")}>
      Privacidad
    </button>
  </p>
);

export function Acceso() {
  const sesion = useAtom(sesionAtom);
  const route = useAtom(routeAtom);
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [olvide, setOlvide] = useState(false);
  const configurado = hayProfesor();

  // Sin sesión la dirección siempre es la de la entrada, también al volver atrás en el historial.
  useEffect(() => {
    if (location.hash !== "#/entrar") history.replaceState(null, "", "#/entrar");
    document.title = "Iniciar sesión · Academia Don Polito";
  }, [route]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setOcupado(true);
    try {
      await iniciarSesion(correo, clave);
      navegarCursos({ replace: true });
    } catch (err) {
      setClave("");
      setError(err instanceof ErrorCuenta ? err.message : "No se pudo completar. Inténtalo otra vez.");
    } finally {
      setOcupado(false);
    }
  };

  return (
    <main className="ac-pagina">
      <Ondas />
      <BotonTema />
      <div className="ac-panel">
        <div className="ac-tarjeta">
          <Logo />
          {!configurado ? (
            <>
              <h1>Plataforma sin configurar</h1>
              <p className="muted">Todavía no hay una cuenta de profesor en este servidor.</p>
            </>
          ) : olvide ? (
            <>
              <h1>¿Olvidaste tu contraseña?</h1>
              <p>Pídele a tu profesor que restablezca tu acceso. Te entregará una contraseña temporal. Tus notas y entregas se conservan.</p>
              <button className="btn ac-enviar" onClick={() => setOlvide(false)}>
                Volver a iniciar sesión
              </button>
            </>
          ) : (
            <>
              <h1>Iniciar sesión</h1>
              {sesion.motivo === "expirada" && (
                <p className="ac-aviso" role="status">
                  Tu sesión se cerró por seguridad. Vuelve a entrar.
                </p>
              )}
              <form onSubmit={(e) => void enviar(e)}>
                <Campo etiqueta="Correo">
                  <input type="email" value={correo} autoComplete="username" autoFocus autoCapitalize="off" spellCheck={false} onChange={(e) => setCorreo(e.target.value)} />
                </Campo>
                <CampoClave etiqueta="Contraseña" valor={clave} cambiar={setClave} />
                {error && (
                  <p className="ac-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="btn primary ac-enviar" disabled={ocupado || !correo.trim() || !clave}>
                  {ocupado ? "Un momento…" : "Entrar"}
                </button>
              </form>
              <div className="ac-enlaces">
                <button className="cu-enlace" onClick={() => setOlvide(true)}>
                  Olvidé mi contraseña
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

/** Con una contraseña temporal, lo primero es crear una propia. */
export function CambioObligatorio() {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const correo = useAtom(sesionAtom).correo ?? "";
  const cumple = !validarClave(nueva, correo);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (nueva !== repetida) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }
    setOcupado(true);
    try {
      await cambiarContrasena(actual, nueva);
      toast("Contraseña creada");
      navegarCursos({ replace: true });
    } catch (err) {
      setError(err instanceof ErrorCuenta ? err.message : "No se pudo cambiar la contraseña.");
    } finally {
      setOcupado(false);
    }
  };
  return (
    <main className="ac-pagina">
      <Ondas />
      <BotonTema />
      <div className="ac-panel">
        <div className="ac-tarjeta">
          <Logo />
          <h1>Crea tu contraseña</h1>
          <p className="muted">Por seguridad, cambia la contraseña que te entregaron por una que solo tú conozcas.</p>
          <form onSubmit={(e) => void enviar(e)}>
            <CampoClave etiqueta="Contraseña temporal" valor={actual} cambiar={setActual} />
            <CampoClave etiqueta="Contraseña nueva" valor={nueva} cambiar={setNueva} nueva />
            <RequisitosClave clave={nueva} correo={correo} />
            <CampoClave etiqueta="Repite la contraseña nueva" valor={repetida} cambiar={setRepetida} nueva />
            {error && (
              <p className="ac-error" role="alert">
                {error}
              </p>
            )}
            <button className="btn primary ac-enviar" disabled={ocupado || !actual || !cumple || !repetida}>
              {ocupado ? "Un momento…" : "Guardar y entrar"}
            </button>
          </form>
          <div className="ac-enlaces">
            <button className="cu-enlace" onClick={() => void salir()}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

export function MiCuenta() {
  const sesion = useAtom(sesionAtom);
  const [nombre, setNombre] = useState(sesion.nombre ?? "");
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const guardarClave = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (nueva !== repetida) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }
    setOcupado(true);
    try {
      await cambiarContrasena(actual, nueva);
      setActual("");
      setNueva("");
      setRepetida("");
      toast("Contraseña actualizada");
    } catch (err) {
      setError(err instanceof ErrorCuenta ? err.message : "No se pudo cambiar la contraseña.");
    } finally {
      setOcupado(false);
    }
  };

  const descargarDatos = async () => {
    const blob = new Blob([JSON.stringify(await misDatos(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Mis datos - Academia Don Polito.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="pr-pagina pf ac-cuenta">
      <h1>Mi cuenta</h1>
      <section className="cu-tarjeta">
        <dl className="ex-datos ac-datos">
          <div>
            <dt>Correo</dt>
            <dd>{sesion.correo}</dd>
          </div>
          <div>
            <dt>Rol</dt>
            <dd>{sesion.rol === "profesor" ? "Profesor" : "Estudiante"}</dd>
          </div>
        </dl>
        <form
          className="pf-linea"
          onSubmit={(e) => {
            e.preventDefault();
            void cambiarNombre(nombre).then(() => toast("Nombre actualizado"));
          }}
        >
          <label className="crece">
            Nombre
            <input value={nombre} autoComplete="name" onChange={(e) => setNombre(e.target.value)} />
          </label>
          <button className="btn sm" disabled={!nombre.trim() || nombre.trim() === sesion.nombre}>
            Guardar nombre
          </button>
        </form>
      </section>
      <section className="cu-tarjeta">
        <h2>Cambiar contraseña</h2>
        <form onSubmit={(e) => void guardarClave(e)}>
          <CampoClave etiqueta="Contraseña actual" valor={actual} cambiar={setActual} />
          <CampoClave etiqueta="Contraseña nueva" valor={nueva} cambiar={setNueva} nueva />
          {nueva && <RequisitosClave clave={nueva} correo={sesion.correo ?? ""} />}
          <CampoClave etiqueta="Repite la contraseña nueva" valor={repetida} cambiar={setRepetida} nueva />
          {error && (
            <p className="ac-error" role="alert">
              {error}
            </p>
          )}
          <button className="btn sm primary" disabled={ocupado || !actual || !nueva || !!validarClave(nueva, sesion.correo ?? "")}>
            {ocupado ? "Un momento…" : "Cambiar contraseña"}
          </button>
        </form>
      </section>
      <section className="cu-tarjeta">
        <h2>Privacidad</h2>
        <p className="muted">Descarga una copia de tus datos: cuenta, cursos, entregas e intentos de examen.</p>
        <div className="pr-acciones">
          <button className="btn sm" onClick={() => void descargarDatos()}>
            Descargar mis datos
          </button>
          <button className="btn ghost sm" onClick={() => navegarLegal("privacidad")}>
            Política de privacidad
          </button>
          <button className="btn ghost sm" onClick={() => navegarLegal("terminos")}>
            Términos
          </button>
        </div>
      </section>
      <button className="btn" onClick={() => void salir()}>
        Cerrar sesión
      </button>
    </div>
  );
}
