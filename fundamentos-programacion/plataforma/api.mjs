// Servidor de cuentas y datos para probar con otras personas. Guarda todo en un archivo privado de esta computadora.
// Es un paso intermedio antes de Supabase: los endpoints se corresponden con lo que hará la base de datos.
import { createCipheriv, createDecipheriv, createHash, pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { promisify } from "node:util";
import { MATERIAS, materiaDe, parcialDeTema } from "./materias.mjs";
import { validarClave } from "../../bloques/src/ui/plataforma/reglasClave.ts";
import { estadoExamen, iniciarIntento, intentosDe, puedeVerCorrectas, puedeVerResultados, puntajePregunta, puntosExamen, resultadoIntento } from "../../bloques/src/ui/plataforma/examenes.ts";

const derivarBits = promisify(pbkdf2);
const ITERACIONES = 210_000;
const COOKIE = "adp_sesion";
const INACTIVIDAD_MS = 60 * 60_000;
const DURACION_MS = 12 * 3600_000;
const ESPERAS_MS = [30_000, 300_000, 1_800_000];
const FALLOS_POR_ESPERA = 5;
const FALLOS_POR_IP = 40;
const REGISTROS_POR_IP = 30;
const MAX_REGISTROS = 500;
const MAX_HISTORIAL = 50; // Dispositivos recordados por cuenta.
const VENTANA_IP_MS = 15 * 60_000;
const LIMITE_CUERPO = 8 * 1024 * 1024;
const CLAVE_DEMO = "demo1234";
const VACIO = () => ({ paralelos: [], tareas: [], entregas: [], examenes: [], intentos: [] });

const normalizar = (c) => String(c ?? "").trim().toLowerCase();
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const huellaToken = (t) => createHash("sha256").update(t).digest("hex");

async function derivar(clave, salHex) {
  return (await derivarBits(clave, Buffer.from(salHex, "hex"), ITERACIONES, 32, "sha256")).toString("hex");
}
async function nuevaHuella(clave) {
  const sal = randomBytes(16).toString("hex");
  return { sal, huella: await derivar(clave, sal) };
}
function iguales(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Sin caracteres que se confunden al dictarlos, y siempre con mayúscula, minúscula y número. */
export function generarClave() {
  const alfabeto = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const limite = 256 - (256 % alfabeto.length);
  for (;;) {
    let t = "";
    while (t.length < 12) for (const n of randomBytes(24)) if (n < limite && t.length < 12) t += alfabeto[n % alfabeto.length];
    if (/[a-z]/.test(t) && /[A-Z]/.test(t) && /\d/.test(t)) return `${t.slice(0, 4)}-${t.slice(4, 8)}-${t.slice(8)}`;
  }
}

/** «Chrome en Android»: lo justo para reconocer un dispositivo, sin guardar la dirección IP. */
export function etiquetaDispositivo(ua = "") {
  const so = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "Chromebook" : /Linux/.test(ua) ? "Linux" : "otro sistema";
  const nav = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /SamsungBrowser\//.test(ua) ? "Samsung Internet" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Navegador";
  return `${nav} en ${so}`;
}

class ErrorApi extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

/**
 * Sin `almacen`, los datos viven en memoria y en un archivo. Con `almacen` (la nube), cada pedido los lee de la base
 * dentro de una transacción y guarda solo lo que cambió: varias copias de la función nunca se pisan.
 */
export function crearApi({ archivo, llaveArchivo, llaveHex, cuentaInicial, pruebas = false, material, almacen, leerEjercicios }) {
  // El tema, la materia y el tipo (práctica o tarea) de cada ejercicio publicado, en todas las materias.
  let infoEjercicios;
  const infoEjercicio = (id) => {
    if (!infoEjercicios) {
      infoEjercicios = new Map();
      for (const m of Object.keys(MATERIAS)) {
        const todo = leerEjercicios?.(m) ?? {};
        for (const t of todo.temas ?? []) for (const e of t.ejercicios) infoEjercicios.set(e.id, { tema: t.tema, materia: m, practica: true });
        for (const t of todo.bancoTareas ?? []) for (const e of t.ejercicios) infoEjercicios.set(e.id, { tema: t.tema, materia: m, practica: false });
      }
    }
    return infoEjercicios.get(id);
  };
  const temaDeEjercicio = (id) => infoEjercicio(id)?.tema ?? 0;
  const inicial = () => ({ cuentas: {}, sesiones: {}, datos: VACIO(), temporales: {}, fallos: {}, apuntes: {}, formularios: [], historial: {}, comentarios: [] });
  let estado = inicial();
  if (!almacen && !pruebas && existsSync(archivo)) estado = { ...inicial(), ...JSON.parse(readFileSync(archivo, "utf8")) };
  const fallosIp = new Map();
  const registrosIp = new Map();

  // Las contraseñas temporales se guardan cifradas, con la llave en otro archivo.
  let llave;
  if (llaveHex) llave = Buffer.from(llaveHex, "hex");
  else if (pruebas) llave = randomBytes(32);
  else if (existsSync(llaveArchivo)) llave = Buffer.from(readFileSync(llaveArchivo, "utf8").trim(), "hex");
  else {
    llave = randomBytes(32);
    mkdirSync(dirname(llaveArchivo), { recursive: true });
    writeFileSync(llaveArchivo, llave.toString("hex"), { mode: 0o600 });
  }
  const cifrar = (texto) => {
    const iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", llave, iv);
    const datos = Buffer.concat([c.update(texto, "utf8"), c.final()]);
    return { iv: iv.toString("hex"), datos: datos.toString("hex"), tag: c.getAuthTag().toString("hex") };
  };
  const descifrar = (x) => {
    const d = createDecipheriv("aes-256-gcm", llave, Buffer.from(x.iv, "hex"));
    d.setAuthTag(Buffer.from(x.tag, "hex"));
    return Buffer.concat([d.update(Buffer.from(x.datos, "hex")), d.final()]).toString("utf8");
  };

  let pendiente = null;
  const escribirYa = () => {
    if (pruebas) return;
    clearTimeout(pendiente);
    pendiente = null;
    mkdirSync(dirname(archivo), { recursive: true });
    const tmp = `${archivo}.tmp`;
    writeFileSync(tmp, JSON.stringify(estado), { mode: 0o600 });
    renameSync(tmp, archivo);
    chmodSync(archivo, 0o600);
  };
  let sucio = false;
  const guardar = () => {
    if (almacen) sucio = true;
    else if (!pruebas && !pendiente) pendiente = setTimeout(escribirYa, 400);
  };
  const sembrarProfesor = () => {
    const c = cuentaInicial();
    if (c && !estado.cuentas[c.correo]) {
      estado.cuentas[c.correo] = c;
      guardar();
    }
  };
  if (!almacen) sembrarProfesor();
  if (!pruebas && !almacen) {
    for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { escribirYa(); process.exit(0); });
    process.on("exit", () => { if (pendiente) escribirYa(); });
  }

  // ---- Sesiones ----

  const leerCookie = (req) => new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`).exec(req.headers.cookie ?? "")?.[1];
  const esHttps = (req) => req.headers["x-forwarded-proto"] === "https";
  const ponerCookie = (req, res, token, maxAge) => {
    res.setHeader("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${esHttps(req) ? "; Secure" : ""}`);
  };
  /** El historial de dispositivos de cada cuenta: sobrevive al cierre de sesión y se borra con la cuenta. */
  const anotarDispositivo = (correo, id, etiqueta, ahora, acceso = false) => {
    const lista = (estado.historial[correo] ??= {});
    const d = (lista[id] ??= { etiqueta, primero: ahora, ultimo: ahora, accesos: 0 });
    d.etiqueta = etiqueta;
    d.ultimo = Math.max(d.ultimo, ahora);
    if (acceso) d.accesos++;
    const sobran = Object.entries(lista).sort(([, a], [, b]) => b.ultimo - a.ultimo).slice(MAX_HISTORIAL);
    for (const [k] of sobran) delete lista[k];
  };
  const historialDe = (correo) => Object.entries(estado.historial[correo] ?? {}).map(([id, d]) => ({ id, ...d })).sort((a, b) => b.ultimo - a.ultimo);
  // Las sesiones que ya estaban abiertas entran al historial al arrancar.
  for (const s of Object.values(estado.sesiones)) {
    if (s.correo && !estado.historial[s.correo]?.[s.dispositivo]) {
      anotarDispositivo(s.correo, s.dispositivo, s.etiqueta, s.inicio, true);
      anotarDispositivo(s.correo, s.dispositivo, s.etiqueta, s.actividad);
    }
  }
  const vigente = (s, ahora = Date.now()) => ahora - s.inicio <= DURACION_MS && ahora - s.actividad <= INACTIVIDAD_MS;
  const limpiarSesiones = () => {
    for (const [k, s] of Object.entries(estado.sesiones)) if (!vigente(s) || !estado.cuentas[s.correo]) delete estado.sesiones[k];
  };
  const sesionDe = (req, tocar = true) => {
    const token = leerCookie(req);
    if (!token) return null;
    const clave = huellaToken(token);
    const s = estado.sesiones[clave];
    if (!s || !vigente(s) || !estado.cuentas[s.correo]) {
      if (s) delete estado.sesiones[clave];
      return null;
    }
    // En la nube, escribir en cada pedido sería caro: basta con una vez por minuto.
    if (tocar && (!almacen || Date.now() - s.actividad > 60_000)) {
      s.actividad = Date.now();
      anotarDispositivo(s.correo, s.dispositivo, s.etiqueta, s.actividad);
      guardar();
    }
    return { ...s, clave, cuenta: estado.cuentas[s.correo] };
  };
  const vistaSesion = (s) => ({ rol: s.cuenta.rol, correo: s.correo, nombre: s.cuenta.nombre, debeCambiar: !!s.cuenta.debeCambiar, inicio: s.inicio, actividad: s.actividad });
  const exigir = (req, rol) => {
    const s = sesionDe(req);
    if (!s) throw new ErrorApi(401, "Tu sesión ya no es válida. Vuelve a entrar.");
    if (s.cuenta.debeCambiar) throw new ErrorApi(403, "Primero crea tu contraseña.");
    if (rol && s.cuenta.rol !== rol) throw new ErrorApi(403, "No tienes permiso para esto.");
    return s;
  };
  const cerrarSesionesDe = (correo, dispositivo) => {
    for (const [k, s] of Object.entries(estado.sesiones)) if (s.correo === correo && (!dispositivo || s.dispositivo === dispositivo)) delete estado.sesiones[k];
  };

  // ---- Intentos ----

  const ipDe = (req) => String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "").split(",").at(-1).trim(); // La última la añade el túnel; las anteriores las puede inventar quien llama.
  function comprobarIp(ip, ahora) {
    const f = fallosIp.get(ip);
    if (f && ahora - f.desde < VENTANA_IP_MS && f.veces >= FALLOS_POR_IP) throw new ErrorApi(429, "Demasiados intentos desde esta conexión. Espera unos minutos.");
    if (f && ahora - f.desde >= VENTANA_IP_MS) fallosIp.delete(ip);
  }
  function registrarFallo(correo, ip, ahora) {
    const f = estado.fallos[correo] ?? { veces: 0, hasta: 0 };
    f.veces++;
    if (f.veces % FALLOS_POR_ESPERA === 0) f.hasta = ahora + ESPERAS_MS[Math.min(ESPERAS_MS.length - 1, f.veces / FALLOS_POR_ESPERA - 1)];
    estado.fallos[correo] = f;
    const g = fallosIp.get(ip) ?? { veces: 0, desde: ahora };
    g.veces++;
    fallosIp.set(ip, g);
    guardar();
  }

  // ---- Cuentas ----

  function listarUsuarios(actual) {
    limpiarSesiones();
    return Object.values(estado.cuentas).map((c) => ({
      correo: c.correo,
      nombre: c.nombre,
      rol: c.rol,
      estado: c.debeCambiar ? "pendiente" : "activo",
      dispositivos: Object.entries(estado.sesiones)
        .filter(([, s]) => s.correo === c.correo)
        .map(([k, s]) => ({ id: s.dispositivo, etiqueta: s.etiqueta, inicio: s.inicio, actividad: s.actividad, actual: k === actual }))
        .sort((a, b) => b.actividad - a.actividad),
      historial: historialDe(c.correo),
    }));
  }
  async function crearCuenta(correo, nombre) {
    const clave = generarClave();
    estado.cuentas[correo] = { correo, nombre, rol: "estudiante", debeCambiar: true, ...(await nuevaHuella(clave)) };
    estado.temporales[correo] = cifrar(clave);
    cerrarSesionesDe(correo);
    delete estado.fallos[correo];
    return { correo, nombre, clave };
  }

  // ---- Datos: cada persona recibe solo lo suyo ----

  const moduloVisible = (m, ahora = Date.now()) => m.publicado && (!m.desde || new Date(m.desde).getTime() <= ahora);
  const parcialesDe = (p, correo) => new Set(p.estudiantes?.find((e) => e.correo === correo)?.parciales ?? []);
  const tieneParcial = (acceso, parcial) => !parcial || acceso.has(parcial);

  // ---- Lo que un estudiante recibe de un examen: nunca respuestas, pruebas ocultas ni el código de acceso ----

  const preguntaSinRespuestas = (p) => ({
    id: p.id,
    tipo: p.tipo,
    enunciado: p.enunciado,
    codigoDado: p.codigoDado,
    opciones: p.opciones?.map((o) => ({ id: o.id, texto: o.texto })),
    pares: p.pares?.map((x) => ({ izq: x.izq, der: "" })),
    codigo: p.codigo ? { inicial: p.codigo.inicial, casos: [] } : undefined,
  });
  /** Solo llegan las preguntas de sus propios intentos; con las respuestas, solo si ya puede verlas y no tiene uno abierto. */
  function examenParaEstudiante(e, correo, intentos) {
    const propios = intentosDe(intentos, e.id, correo);
    const correctas = !propios.some((i) => !i.enviado) && puedeVerCorrectas(e, correo, intentos);
    const suyas = new Set(propios.flatMap((i) => i.version.map((v) => v.preguntaId)));
    const { codigoAcceso, prorrogas, ...resto } = e;
    return {
      ...resto,
      requiereCodigo: !!codigoAcceso,
      puntosPublicos: puntosExamen(e),
      prorrogas: prorrogas?.[correo] ? { [correo]: prorrogas[correo] } : {},
      grupos: e.grupos.map((g) => ({
        ...g,
        preguntas: g.preguntas.filter((p) => suyas.has(p.id)).map((p) => (correctas ? { ...p, codigo: p.codigo ? { inicial: p.codigo.inicial, casos: [] } : undefined } : preguntaSinRespuestas(p))),
      })),
    };
  }
  /** La nota la calcula el servidor. Si aún no puede verla, tampoco llegan puntos ni comentarios. */
  function intentoParaEstudiante(e, i, correo, intentos) {
    if (!e || !i.enviado || !puedeVerResultados(e, correo, intentos)) {
      const { comentario, ...resto } = i;
      return { ...resto, manual: {}, codigo: {}, ajuste: 0 };
    }
    return { ...i, resultado: resultadoIntento(e, i), puntajes: Object.fromEntries(i.version.map((v) => [v.preguntaId, puntajePregunta(e, i, v)])) };
  }

  function datosPara(s) {
    const d = { ...VACIO(), ...estado.datos };
    if (s.cuenta.rol === "profesor") return d;
    const propios = d.paralelos.filter((p) => p.estudiantes?.some((e) => e.correo === s.correo));
    const porId = new Map(propios.map((p) => [p.id, p]));
    const accesoEn = (id) => parcialesDe(porId.get(id), s.correo);
    // Una tarea se ve si tiene todas los temas de sus ejercicios.
    const tareas = d.tareas.filter((t) => {
      const p = porId.get(t.paraleloId);
      if (!p || !t.publicada || t.oculta || p.seccionesOcultas?.includes("tareas")) return false;
      const acceso = accesoEn(t.paraleloId);
      return (t.ejercicios ?? []).every((id) => !temaDeEjercicio(id) || acceso.has(parcialDeTema(p, temaDeEjercicio(id))));
    });
    const idsTareas = new Set(tareas.map((t) => t.id));
    const examenes = d.examenes.filter((e) => porId.has(e.paraleloId) && e.publicado && !e.oculto && !porId.get(e.paraleloId).seccionesOcultas?.includes("examenes") && tieneParcial(accesoEn(e.paraleloId), e.parcial));
    const idsExamenes = new Set(examenes.map((e) => e.id));
    return {
      // Sin la lista de compañeros: un estudiante no necesita sus correos.
      paralelos: propios.map((p) => {
        const acceso = parcialesDe(p, s.correo);
        return {
          ...p,
          estudiantes: p.estudiantes.filter((e) => e.correo === s.correo),
          // De un módulo no comprado solo llega su nombre; de uno sin publicar, nada.
          // Lo oculto no llega; un módulo tampoco enlaza a una tarea oculta.
          recursos: p.seccionesOcultas?.includes("recursos") ? [] : (p.recursos ?? []).filter((r) => !r.oculto),
          pizarras: p.seccionesOcultas?.includes("pizarras") ? [] : (p.pizarras ?? []),
          modulos: (p.modulos ?? []).filter((m) => moduloVisible(m)).map((m) => (tieneParcial(acceso, m.parcial) ? { ...m, items: m.items.filter((i) => (i.tipo !== "tarea" || !i.ref || idsTareas.has(i.ref)) && (i.tipo !== "examen" || !i.ref || idsExamenes.has(i.ref))) } : { ...m, items: [], bloqueado: true })),
          temas: Object.fromEntries(Object.entries(p.temas ?? {}).filter(([u]) => acceso.has(parcialDeTema(p, Number(u))))),
        };
      }),
      tareas,
      entregas: d.entregas.filter((e) => e.correo === s.correo && idsTareas.has(e.tareaId)),
      examenes: examenes.map((e) => examenParaEstudiante(e, s.correo, d.intentos)),
      intentos: d.intentos.filter((i) => i.correo === s.correo && idsExamenes.has(i.examenId)).map((i) => intentoParaEstudiante(examenes.find((e) => e.id === i.examenId), i, s.correo, d.intentos)),
      // Si cambia, la app vuelve a pedir el material.
      permitidas: propios.map((p) => `${p.id}:${[...parcialesDe(p, s.correo)].sort()}:${JSON.stringify(p.parcialTemas ?? {})}:${p.seccionesOcultas ?? ""}:${p.pdfsOcultos ?? ""}`).join("|") + `|${tareas.flatMap((t) => t.ejercicios ?? []).sort()}`,
    };
  }

  /** Lo que una sesión puede ver del material de una materia: todo, nada o sus temas. */
  function accesoMaterial(req, materiaId = "fp") {
    const s = sesionDe(req, false);
    if (!s || s.cuenta.debeCambiar) return { temas: new Set(), bloqueadas: new Map() };
    if (s.cuenta.rol === "profesor") return { todo: true };
    const temas = new Set();
    const temasPdf = new Set();
    const bloqueadas = new Map();
    const cursos = (estado.datos.paralelos ?? []).filter((p) => !p.archivado && materiaDe(p).id === materiaId && p.estudiantes?.some((e) => e.correo === s.correo));
    for (let u = 1; u <= (MATERIAS[materiaId] ?? MATERIAS.fp).temas; u++) {
      for (const p of cursos) {
        const parcial = parcialDeTema(p, u);
        if (!parcialesDe(p, s.correo).has(parcial)) {
          bloqueadas.set(u, parcial);
          continue;
        }
        // Comprada no basta: el tema debe estar publicada y su sección, visible.
        const desde = p.temas?.[u];
        if (desde && new Date(desde).getTime() <= Date.now()) {
          if (!p.seccionesOcultas?.includes("ejercicios")) temas.add(u);
          if (!p.seccionesOcultas?.includes("recursos")) temasPdf.add(u);
        }
      }
    }
    for (const u of temas) bloqueadas.delete(u);
    // Lo que el profesor enlazó en un módulo visible y comprado se puede abrir aunque su tema siga oculta.
    const ejerciciosModulo = new Set();
    const pdfsModulo = new Set();
    for (const p of cursos) {
      const acceso = parcialesDe(p, s.correo);
      for (const m of p.modulos ?? []) {
        if (!moduloVisible(m) || !tieneParcial(acceso, m.parcial)) continue;
        for (const i of m.items ?? []) {
          if (i.tipo === "ejercicio" && i.ref) ejerciciosModulo.add(i.ref);
          if (i.tipo === "pdf" && i.archivo) pdfsModulo.add(i.archivo);
        }
      }
    }
    // De las tareas, solo los enunciados que el profesor ya le asignó.
    // Un PDF sale de la lista solo si en todos sus cursos está oculto, o lo está su sección de Recursos.
    const pdfOculto = (archivo) => cursos.length > 0 && cursos.every((p) => p.seccionesOcultas?.includes("recursos") || p.pdfsOcultos?.includes(archivo));
    // En la ruta, un tema con módulo solo se abre si su módulo está visible.
    const temaDeModulo = (m) => Number(/^Tema (\d+)\b/.exec(m.titulo ?? "")?.[1] ?? 0);
    const rutaOculta = new Set(
      [...temas].filter((u) =>
        cursos.every((p) => {
          const propios = (p.modulos ?? []).filter((m) => temaDeModulo(m) === u);
          return propios.length > 0 && !propios.some((m) => moduloVisible(m));
        }),
      ),
    );
    return { temas, temasPdf, ejerciciosModulo, pdfsModulo, bloqueadas, rutaOculta, pdfOculto, tareas: new Set(datosPara(s).tareas.flatMap((t) => t.ejercicios ?? [])) };
  }

  // Guardar algo nunca le cambia su lugar en la lista.
  const reemplazar = (lista, item, igual = (x) => x.id === item.id) => (lista.some(igual) ? lista.map((x) => (igual(x) ? item : x)) : [...lista, item]);
  const conId = (x) => {
    if (!x || typeof x !== "object" || !x.id) throw new ErrorApi(400, "Datos inválidos.");
    return x;
  };
  const vencido = (i, ahora) => !!i.vence && ahora > new Date(i.vence);
  /** Igual que fusionarAvance en examenes.ts: el estudiante solo cambia sus respuestas, nunca notas ni vencimiento. */
  function fusionarAvance(guardado, avance, ahora = new Date()) {
    if (guardado.enviado) return guardado;
    const conocidos = new Set((guardado.eventos ?? []).map((e) => `${e.tipo}|${e.t}|${e.pregunta ?? ""}`));
    const nuevos = (avance.eventos ?? []).filter((e) => !conocidos.has(`${e.tipo}|${e.t}|${e.pregunta ?? ""}`));
    const fusion = { ...guardado, respuestas: vencido(guardado, ahora) ? guardado.respuestas : avance.respuestas, marcadas: avance.marcadas, posicion: avance.posicion, eventos: [...(guardado.eventos ?? []), ...nuevos] };
    if (!avance.enviado) return fusion;
    const momento = guardado.vence && new Date(avance.enviado) > new Date(guardado.vence) ? guardado.vence : avance.enviado;
    return { ...fusion, enviado: momento, autoenviado: avance.autoenviado };
  }

  const operaciones = {
    guardarParalelo: { rol: "profesor", f: (d, p) => void (d.paralelos = reemplazar(d.paralelos, conId(p))) },
    guardarTarea: { rol: "profesor", f: (d, t) => void (d.tareas = reemplazar(d.tareas, conId(t))) },
    borrarTarea: { rol: "profesor", f: (d, { id }) => { d.tareas = d.tareas.filter((x) => x.id !== id); d.entregas = d.entregas.filter((x) => x.tareaId !== id); } },
    guardarExamen: { rol: "profesor", f: (d, e) => void (d.examenes = reemplazar(d.examenes, conId(e))) },
    borrarExamen: { rol: "profesor", f: (d, { id }) => { d.examenes = d.examenes.filter((x) => x.id !== id); d.intentos = d.intentos.filter((x) => x.examenId !== id); } },
    // Las pizarras cambian de una en una: nunca reescriben el curso con una copia vieja.
    agregarPizarra: {
      rol: "profesor",
      f: (d, { paraleloId, id, titulo }) => {
        d.paralelos = d.paralelos.map((p) => (p.id !== paraleloId || p.pizarras?.some((z) => z.id === id) ? p : { ...p, pizarras: [...(p.pizarras ?? []), { id, titulo: String(titulo ?? "").slice(0, 200) }] }));
      },
    },
    quitarPizarra: {
      rol: "profesor",
      f: (d, { paraleloId, id }) => {
        d.paralelos = d.paralelos.map((p) => (p.id !== paraleloId ? p : { ...p, pizarras: (p.pizarras ?? []).filter((z) => z.id !== id) }));
      },
    },
    tituloPizarra: {
      rol: "profesor",
      f: (d, { paraleloId, id, titulo }) => {
        d.paralelos = d.paralelos.map((p) => (p.id !== paraleloId ? p : { ...p, pizarras: (p.pizarras ?? []).map((z) => (z.id === id ? { ...z, titulo: String(titulo ?? "").slice(0, 200) } : z)) }));
      },
    },
    // Solo cambia la referencia de cada apunte: nunca reescribe el curso con una copia vieja.
    referenciasApuntes: {
      rol: "profesor",
      f: (d, { paraleloId, cambios }) => {
        d.paralelos = d.paralelos.map((p) => (p.id !== paraleloId ? p : {
          ...p,
          modulos: (p.modulos ?? []).map((m) => ({ ...m, items: m.items.map((i) => (cambios?.[i.id] ? { ...i, paginaId: cambios[i.id].paginaId, paginaTitulo: cambios[i.id].paginaTitulo } : i)) })),
        }));
      },
    },
    guardarEntrega: {
      f: (d, e, s) => {
        const misma = (x) => x.tareaId === e.tareaId && x.ejercicioId === e.ejercicioId && x.correo === e.correo;
        if (s.cuenta.rol !== "profesor") {
          if (e.correo !== s.correo) throw new ErrorApi(403, "No puedes entregar por otra persona.");
          if (!datosPara(s).tareas.some((t) => t.id === e.tareaId)) throw new ErrorApi(403, "Esa tarea no es de tus cursos.");
          // La nota y el comentario son del profesor.
          const previa = d.entregas.find(misma);
          e = { ...e, nota: previa?.nota, comentario: previa?.comentario };
        }
        d.entregas = reemplazar(d.entregas, e, misma);
      },
    },
    guardarIntento: {
      f: (d, i, s) => {
        conId(i);
        if (s.cuenta.rol !== "profesor") {
          // Un intento de estudiante solo lo crea el servidor, en /examen/iniciar.
          throw new ErrorApi(403, "No puedes cambiar este intento.");
        }
        d.intentos = reemplazar(d.intentos, i);
      },
    },
    guardarAvance: {
      f: (d, i, s) => {
        conId(i);
        const guardado = d.intentos.find((x) => x.id === i.id);
        if (!guardado || (s.cuenta.rol !== "profesor" && guardado.correo !== s.correo)) throw new ErrorApi(403, "No puedes cambiar este intento.");
        const fusion = fusionarAvance(guardado, i);
        d.intentos = reemplazar(d.intentos, fusion);
        if (s.cuenta.rol === "profesor") return fusion;
        return intentoParaEstudiante(d.examenes.find((e) => e.id === fusion.examenId), fusion, s.correo, d.intentos);
      },
    },
  };

  // ---- Rutas ----

  /** Enlace y horario de la clase de un formulario. El enlace se muestra en una página pública: solo https. */
  function claseDeFormulario(c) {
    const texto = String(c?.url ?? "").trim();
    if (!texto) return null;
    let url;
    try {
      url = new URL(texto);
    } catch {
      throw new ErrorApi(400, "Escribe un enlace completo que empiece con https://");
    }
    if (url.protocol !== "https:") throw new ErrorApi(400, "Escribe un enlace completo que empiece con https://");
    return { url: url.href, horario: String(c.horario ?? "").trim().slice(0, 120) };
  }
  /** Lecturas posibles de un número escrito por el estudiante: coma decimal, fracción (3/8) o porcentaje («12,5 %» vale 12,5 y 0,125). */
  const leerNumeros = (t) => {
    const x = String(t ?? "").trim().replace(/\s+/g, "").replace(",", ".");
    const fraccion = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(x);
    if (fraccion) return Number(fraccion[2]) === 0 ? [] : [Number(fraccion[1]) / Number(fraccion[2])];
    if (/%$/.test(x)) {
      const n = Number(x.slice(0, -1));
      return x.length > 1 && Number.isFinite(n) ? [n, n / 100] : [];
    }
    return x === "" || !Number.isFinite(Number(x)) ? [] : [Number(x)];
  };
  /** Un caso numérico acepta el valor dentro de su tolerancia (absoluta); uno de opción, solo la opción correcta. */
  const respuestaCorrecta = (tipo, caso, dada) => {
    if (tipo === "opcion") return dada !== undefined && dada !== null && String(dada) === String(caso.correcta);
    // Algunos casos admiten otro valor válido: por ejemplo, un cuartil calculado con otra regla de interpolación.
    const validos = [caso.valor, ...(Array.isArray(caso.otros) ? caso.otros : [])].map(Number).filter(Number.isFinite);
    if (!validos.length) return false;
    const leidos = leerNumeros(dada);
    return validos.some((v) => {
      const tol = Number(caso.tolerancia ?? Math.max(Math.abs(v) * 0.005, 0.0005));
      return leidos.some((n) => Math.abs(n - v) <= tol + 1e-12);
    });
  };
  const normalizarSalida = (t) => String(t ?? "").split("\n").map((l) => l.trimEnd()).join("\n").trimEnd();
  const soloParciales = (v) => (Array.isArray(v) ? v.filter((x) => x === "p1" || x === "p2") : []);
  function formularioAbierto(token) {
    const f = estado.formularios.find((x) => x.id === token);
    const paralelo = f && estado.datos.paralelos.find((p) => p.id === f.paraleloId && !p.archivado);
    if (!f || !f.activo || !paralelo) throw new ErrorApi(404, "Este formulario no está disponible.");
    return { f, paralelo };
  }

  const rutas = {
    "GET /sesion": async (req) => {
      const s = sesionDe(req, new URL(req.url, "http://x").searchParams.has("activo"));
      return { sesion: s ? vistaSesion(s) : null, configurado: Object.values(estado.cuentas).some((c) => c.rol === "profesor") };
    },
    "POST /entrar": async (req, res, b) => {
      const ahora = Date.now();
      const ip = ipDe(req);
      comprobarIp(ip, ahora);
      const correo = normalizar(b.correo);
      const espera = (estado.fallos[correo]?.hasta ?? 0) - ahora;
      if (espera > 0) {
        const seg = Math.ceil(espera / 1000);
        throw new ErrorApi(429, `Demasiados intentos. Espera ${seg < 120 ? `${seg} segundos` : `${Math.ceil(seg / 60)} minutos`}.`);
      }
      const cuenta = estado.cuentas[correo];
      // Se deriva aunque el correo no exista, para no revelar por el tiempo de respuesta si tiene cuenta.
      const huella = await derivar(String(b.clave ?? ""), cuenta?.sal ?? "00".repeat(16));
      if (!cuenta || !iguales(huella, cuenta.huella)) {
        registrarFallo(correo, ip, ahora);
        throw new ErrorApi(400, "Correo o contraseña incorrectos.");
      }
      delete estado.fallos[correo];
      const dispositivo = /^[\w-]{8,64}$/.test(b.dispositivo ?? "") ? b.dispositivo : randomBytes(8).toString("hex");
      cerrarSesionesDe(correo, dispositivo);
      const token = randomBytes(32).toString("hex");
      const etiqueta = etiquetaDispositivo(req.headers["user-agent"]);
      estado.sesiones[huellaToken(token)] = { correo, dispositivo, etiqueta, inicio: ahora, actividad: ahora };
      anotarDispositivo(correo, dispositivo, etiqueta, ahora, true);
      guardar();
      ponerCookie(req, res, token, DURACION_MS / 1000);
      return { sesion: vistaSesion({ correo, cuenta, inicio: ahora, actividad: ahora }) };
    },
    "POST /salir": async (req, res) => {
      const token = leerCookie(req);
      if (token) delete estado.sesiones[huellaToken(token)];
      guardar();
      ponerCookie(req, res, "", 0);
      return {};
    },
    "POST /clave": async (req, _res, b) => {
      const s = sesionDe(req);
      if (!s) throw new ErrorApi(401, "Tu sesión ya no es válida. Vuelve a entrar.");
      if (!iguales(await derivar(String(b.actual ?? ""), s.cuenta.sal), s.cuenta.huella)) throw new ErrorApi(400, "La contraseña actual no es correcta.");
      const nueva = String(b.nueva ?? "");
      const problema = validarClave(nueva, s.correo);
      if (problema) throw new ErrorApi(400, problema);
      if (b.actual === nueva) throw new ErrorApi(400, "La contraseña nueva debe ser distinta de la actual.");
      estado.cuentas[s.correo] = { ...s.cuenta, ...(await nuevaHuella(nueva)), debeCambiar: false };
      delete estado.temporales[s.correo];
      // Por seguridad, los demás dispositivos tienen que volver a entrar.
      for (const [k, x] of Object.entries(estado.sesiones)) if (x.correo === s.correo && k !== s.clave) delete estado.sesiones[k];
      guardar();
      return { sesion: vistaSesion({ ...s, cuenta: estado.cuentas[s.correo] }) };
    },
    "POST /nombre": async (req, _res, b) => {
      const s = exigir(req);
      const nombre = String(b.nombre ?? "").trim().slice(0, 120);
      if (!nombre) throw new ErrorApi(400, "Escribe un nombre.");
      estado.cuentas[s.correo] = { ...s.cuenta, nombre };
      guardar();
      return { sesion: vistaSesion({ ...s, cuenta: estado.cuentas[s.correo] }) };
    },
    "GET /mis-dispositivos": async (req) => {
      const s = exigir(req);
      return { dispositivos: historialDe(s.correo).map(({ etiqueta, primero, ultimo, accesos }) => ({ etiqueta, primero, ultimo, accesos })) };
    },
    "POST /dispositivos/cerrar-propio": async (req) => {
      const s = exigir(req);
      cerrarSesionesDe(s.correo);
      guardar();
      return {};
    },

    // ---- Formularios de registro ----
    "GET /formularios": async (req) => {
      exigir(req, "profesor");
      return { formularios: estado.formularios };
    },
    "POST /formularios": async (req, _res, b) => {
      exigir(req, "profesor");
      if (!estado.datos.paralelos.some((p) => p.id === b.paraleloId && !p.archivado)) throw new ErrorApi(400, "Elige un curso activo.");
      const titulo = String(b.titulo ?? "").trim().slice(0, 120);
      if (!titulo) throw new ErrorApi(400, "Escribe un título.");
      const f = { id: randomBytes(16).toString("hex"), titulo, paraleloId: b.paraleloId, parciales: soloParciales(b.parciales), clase: claseDeFormulario(b.clase), activo: true, creado: Date.now(), registros: [] };
      estado.formularios.push(f);
      guardar();
      return { formulario: f };
    },
    "POST /formularios/actualizar": async (req, _res, b) => {
      exigir(req, "profesor");
      const f = estado.formularios.find((x) => x.id === b.id);
      if (!f) throw new ErrorApi(404, "No encontrado.");
      if (b.paraleloId !== undefined) {
        if (!estado.datos.paralelos.some((p) => p.id === b.paraleloId && !p.archivado)) throw new ErrorApi(400, "Elige un curso activo.");
        f.paraleloId = b.paraleloId;
      }
      if (b.clase !== undefined) f.clase = claseDeFormulario(b.clase);
      if (typeof b.activo === "boolean") f.activo = b.activo;
      if (Array.isArray(b.parciales)) f.parciales = soloParciales(b.parciales);
      guardar();
      return {};
    },
    "POST /formularios/eliminar": async (req, _res, b) => {
      exigir(req, "profesor");
      estado.formularios = estado.formularios.filter((x) => x.id !== b.id);
      guardar();
      return {};
    },
    // Público: solo dice qué formulario es, y únicamente si sigue abierto.
    "GET /registro": async (req) => {
      const { paralelo, f } = formularioAbierto(new URL(req.url, "http://x").searchParams.get("token"));
      // El enlace de la clase solo se entrega a quien se registra.
      return { titulo: f.titulo, curso: `${paralelo.materia ?? "Curso"} · ${paralelo.nombre} · ${paralelo.periodo}`, clase: f.clase ? { horario: f.clase.horario } : null };
    },
    "POST /registro": async (req, _res, b) => {
      const ahora = Date.now();
      const ip = ipDe(req);
      const cuenta = registrosIp.get(ip);
      if (cuenta && ahora - cuenta.desde < VENTANA_IP_MS && cuenta.veces >= REGISTROS_POR_IP) throw new ErrorApi(429, "Demasiados registros desde esta conexión. Espera unos minutos.");
      if (!cuenta || ahora - cuenta.desde >= VENTANA_IP_MS) registrosIp.set(ip, { veces: 1, desde: ahora });
      else cuenta.veces++;
      const { paralelo, f } = formularioAbierto(b.token);
      if (f.registros.length >= MAX_REGISTROS) throw new ErrorApi(409, "Este formulario ya alcanzó su límite. Pídele ayuda a tu profesor.");
      const nombre = String(b.nombre ?? "").trim().slice(0, 120);
      const correo = normalizar(b.correo);
      if (!nombre) throw new ErrorApi(400, "Escribe tu nombre.");
      if (!CORREO.test(correo)) throw new ErrorApi(400, "Escribe un correo válido.");
      if (estado.cuentas[correo]) throw new ErrorApi(409, "Este correo ya está registrado. Inicia sesión o pídele ayuda a tu profesor.");
      // Se reserva antes de calcular la contraseña: dos envíos a la vez no crean dos cuentas.
      estado.cuentas[correo] = { correo, nombre, rol: "estudiante", debeCambiar: true, sal: "00", huella: "" };
      let credencial;
      try {
        credencial = await crearCuenta(correo, nombre);
      } catch (e) {
        delete estado.cuentas[correo];
        throw e;
      }
      if (!paralelo.estudiantes.some((e) => e.correo === correo)) paralelo.estudiantes.push({ correo, nombre, parciales: [...f.parciales] });
      f.registros.push({ correo, nombre, fecha: new Date(ahora).toISOString() });
      guardar();
      return { ...credencial, clase: f.clase ?? null };
    },

    // ---- Comentarios de los estudiantes ----
    "POST /feedback": async (req, _res, b) => {
      const s = exigir(req);
      const ahora = Date.now();
      if (estado.comentarios.filter((c) => c.correo === s.correo && ahora - new Date(c.fecha).getTime() < 3_600_000).length >= 10) throw new ErrorApi(429, "Ya enviaste varios comentarios en la última hora. Inténtalo más tarde.");
      const mensaje = String(b.mensaje ?? "").trim().slice(0, 2000);
      if (!mensaje) throw new ErrorApi(400, "Escribe tu comentario.");
      const pagina = String(b.pagina ?? "");
      estado.comentarios.unshift({
        id: randomBytes(12).toString("hex"),
        correo: s.correo,
        nombre: s.cuenta.nombre,
        tipo: ["error", "duda", "idea", "otro"].includes(b.tipo) ? b.tipo : "otro",
        mensaje,
        // Solo direcciones internas: el profesor abre este enlace desde su sesión.
        pagina: /^#\/[\w\-/.?=&%]*$/.test(pagina) ? pagina.slice(0, 200) : "#/",
        titulo: String(b.titulo ?? "").slice(0, 120),
        dispositivo: etiquetaDispositivo(req.headers["user-agent"]),
        fecha: new Date(ahora).toISOString(),
        estado: "nuevo",
      });
      guardar();
      return {};
    },
    "GET /feedback": async (req) => {
      exigir(req, "profesor");
      return { comentarios: estado.comentarios };
    },
    "POST /feedback/actualizar": async (req, _res, b) => {
      exigir(req, "profesor");
      const c = estado.comentarios.find((x) => x.id === b.id);
      if (!c) throw new ErrorApi(404, "No encontrado.");
      if (["nuevo", "leido", "resuelto"].includes(b.estado)) c.estado = b.estado;
      guardar();
      return {};
    },
    "POST /feedback/eliminar": async (req, _res, b) => {
      exigir(req, "profesor");
      estado.comentarios = estado.comentarios.filter((x) => x.id !== b.id);
      guardar();
      return {};
    },

    "GET /usuarios": async (req) => {
      const s = exigir(req, "profesor");
      return { usuarios: listarUsuarios(s.clave) };
    },
    "POST /usuarios": async (req, _res, b) => {
      const s = exigir(req, "profesor");
      const creadas = [];
      let existentes = 0;
      let omitidos = 0;
      for (const e of Array.isArray(b.lista) ? b.lista.slice(0, 500) : []) {
        const correo = normalizar(e.correo);
        if (!CORREO.test(correo)) continue;
        const actual = estado.cuentas[correo];
        if (actual?.rol === "profesor") omitidos++;
        else if (actual) existentes++;
        else creadas.push(await crearCuenta(correo, String(e.nombre ?? correo).trim().slice(0, 120)));
      }
      guardar();
      return { creadas, existentes, omitidos, usuarios: listarUsuarios(s.clave) };
    },
    "POST /usuarios/credenciales": async (req, _res, b) => {
      exigir(req, "profesor");
      const salida = [];
      for (const c of Array.isArray(b.correos) ? b.correos : []) {
        const correo = normalizar(c);
        const cuenta = estado.cuentas[correo];
        const t = estado.temporales[correo];
        if (cuenta?.debeCambiar && t) salida.push({ correo, nombre: cuenta.nombre, clave: descifrar(t) });
      }
      return { credenciales: salida };
    },
    "POST /usuarios/restablecer": async (req, _res, b) => {
      const s = exigir(req, "profesor");
      const correo = normalizar(b.correo);
      if (estado.cuentas[correo]?.rol === "profesor") throw new ErrorApi(400, "La cuenta del profesor se cambia desde Mi cuenta.");
      if (!CORREO.test(correo)) throw new ErrorApi(400, "Correo inválido.");
      const credencial = await crearCuenta(correo, String(estado.cuentas[correo]?.nombre ?? b.nombre ?? correo).slice(0, 120));
      guardar();
      return { credencial, usuarios: listarUsuarios(s.clave) };
    },
    "POST /usuarios/eliminar": async (req, _res, b) => {
      const s = exigir(req, "profesor");
      const correo = normalizar(b.correo);
      if (estado.cuentas[correo]?.rol !== "estudiante") throw new ErrorApi(400, "Esa cuenta no se puede eliminar.");
      delete estado.cuentas[correo];
      delete estado.temporales[correo];
      delete estado.fallos[correo];
      delete estado.historial[correo];
      estado.comentarios = estado.comentarios.filter((c) => c.correo !== correo);
      cerrarSesionesDe(correo);
      estado.datos.paralelos = estado.datos.paralelos.map((p) => ({ ...p, estudiantes: p.estudiantes.filter((e) => e.correo !== correo) }));
      estado.formularios = estado.formularios.map((f) => ({ ...f, registros: f.registros.filter((r) => r.correo !== correo) }));
      guardar();
      return { usuarios: listarUsuarios(s.clave) };
    },
    "POST /usuarios/desconectar": async (req, _res, b) => {
      const s = exigir(req, "profesor");
      for (const [k, x] of Object.entries(estado.sesiones)) if (x.correo === normalizar(b.correo) && (!b.dispositivo || x.dispositivo === b.dispositivo) && k !== s.clave) delete estado.sesiones[k];
      guardar();
      return { usuarios: listarUsuarios(s.clave) };
    },
    "POST /usuarios/dispositivo/olvidar": async (req, _res, b) => {
      const s = exigir(req, "profesor");
      const correo = normalizar(b.correo);
      if (Object.values(estado.sesiones).some((x) => x.correo === correo && x.dispositivo === b.dispositivo)) throw new ErrorApi(400, "Primero cierra la sesión de ese dispositivo.");
      if (estado.historial[correo]) delete estado.historial[correo][b.dispositivo];
      guardar();
      return { usuarios: listarUsuarios(s.clave) };
    },
    "GET /enlace": async (req) => {
      exigir(req, "profesor");
      // La dirección pública, para que las credenciales copiadas sirvan aunque el profesor entre por localhost.
      try {
        const r = await fetch("http://127.0.0.1:4040/api/tunnels", { signal: AbortSignal.timeout(600) });
        const { tunnels } = await r.json();
        return { enlace: tunnels.find((t) => t.proto === "https")?.public_url ?? null };
      } catch {
        return { enlace: null };
      }
    },

    "GET /material": async (req) => {
      exigir(req, "profesor");
      return material();
    },
    "POST /apuntes": async (req, _res, b) => {
      exigir(req, "profesor");
      if (typeof b.paginaId !== "string" || !Array.isArray(b.registros)) throw new ErrorApi(400, "Datos inválidos.");
      estado.apuntes[b.paginaId] = b.registros;
      estado.marcasApuntes = { ...estado.marcasApuntes, [b.paginaId]: Number(b.marca) || Date.now() };
      // De qué versión del material sale el apunte: permite actualizarlo desde cualquier navegador del profesor.
      if (typeof b.version === "string") estado.versionesApuntes = { ...estado.versionesApuntes, [b.paginaId]: b.version };
      guardar();
      return {};
    },
    "GET /apuntes": async (req) => {
      exigir(req, "profesor");
      return { apuntes: Object.fromEntries(Object.keys(estado.apuntes).map((id) => [id, estado.marcasApuntes?.[id] ?? 0])), versiones: estado.versionesApuntes ?? {} };
    },
    // El apunte solo sale si el módulo está publicado y la persona tiene su parcial.
    "GET /apunte": async (req) => {
      const s = exigir(req);
      const q = new URL(req.url, "http://x").searchParams;
      const p = (estado.datos.paralelos ?? []).find((x) => x.id === q.get("curso"));
      const profesor = s.cuenta.rol === "profesor";
      if (!p || (!profesor && !p.estudiantes?.some((e) => e.correo === s.correo))) throw new ErrorApi(404, "No encontrado.");
      // Las pizarras son del curso: las ve todo su estudiante, salvo que la sección esté oculta.
      const idPizarra = q.get("pizarra");
      if (idPizarra) {
        if (!p.pizarras?.some((z) => z.id === idPizarra) || (!profesor && p.seccionesOcultas?.includes("pizarras"))) throw new ErrorApi(404, "No encontrado.");
        const registros = estado.apuntes[idPizarra];
        if (!registros) throw new ErrorApi(409, "Esta pizarra aún no está disponible.");
        return { registros, marca: estado.marcasApuntes?.[idPizarra] ?? 0 };
      }
      const m = (p.modulos ?? []).find((x) => x.items?.some((i) => i.id === q.get("item")));
      const item = m?.items.find((i) => i.id === q.get("item"));
      if (!item || item.tipo !== "apunte") throw new ErrorApi(404, "No encontrado.");
      if (!profesor && (!moduloVisible(m) || !tieneParcial(parcialesDe(p, s.correo), m.parcial))) throw new ErrorApi(403, "Este apunte no está incluido en tus parciales.");
      const registros = estado.apuntes[item.paginaId];
      if (!registros) throw new ErrorApi(409, "Este apunte aún no está disponible.");
      return { registros };
    },
    "GET /datos": async (req) => datosPara(exigir(req)),
    "GET /intento": async (req) => {
      const s = exigir(req);
      const id = new URL(req.url, "http://x").searchParams.get("id");
      const i = estado.datos.intentos.find((x) => x.id === id);
      if (!i || (s.cuenta.rol !== "profesor" && i.correo !== s.correo)) return { intento: null };
      if (s.cuenta.rol === "profesor") return { intento: i };
      return { intento: intentoParaEstudiante(estado.datos.examenes.find((e) => e.id === i.examenId), i, s.correo, estado.datos.intentos) };
    },
    // El servidor decide si se puede empezar: fechas, intentos y código de acceso no dependen del navegador.
    "POST /examen/iniciar": async (req, _res, b) => {
      const s = exigir(req, "estudiante");
      if (!datosPara(s).examenes.some((e) => e.id === b.examenId)) throw new ErrorApi(404, "No encontrado.");
      const e = estado.datos.examenes.find((x) => x.id === b.examenId);
      const intentos = estado.datos.intentos;
      const situacion = estadoExamen(e, s.correo, intentos);
      if (situacion === "en_curso") return {};
      if (situacion !== "disponible") throw new ErrorApi(409, "Este examen no está disponible ahora.");
      if (e.codigoAcceso) {
        const clave = `examen:${e.id}:${s.correo}`;
        const f = estado.fallos[clave] ?? { veces: 0 };
        if (f.veces >= 10) throw new ErrorApi(429, "Demasiados intentos con el código. Pídele ayuda a tu profesor.");
        if (String(b.codigo ?? "").trim() !== e.codigoAcceso) {
          estado.fallos[clave] = { veces: f.veces + 1 };
          guardar();
          throw new ErrorApi(400, "El código de acceso no es correcto.");
        }
        delete estado.fallos[clave];
      }
      intentos.push(iniciarIntento(e, s.correo, intentos, randomBytes(12).toString("hex")));
      guardar();
      return {};
    },
    // La salida esperada no viaja al navegador del estudiante: aquí solo se dice si coincide.
    "POST /comprobar": async (req, _res, b) => {
      exigir(req);
      const info = infoEjercicio(String(b.id ?? ""));
      if (!info) throw new ErrorApi(404, "No encontrado.");
      const acceso = accesoMaterial(req, info.materia);
      const todo = leerEjercicios(info.materia);
      const tema = [...todo.temas, ...(todo.bancoTareas ?? [])].find((u) => u.ejercicios.some((e) => e.id === b.id));
      const ejercicio = tema?.ejercicios.find((e) => e.id === b.id);
      if (!ejercicio) throw new ErrorApi(404, "No encontrado.");
      const permitido = acceso.todo || acceso.ejerciciosModulo?.has(b.id) || acceso.tareas?.has(b.id) || (info.practica && acceso.temas?.has(tema.tema));
      if (!permitido) throw new ErrorApi(403, "Este ejercicio no está disponible para ti.");
      // Respuesta numérica o de opción: la respuesta correcta nunca sale del servidor.
      if (ejercicio.tipo === "numerica" || ejercicio.tipo === "opcion") {
        const respuestas = Array.isArray(b.respuestas) ? b.respuestas : [];
        return { casos: ejercicio.casos.map((c, i) => ({ bien: respuestaCorrecta(ejercicio.tipo, c, respuestas[i]) })) };
      }
      const salidas = Array.isArray(b.salidas) ? b.salidas : [];
      return { casos: ejercicio.casos.map((c, i) => ({ bien: normalizarSalida(salidas[i]) === normalizarSalida(c.esperada) })) };
    },
    "POST /demo": async (req, _res, b) => {
      const s = exigir(req, "profesor");
      if (pruebas && b.accion === "cargar") {
        estado.datos = { ...VACIO(), ...b.datos };
        for (const e of estado.datos.paralelos.flatMap((p) => p.estudiantes)) {
          if (!estado.cuentas[e.correo]) estado.cuentas[e.correo] = { correo: e.correo, nombre: e.nombre, rol: "estudiante", ...(await nuevaHuella(CLAVE_DEMO)) };
        }
      } else if (b.accion === "importar") {
        // Primer uso: lo que el profesor ya tenía en su navegador pasa al servidor, solo si este está vacío.
        if (estado.datos.paralelos.length === 0) estado.datos = { ...VACIO(), ...b.datos };
      } else throw new ErrorApi(400, "Acción desconocida.");
      guardar();
      return { usuarios: listarUsuarios(s.clave) };
    },
  };

  if (pruebas) {
    Object.assign(rutas, {
      "POST /_pruebas/reiniciar": async () => {
        estado = inicial();
        fallosIp.clear();
        sembrarProfesor();
        return {};
      },
      "POST /_pruebas/clave": async (_req, _res, b) => {
        const correo = normalizar(b.correo);
        estado.cuentas[correo] = { correo, nombre: estado.cuentas[correo]?.nombre ?? b.nombre ?? correo, rol: "estudiante", ...(await nuevaHuella(b.clave)) };
        delete estado.temporales[correo];
        return {};
      },
      "POST /_pruebas/caducar": async (_req, _res, b) => {
        for (const s of Object.values(estado.sesiones)) if (s.correo === normalizar(b.correo)) s.actividad = Date.now() - 2 * INACTIVIDAD_MS;
        return {};
      },
      "POST /_pruebas/limpiar-fallos": async () => {
        estado.fallos = {};
        return {};
      },
      "GET /_pruebas/estado": async () => estado,
      "POST /_pruebas/datos": async (_req, _res, b) => {
        estado.datos = b;
        return {};
      },
    });
  }

  async function cuerpoCrudo(req) {
    if (req.cuerpoListo) return req.cuerpoListo;
    const trozos = [];
    let total = 0;
    for await (const t of req) {
      total += t.length;
      if (total > LIMITE_CUERPO) throw new ErrorApi(413, "Demasiados datos.");
      trozos.push(t);
    }
    return Buffer.concat(trozos);
  }
  async function leerCuerpo(req) {
    const crudo = await cuerpoCrudo(req);
    try {
      return crudo.length ? JSON.parse(crudo.toString("utf8")) : {};
    } catch {
      throw new ErrorApi(400, "Datos inválidos.");
    }
  }

  async function manejar(req, res) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    try {
      const ruta = new URL(req.url, "http://x").pathname.replace(/^\/api/, "");
      // Otra página no puede enviar pedidos con la sesión de quien la visita.
      if (req.method !== "GET") {
        const origen = req.headers.origin;
        const anfitrion = req.headers["x-forwarded-host"] ?? req.headers.host;
        if (origen && new URL(origen).host !== anfitrion) throw new ErrorApi(403, "Origen no permitido.");
        if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) throw new ErrorApi(415, "Se esperaba JSON.");
      }
      const op = /^\/datos\/(\w+)$/.exec(ruta)?.[1];
      let salida;
      if (req.method === "POST" && op && Object.hasOwn(operaciones, op)) {
        const s = exigir(req, operaciones[op].rol);
        const cuerpo = await leerCuerpo(req);
        estado.datos = { ...VACIO(), ...estado.datos };
        salida = (await operaciones[op].f(estado.datos, cuerpo, s)) ?? {};
        guardar();
      } else {
        const manejador = rutas[`${req.method} ${ruta}`];
        if (!manejador) throw new ErrorApi(404, "No encontrado.");
        salida = await manejador(req, res, req.method === "POST" ? await leerCuerpo(req) : {});
      }
      res.end(JSON.stringify(salida));
    } catch (e) {
      const estadoHttp = e instanceof ErrorApi ? e.estado : 500;
      if (estadoHttp === 500) console.error(e);
      res.statusCode = estadoHttp;
      res.end(JSON.stringify({ error: e instanceof ErrorApi ? e.message : "Error del servidor." }));
    }
  }

  // ---- Nube: cada pedido, en su turno y con los datos al día ----

  let cola = Promise.resolve();
  async function ejecutar(req, res, fn) {
    // El cuerpo se lee antes del turno: una conexión lenta no debe detener a los demás.
    if (req.method !== "GET" && req.method !== "HEAD") {
      try {
        req.cuerpoListo = await cuerpoCrudo(req);
      } catch (e) {
        res.statusCode = e.estado ?? 400;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        return res.end(JSON.stringify({ error: e.message }));
      }
    }
    // Se responde después de guardar: si guardar falla, nadie recibe un «listo» falso.
    const terminarDeVerdad = res.end.bind(res);
    let salida = [];
    let avisar;
    const respondido = new Promise((ok) => (avisar = ok));
    res.end = (...a) => {
      salida = a;
      avisar();
      return res;
    };
    const conApuntes = /^\/api\/apuntes?$/.test(new URL(req.url, "http://x").pathname);
    try {
      await almacen.transaccion({ conApuntes }, async (filas) => {
        estado = { ...inicial(), ...filas };
        const antes = Object.fromEntries(Object.entries(estado).map(([k, v]) => [k, JSON.stringify(v)]));
        sucio = false;
        await fn();
        await respondido;
        if (!sucio) return {};
        const cambios = {};
        for (const [k, v] of Object.entries(estado)) {
          if (k === "apuntes" && !conApuntes) continue;
          const texto = JSON.stringify(v);
          if (texto !== antes[k]) cambios[k] = texto;
        }
        return cambios;
      });
    } catch (e) {
      console.error(e);
      res.statusCode = 500;
      for (const h of ["Set-Cookie", "Content-Encoding", "Vary"]) res.removeHeader(h);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      salida = [JSON.stringify({ error: "Error del servidor." })];
    }
    res.end = terminarDeVerdad;
    terminarDeVerdad(...salida);
  }
  const conEstado = (req, res, fn) => {
    if (!almacen) return fn();
    const turno = cola.then(() => ejecutar(req, res, fn));
    cola = turno.catch(() => {});
    return turno;
  };

  return { manejar, conEstado, accesoMaterial, esProfesor: (req) => { const s = sesionDe(req, false); return !!s && s.cuenta.rol === "profesor" && !s.cuenta.debeCambiar; } };
}
