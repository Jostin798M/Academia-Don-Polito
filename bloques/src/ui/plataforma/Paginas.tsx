// Términos, privacidad, página no encontrada y pantallas de carga.
import { useEffect, useState, type ReactNode } from "react";
import { navegarCursos, routeAtom, useAtom } from "../state";
import { sesionAtom } from "./almacen";
import { Icon } from "../icons";

const CONTACTO = "josmocobos@espol.edu.ec";
const ACTUALIZADO = "5 de noviembre de 2026";

function Marco({ titulo, children }: { titulo: string; children: ReactNode }) {
  const sesion = useAtom(sesionAtom);
  return (
    <main className="lg-pagina">
      <article className="lg-hoja">
        <button className="btn ghost sm lg-volver" onClick={() => navegarCursos({ replace: false })}>
          <Icon.arrowLeft className="ico" /> {sesion.rol === "anonimo" ? "Volver a la entrada" : "Volver a mis cursos"}
        </button>
        <img className="lg-logo solo-claro" loading="lazy" decoding="async" src="/materia/marca/logo-color.webp" alt="Academia Don Polito" />
        <img className="lg-logo solo-oscuro" loading="lazy" decoding="async" src="/materia/marca/logo-blanco.webp" alt="Academia Don Polito" />
        <h1>{titulo}</h1>
        <p className="muted">Última actualización: {ACTUALIZADO}.</p>
        {children}
      </article>
    </main>
  );
}

export function Legal() {
  const route = useAtom(routeAtom);
  return route.legal === "privacidad" ? <Privacidad /> : <Terminos />;
}

function Terminos() {
  return (
    <Marco titulo="Términos y condiciones">
      <h2>1. Quién ofrece el servicio</h2>
      <p>Academia Don Polito, a cargo de Jostin Mora, ofrece esta plataforma para apoyar el aprendizaje de programación. No es un servicio oficial de ninguna universidad.</p>
      <h2>2. Acceso</h2>
      <p>Tu cuenta la crea el profesor o la obtienes con un formulario de registro compartido por el profesor. Al registrarte, usa tu correo institucional y tus datos reales, y no registres a otra persona. Cada correo tiene una sola cuenta. La cuenta es personal. Debes cambiar la contraseña temporal al primer ingreso, guardarla en secreto y avisar al profesor si crees que alguien más la conoce.</p>
      <h2>3. Parciales y dispositivos</h2>
      <p>El contenido se organiza por parciales y tu cuenta solo muestra los que tienes habilitados. El profesor indica las condiciones de cada uno. Registrarte en un formulario te inscribe en un curso, pero solo te da acceso a un parcial si ese formulario lo incluye.</p>
      <p>Puedes entrar desde varios dispositivos. El profesor ve cuáles ha usado tu cuenta y puede cerrar sus sesiones, por ejemplo si cree que la cuenta se está compartiendo.</p>
      <h2>4. Uso aceptable</h2>
      <ul>
        <li>No compartas tu cuenta ni entres en la de otra persona.</li>
        <li>No intentes eludir la seguridad, alterar notas o acceder a soluciones, pruebas ocultas o datos ajenos.</li>
        <li>Rinde tus evaluaciones con honestidad: las entregas deben ser trabajo propio y entendido por ti, también si usaste herramientas de inteligencia artificial.</li>
        <li>No uses la plataforma para ejecutar código dañino.</li>
      </ul>
      <h2>5. Contenido del curso</h2>
      <p>Los apuntes, ejercicios y exámenes pertenecen a sus autores y se entregan solo para tu estudio. No los copies, descargues por medios ajenos a la plataforma, fotografíes ni redistribuyas. Los apuntes protegidos llevan una marca de agua con tu correo.</p>
      <h2>6. Calificaciones</h2>
      <p>La corrección automática es una ayuda. La nota definitiva la confirma el profesor, que puede revisar el código y el registro de cada intento. Salir de la página durante un examen queda registrado, pero no se considera por sí solo una falta.</p>
      <h2>7. Disponibilidad</h2>
      <p>Procuramos que la plataforma funcione de forma continua, pero puede tener interrupciones. El profesor indicará cómo proceder si una falla afecta una evaluación.</p>
      <h2>8. Suspensión</h2>
      <p>El profesor puede suspender o eliminar una cuenta por incumplir estos términos o al terminar el curso.</p>
      <h2>9. Cambios y contacto</h2>
      <p>
        Avisaremos de los cambios importantes en la plataforma. Para consultas, escribe a <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>.
      </p>
    </Marco>
  );
}

function Privacidad() {
  return (
    <Marco titulo="Política de privacidad">
      <h2>1. Responsable</h2>
      <p>
        Jostin Mora, a cargo de Academia Don Polito, es responsable del tratamiento de tus datos. Contacto: <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>.
      </p>
      <h2>2. Qué datos tratamos</h2>
      <ul>
        <li>Identificación: nombre y correo, que escribes en un formulario de registro o entrega el profesor, y la fecha de registro. No comprobamos que el correo sea tuyo: si alguien lo usó sin tu permiso, escríbenos.</li>
        <li>Acceso: una derivación irreversible de tu contraseña, nunca su texto, e intentos fallidos. La contraseña temporal inicial se guarda cifrada y solo el profesor puede leerla, hasta que crees la tuya.</li>
        <li>Dispositivos: un historial con el navegador y sistema de cada dispositivo que usas, la fecha del primer y último uso y el número de accesos. No guardamos tu dirección IP. El profesor puede ver este historial, cerrar sesiones y quitar dispositivos. Se borra al eliminar tu cuenta, y lo incluye la copia de tus datos.</li>
        <li>Académicos: curso, parciales habilitados, código, entregas, notas, comentarios y avance.</li>
        <li>Comentarios: lo que envías desde la burbuja, junto con tu nombre, tu correo, la página en la que estabas y el navegador y sistema que usabas. Solo los lee el profesor y se borran al eliminar tu cuenta.</li>
        <li>Evaluaciones: respuestas, horas y registro del intento, incluido cuándo dejaste de ver la página.</li>
        <li>Apuntes que escribas: son privados y no se comparten con el profesor.</li>
      </ul>
      <h2>3. Para qué y con qué base</h2>
      <p>Usamos los datos solo para darte acceso, enseñar, evaluar y proteger la plataforma, como parte de la relación educativa y según lo que exige la Ley Orgánica de Protección de Datos Personales del Ecuador. No los vendemos ni los usamos para publicidad.</p>
      <h2>4. Quién los ve</h2>
      <p>Tu profesor ve tus datos de registro, tus dispositivos y lo académico de sus cursos. Los demás estudiantes no ven nada de esto. Solo compartimos datos con proveedores técnicos necesarios para operar la plataforma, o cuando lo exija la ley.</p>
      <h2>5. Almacenamiento</h2>
      <p>Las cuentas, cursos y entregas se guardan en Supabase y la plataforma se sirve desde Vercel, proveedores con servidores en Estados Unidos, por lo que tus datos se transfieren fuera de Ecuador. Las conexiones van cifradas. Tus apuntes y tu avance en la práctica se quedan en tu navegador.</p>
      <h2>6. Conservación</h2>
      <p>Conservamos los datos mientras dure el curso y el tiempo necesario para atender revisiones de notas, y luego los eliminamos o anonimizamos.</p>
      <h2>7. Seguridad</h2>
      <p>Aplicamos medidas como contraseñas derivadas con sal, límite de intentos, cierre de sesión por inactividad y restricciones de acceso por rol. Ninguna medida es absoluta; si detectamos una vulneración que te afecte, te avisaremos según lo que establece la ley.</p>
      <h2>8. Tus derechos</h2>
      <p>Puedes pedir acceso, rectificación, eliminación, oposición y portabilidad de tus datos. Desde Mi cuenta descargas una copia. Para lo demás, escribe al contacto indicado. También puedes acudir a la Superintendencia de Protección de Datos Personales.</p>
      <h2>9. Personas menores de edad</h2>
      <p>Si eres menor de edad, tu representante legal debe conocer y autorizar el uso de la plataforma.</p>
      <h2>10. Almacenamiento local</h2>
      <p>No usamos cookies de publicidad ni rastreo. Guardamos en tu navegador tu sesión y tus preferencias, como el tema.</p>
    </Marco>
  );
}

export function NoEncontrada() {
  return (
    <div className="nf vista">
      <img loading="lazy" decoding="async" src="/materia/marca/mascota.webp" alt="" />
      <p className="nf-codigo">404</p>
      <h1>Esta página no existe</h1>
      <p className="muted">O no tienes acceso a ella. Revisa la dirección o vuelve a tus cursos.</p>
      <button className="btn primary" onClick={() => navegarCursos()}>
        Ir a mis cursos
      </button>
    </div>
  );
}

// ---- Pantallas de carga con la estructura de la página ----

const Barra = ({ ancho = "100%", alto = 12 }: { ancho?: string; alto?: number }) => <span className="sk" style={{ width: ancho, height: alto }} />;

export function EsqueletoTablero() {
  return (
    <div className="pr-pagina tb" aria-busy="true" aria-label="Cargando">
      <div className="sk-hero">
        <Barra ancho="90px" />
        <Barra ancho="260px" alto={46} />
      </div>
      <Barra ancho="120px" alto={15} />
      <div className="tb-tarjetas sk-tarjetas">
        {[0, 1, 2].map((i) => (
          <div key={i} className="sk-tarjeta">
            <span className="sk sk-banda" />
            <Barra ancho="72%" alto={16} />
            <Barra ancho="46%" />
            <Barra ancho="60%" />
          </div>
        ))}
      </div>
    </div>
  );
}

const Marco2 = ({ children, clase = "" }: { children: ReactNode; clase?: string }) => (
  <div className={`pr-pagina pf ${clase}`} aria-busy="true" aria-label="Cargando">
    {children}
  </div>
);
const Titulo = ({ ancho = "220px" }: { ancho?: string }) => (
  <div className="sk-hero">
    <Barra ancho="90px" />
    <Barra ancho={ancho} alto={36} />
  </div>
);

/** Un apunte: portada, icono, título y párrafos con un bloque de código. */
export function EsqueletoApunte() {
  return (
    <div className="sk-nota" aria-busy="true" aria-label="Cargando">
      <span className="sk sk-portada" />
      <div className="sk-nota-cuerpo">
        <span className="sk sk-icono" />
        <Barra ancho="58%" alto={38} />
        <Barra />
        <Barra ancho="92%" />
        <Barra ancho="70%" />
        <Barra ancho="36%" alto={24} />
        <Barra ancho="88%" />
        <span className="sk sk-codigo" />
        <Barra ancho="76%" />
      </div>
    </div>
  );
}

/** Inicio del curso: mosaico de bloques de distinto tamaño. */
function EsqueletoInicio() {
  return (
    <Marco2>
      <Titulo ancho="300px" />
      <div className="sk-mosaico">
        <span className="sk sk-grande" />
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="sk sk-baldosa" />
        ))}
      </div>
    </Marco2>
  );
}

/** Anuncios: publicaciones una debajo de otra, con autor y texto. */
function EsqueletoAnuncios() {
  return (
    <Marco2>
      <Titulo ancho="170px" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="sk-anuncio">
          <span className="sk sk-avatar" />
          <div>
            <Barra ancho="38%" alto={15} />
            <Barra ancho="94%" />
            <Barra ancho="68%" />
          </div>
        </div>
      ))}
    </Marco2>
  );
}

/** Módulos: encabezados plegables con sus elementos. */
function EsqueletoModulos() {
  return (
    <Marco2>
      <Titulo ancho="170px" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="sk-modulo">
          <Barra ancho="44%" alto={18} />
          {[0, 1, 2].map((j) => (
            <div key={j} className="sk-renglon">
              <span className="sk sk-punto" />
              <Barra ancho={`${64 - j * 12}%`} />
            </div>
          ))}
        </div>
      ))}
    </Marco2>
  );
}

/** Tareas, exámenes y recursos: filas con estado a la derecha. */
function EsqueletoFilas() {
  return (
    <Marco2>
      <Titulo ancho="180px" />
      <div className="sk-filas">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="sk-fila">
            <span className="sk sk-punto" />
            <div>
              <Barra ancho={`${70 - i * 6}%`} alto={15} />
              <Barra ancho="34%" alto={10} />
            </div>
            <span className="sk sk-etiqueta" />
          </div>
        ))}
      </div>
    </Marco2>
  );
}

/** Calificaciones y estudiantes: una tabla. */
function EsqueletoTabla() {
  return (
    <Marco2>
      <Titulo ancho="210px" />
      <div className="sk-tabla">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={i === 0 ? "sk-cabecera" : undefined}>
            <Barra ancho="80%" />
            <Barra ancho="60%" />
            <Barra ancho="46%" />
            <Barra ancho="46%" />
          </div>
        ))}
      </div>
    </Marco2>
  );
}

/** Ruta: nodos alternados sobre un camino central. */
function EsqueletoRuta() {
  return (
    <Marco2>
      <Titulo ancho="150px" />
      <div className="sk-camino">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`sk sk-nodo ${i % 2 ? "der" : "izq"}`} />
        ))}
      </div>
    </Marco2>
  );
}

/** Práctica: enunciado a un lado y editor al otro. */
export function EsqueletoPractica() {
  return (
    <Marco2 clase="sk-practica">
      <div>
        <Barra ancho="60%" alto={30} />
        <Barra />
        <Barra ancho="88%" />
        <Barra ancho="52%" />
      </div>
      <span className="sk sk-editor" />
    </Marco2>
  );
}

/** Examen: preguntas numeradas con su espacio de respuesta. */
export function EsqueletoExamen() {
  return (
    <Marco2>
      <Titulo ancho="280px" />
      {[0, 1].map((i) => (
        <div key={i} className="sk-pregunta">
          <span className="sk sk-numero" />
          <div>
            <Barra ancho="84%" />
            <Barra ancho="56%" />
            <span className="sk sk-respuesta" />
          </div>
        </div>
      ))}
    </Marco2>
  );
}

/** La carga de cada sección del curso se parece a lo que va a aparecer. */
export function EsqueletoCurso({ seccion }: { seccion?: string }) {
  switch (seccion) {
    case "anuncios":
      return <EsqueletoAnuncios />;
    case "modulos":
      return <EsqueletoModulos />;
    case "ruta":
      return <EsqueletoRuta />;
    case "calificaciones":
    case "estudiantes":
      return <EsqueletoTabla />;
    case "tareas":
    case "examenes":
    case "ejercicios":
    case "recursos":
    case "clases":
      return <EsqueletoFilas />;
    default:
      return <EsqueletoInicio />;
  }
}

/** Mientras arranca la app. Espera un instante para no parpadear si la carga es inmediata. */
export function EsqueletoApp() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 180);
    return () => clearTimeout(t);
  }, []);
  if (!visible) return null;
  // Sin sesión lo que viene es la entrada, no los cursos.
  if (sesionAtom.get().rol === "anonimo") {
    return (
      <div className="sk-entrada" aria-busy="true" aria-label="Cargando">
        <div className="sk-entrada-tarjeta">
          <Barra ancho="190px" alto={58} />
          <Barra ancho="170px" alto={30} />
          <Barra ancho="60px" />
          <Barra alto={42} />
          <Barra ancho="80px" />
          <Barra alto={42} />
          <Barra alto={44} />
          <Barra ancho="150px" />
        </div>
      </div>
    );
  }
  return (
    <div className="sk-app" aria-busy="true" aria-label="Cargando">
      <aside className="sk-lateral">
        <Barra ancho="70%" alto={44} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Barra key={i} ancho={`${84 - i * 7}%`} alto={14} />
        ))}
      </aside>
      <EsqueletoTablero />
    </div>
  );
}
