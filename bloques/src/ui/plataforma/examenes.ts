// Reglas de los exámenes, sin interfaz. El comportamiento sigue al de los exámenes de Canvas LMS según su
// documentación pública: tiempo, intentos, política de nota, versiones, prórrogas y registro de eventos.
// Las preguntas de código con pruebas ocultas son un añadido propio.

export type TipoPregunta = "opcion" | "vf" | "multiple" | "corta" | "numerica" | "emparejar" | "ensayo" | "codigo" | "texto";

export interface Opcion {
  id: string;
  texto: string;
  correcta?: boolean;
}

export interface CasoOculto {
  entradas: string[];
  esperada: string;
}

export interface Pregunta {
  id: string;
  tipo: TipoPregunta;
  enunciado: string;
  /** Código que acompaña al enunciado, por ejemplo en «¿qué imprime?». */
  codigoDado?: string;
  opciones?: Opcion[];
  aceptadas?: string[];
  numerica?: { modo: "exacta"; valor: number; margen: number } | { modo: "rango"; desde: number; hasta: number };
  pares?: { izq: string; der: string }[];
  distractores?: string[];
  codigo?: { inicial?: string; llamadas?: string; casos: CasoOculto[]; prohibir?: string[]; sinUsar?: string[]; exige?: string[]; solucion?: string };
  comentarioCorrecto?: string;
  comentarioIncorrecto?: string;
  unidad?: number;
  tema?: number;
}

/** Grupo: cada estudiante recibe `elegir` preguntas al azar, cada una con los mismos puntos. */
export interface Grupo {
  id: string;
  titulo: string;
  elegir: number;
  puntos: number;
  preguntas: Pregunta[];
}

export interface Prorroga {
  minutos?: number;
  intentos?: number;
  cierra?: string;
}

export interface Examen {
  /** Solo en la copia del estudiante: el código y las preguntas no salen del servidor. */
  requiereCodigo?: boolean;
  puntosPublicos?: number;
  id: string;
  paraleloId: string;
  /** Parcial al que pertenece. Sin parcial, lo ve todo el curso. */
  parcial?: "p1" | "p2";
  /** Los estudiantes no lo ven; se conservan sus intentos. */
  oculto?: boolean;
  titulo: string;
  instrucciones: string;
  tipo: "calificado" | "practica";
  publicado: boolean;
  abre?: string;
  entrega?: string;
  cierra?: string;
  /** Límite en minutos; sin valor, no hay límite. */
  minutos?: number;
  /** -1: ilimitados. */
  intentos: number;
  politica: "mejor" | "ultimo";
  mezclarOpciones: boolean;
  unaALaVez: boolean;
  sinRetroceder: boolean;
  codigoAcceso?: string;
  compromiso?: string;
  /** Resultados: siempre, nunca o solo tras agotar los intentos. */
  resultados: "siempre" | "nunca" | "tras_ultimo";
  verCorrectas: boolean;
  correctasDesde?: string;
  grupos: Grupo[];
  prorrogas: Record<string, Prorroga>;
}

export interface EventoIntento {
  tipo: "inicio" | "respuesta" | "marca" | "salio" | "volvio" | "envio" | "autoenvio";
  t: string;
  pregunta?: string;
}

export interface PreguntaVersion {
  preguntaId: string;
  grupoId: string;
  puntos: number;
  opciones?: string[];
  derechas?: string[];
}

export interface CalificacionManual {
  puntos?: number;
  comentario?: string;
}

export interface Intento {
  id: string;
  examenId: string;
  correo: string;
  numero: number;
  inicio: string;
  /** Momento en que el intento se envía solo; null si no vence. */
  vence: string | null;
  version: PreguntaVersion[];
  respuestas: Record<string, unknown>;
  marcadas: string[];
  posicion: number;
  enviado?: string;
  autoenviado?: boolean;
  eventos: EventoIntento[];
  manual: Record<string, CalificacionManual>;
  /** Resultado de las pruebas ocultas, calculado desde la cuenta del profesor. */
  codigo: Record<string, { aprobados: number; total: number; detalle?: string }>;
  /** Puntos que el profesor suma o resta al total. */
  ajuste: number;
  comentario?: string;
  /** Calculados por el servidor para el estudiante, que no recibe las respuestas. */
  resultado?: ResultadoIntento;
  puntajes?: Record<string, PuntajePregunta>;
}

// ---- Azar reproducible: el mismo estudiante recibe la misma versión aunque recargue ----

function generador(semilla: string) {
  let h = 1779033703 ^ semilla.length;
  for (let i = 0; i < semilla.length; i++) {
    h = Math.imul(h ^ semilla.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mezclar<T>(lista: T[], azar: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function construirVersion(ex: Examen, semilla: string): PreguntaVersion[] {
  const azar = generador(semilla);
  const version: PreguntaVersion[] = [];
  for (const g of ex.grupos) {
    const elegidas = g.elegir >= g.preguntas.length ? g.preguntas : mezclar(g.preguntas, azar).slice(0, g.elegir);
    for (const p of elegidas) {
      const v: PreguntaVersion = { preguntaId: p.id, grupoId: g.id, puntos: p.tipo === "texto" ? 0 : g.puntos };
      if (p.opciones) {
        const ids = p.opciones.map((o) => o.id);
        v.opciones = ex.mezclarOpciones && p.tipo !== "vf" ? mezclar(ids, azar) : ids;
      }
      if (p.pares) v.derechas = mezclar([...new Set([...p.pares.map((x) => x.der), ...(p.distractores ?? [])])], azar);
      version.push(v);
    }
  }
  return version;
}

export const puntosExamen = (ex: Examen) =>
  ex.puntosPublicos ?? ex.grupos.reduce((a, g) => a + g.puntos * Math.min(g.elegir, g.preguntas.filter((p) => p.tipo !== "texto").length), 0);

export function buscarPregunta(ex: Examen, id: string): Pregunta | undefined {
  for (const g of ex.grupos) {
    const p = g.preguntas.find((x) => x.id === id);
    if (p) return p;
  }
  return undefined;
}

// ---- Lo único que recibe el estudiante mientras rinde ----

export interface PreguntaPublica {
  id: string;
  tipo: TipoPregunta;
  enunciado: string;
  codigoDado?: string;
  puntos: number;
  opciones?: { id: string; texto: string }[];
  izquierdas?: string[];
  derechas?: string[];
  inicial?: string;
}

/** Quita respuestas, casos ocultos y comentarios. La pantalla del estudiante solo usa este resultado. */
export function preguntaPublica(p: Pregunta, v: PreguntaVersion): PreguntaPublica {
  const porId = new Map((p.opciones ?? []).map((o) => [o.id, o.texto]));
  return {
    id: p.id,
    tipo: p.tipo,
    enunciado: p.enunciado,
    codigoDado: p.codigoDado,
    puntos: v.puntos,
    opciones: v.opciones?.map((id) => ({ id, texto: porId.get(id) ?? "" })),
    izquierdas: p.pares?.map((x) => x.izq),
    derechas: v.derechas,
    inicial: p.codigo?.inicial,
  };
}

// ---- Corrección ----

const normalizarTexto = (t: string) => t.trim().replace(/\s+/g, " ").toLowerCase();
const numero = (x: unknown) => (typeof x === "string" && x.trim() !== "" ? Number(x.trim().replace(",", ".")) : typeof x === "number" ? x : NaN);

/** Fracción de 0 a 1, o null si la corrige una persona. */
export function fraccionPregunta(p: Pregunta, r: unknown): number | null {
  switch (p.tipo) {
    case "texto":
      return 0;
    case "ensayo":
    case "codigo":
      return null;
    case "opcion":
    case "vf":
      return p.opciones?.find((o) => o.id === r)?.correcta ? 1 : 0;
    case "multiple": {
      // Cada correcta marcada suma su parte y cada incorrecta marcada resta lo mismo, sin bajar de cero.
      const marcadas = new Set(Array.isArray(r) ? (r as string[]) : []);
      const correctas = (p.opciones ?? []).filter((o) => o.correcta);
      if (!correctas.length) return 0;
      let aciertos = 0;
      for (const o of p.opciones ?? []) if (marcadas.has(o.id)) aciertos += o.correcta ? 1 : -1;
      return Math.max(0, aciertos / correctas.length);
    }
    case "corta":
      return typeof r === "string" && (p.aceptadas ?? []).some((a) => normalizarTexto(a) === normalizarTexto(r)) ? 1 : 0;
    case "numerica": {
      const n = numero(r);
      if (!Number.isFinite(n) || !p.numerica) return 0;
      if (p.numerica.modo === "exacta") return Math.abs(n - p.numerica.valor) <= p.numerica.margen + 1e-9 ? 1 : 0;
      return n >= p.numerica.desde && n <= p.numerica.hasta ? 1 : 0;
    }
    case "emparejar": {
      const pares = p.pares ?? [];
      if (!pares.length || !r || typeof r !== "object") return 0;
      const dadas = r as Record<string, string>;
      return pares.filter((x) => dadas[x.izq] === x.der).length / pares.length;
    }
  }
}

export interface PuntajePregunta {
  puntos: number | null;
  maximo: number;
}

export function puntajePregunta(ex: Examen, it: Intento, v: PreguntaVersion): PuntajePregunta {
  const calculado = it.puntajes?.[v.preguntaId];
  if (calculado) return calculado;
  const maximo = v.puntos;
  const manual = it.manual[v.preguntaId]?.puntos;
  if (manual != null) return { puntos: manual, maximo };
  const p = buscarPregunta(ex, v.preguntaId);
  if (!p) return { puntos: 0, maximo };
  if (p.tipo === "codigo") {
    const c = it.codigo[v.preguntaId];
    const r = it.respuestas[v.preguntaId];
    if (typeof r !== "string" || !r.trim()) return { puntos: 0, maximo };
    return { puntos: c ? (c.total ? (c.aprobados / c.total) * maximo : 0) : null, maximo };
  }
  if (p.tipo === "ensayo") {
    const r = it.respuestas[v.preguntaId];
    return { puntos: typeof r === "string" && r.trim() ? null : 0, maximo };
  }
  return { puntos: (fraccionPregunta(p, it.respuestas[v.preguntaId]) ?? 0) * maximo, maximo };
}

export interface ResultadoIntento {
  nota: number;
  maximo: number;
  porRevisar: number;
}

const redondear = (n: number) => Math.round(n * 100) / 100;

export function resultadoIntento(ex: Examen, it: Intento): ResultadoIntento {
  if (it.resultado) return it.resultado;
  let nota = it.ajuste;
  let maximo = 0;
  let porRevisar = 0;
  for (const v of it.version) {
    const r = puntajePregunta(ex, it, v);
    maximo += r.maximo;
    if (r.puntos === null) porRevisar++;
    else nota += r.puntos;
  }
  return { nota: redondear(Math.max(0, nota)), maximo: redondear(maximo), porRevisar };
}

export function intentosDe(lista: Intento[], examenId: string, correo: string) {
  return lista.filter((i) => i.examenId === examenId && i.correo === correo).sort((a, b) => a.numero - b.numero);
}

/** Nota que cuenta: la más alta o la del último intento enviado. */
export function notaExamen(ex: Examen, lista: Intento[], correo: string): (ResultadoIntento & { intento: Intento }) | null {
  const enviados = intentosDe(lista, ex.id, correo).filter((i) => i.enviado);
  if (!enviados.length) return null;
  const resultados = enviados.map((intento) => ({ ...resultadoIntento(ex, intento), intento }));
  if (ex.politica === "ultimo") return resultados[resultados.length - 1];
  return resultados.reduce((a, b) => (b.nota > a.nota ? b : a));
}

// ---- Tiempo y disponibilidad ----

export const cierreDe = (ex: Examen, correo: string) => ex.prorrogas[correo]?.cierra ?? ex.cierra;
export const intentosPermitidos = (ex: Examen, correo: string) => (ex.intentos < 0 ? Infinity : ex.intentos + (ex.prorrogas[correo]?.intentos ?? 0));

/** El intento vence al acabar el tiempo o al cerrar el examen, lo que ocurra primero. */
export function calcularVence(ex: Examen, correo: string, inicio: Date): string | null {
  const limites: number[] = [];
  if (ex.minutos) limites.push(inicio.getTime() + (ex.minutos + (ex.prorrogas[correo]?.minutos ?? 0)) * 60_000);
  const cierre = cierreDe(ex, correo);
  if (cierre) limites.push(new Date(cierre).getTime());
  return limites.length ? new Date(Math.min(...limites)).toISOString() : null;
}

export const vencido = (it: Intento, ahora = new Date()) => !it.enviado && !!it.vence && ahora >= new Date(it.vence);

export type EstadoExamen = "borrador" | "programado" | "disponible" | "en_curso" | "agotado" | "cerrado";

export function estadoExamen(ex: Examen, correo: string, lista: Intento[], ahora = new Date()): EstadoExamen {
  if (!ex.publicado) return "borrador";
  const propios = intentosDe(lista, ex.id, correo);
  if (propios.some((i) => !i.enviado && !vencido(i, ahora))) return "en_curso";
  if (ex.abre && ahora < new Date(ex.abre)) return "programado";
  const cierre = cierreDe(ex, correo);
  if (cierre && ahora >= new Date(cierre)) return "cerrado";
  return propios.length >= intentosPermitidos(ex, correo) ? "agotado" : "disponible";
}

export function iniciarIntento(ex: Examen, correo: string, lista: Intento[], id: string, ahora = new Date()): Intento {
  const numero = intentosDe(lista, ex.id, correo).length + 1;
  return {
    id,
    examenId: ex.id,
    correo,
    numero,
    inicio: ahora.toISOString(),
    vence: calcularVence(ex, correo, ahora),
    version: construirVersion(ex, `${ex.id}|${correo}|${numero}`),
    respuestas: {},
    marcadas: [],
    posicion: 0,
    eventos: [{ tipo: "inicio", t: ahora.toISOString() }],
    manual: {},
    codigo: {},
    ajuste: 0,
  };
}

/** Con el tiempo vencido ya no se aceptan cambios: esto protege de una pestaña que siguió abierta. */
export function responder(it: Intento, preguntaId: string, valor: unknown, ahora = new Date()): Intento {
  if (it.enviado || vencido(it, ahora)) return it;
  return { ...it, respuestas: { ...it.respuestas, [preguntaId]: valor }, eventos: [...it.eventos, { tipo: "respuesta", t: ahora.toISOString(), pregunta: preguntaId }] };
}

export function enviarIntento(it: Intento, auto: boolean, ahora = new Date()): Intento {
  if (it.enviado) return it;
  const momento = auto && it.vence ? it.vence : ahora.toISOString();
  return { ...it, enviado: momento, autoenviado: auto, eventos: [...it.eventos, { tipo: auto ? "autoenvio" : "envio", t: momento }] };
}

/**
 * Lo que un estudiante puede cambiar de su intento. El vencimiento, las notas y los comentarios
 * siempre salen de lo guardado: una pestaña vieja no borra una prórroga ni una calificación,
 * y con el tiempo vencido ya no se aceptan respuestas nuevas.
 */
export function fusionarAvance(guardado: Intento, avance: Intento, ahora = new Date()): Intento {
  if (guardado.enviado) return guardado;
  const fueraDeTiempo = vencido(guardado, ahora);
  const conocidos = new Set(guardado.eventos.map((e) => `${e.tipo}|${e.t}|${e.pregunta ?? ""}`));
  const nuevos = avance.eventos.filter((e) => !conocidos.has(`${e.tipo}|${e.t}|${e.pregunta ?? ""}`));
  const fusion: Intento = {
    ...guardado,
    respuestas: fueraDeTiempo ? guardado.respuestas : avance.respuestas,
    marcadas: avance.marcadas,
    posicion: avance.posicion,
    eventos: [...guardado.eventos, ...nuevos],
  };
  if (!avance.enviado) return fusion;
  // El envío se registra con la hora de vencimiento si llegó tarde.
  const momento = guardado.vence && new Date(avance.enviado) > new Date(guardado.vence) ? guardado.vence : avance.enviado;
  return { ...fusion, enviado: momento, autoenviado: avance.autoenviado };
}

const respondida = (r: unknown) => {
  if (r == null || r === "") return false;
  if (Array.isArray(r)) return r.length > 0;
  if (typeof r === "object") return Object.keys(r).length > 0;
  return typeof r !== "string" || r.trim() !== "";
};

export const sinResponder = (it: Intento, ex: Examen) =>
  it.version.filter((v) => buscarPregunta(ex, v.preguntaId)?.tipo !== "texto" && !respondida(it.respuestas[v.preguntaId])).map((v) => v.preguntaId);

// ---- Qué puede ver el estudiante al terminar ----

export function puedeVerResultados(ex: Examen, correo: string, lista: Intento[]): boolean {
  if (ex.resultados === "nunca") return false;
  if (ex.resultados === "siempre") return true;
  return intentosDe(lista, ex.id, correo).filter((i) => i.enviado).length >= intentosPermitidos(ex, correo);
}

export function puedeVerCorrectas(ex: Examen, correo: string, lista: Intento[], ahora = new Date()): boolean {
  if (!ex.verCorrectas || !puedeVerResultados(ex, correo, lista)) return false;
  return !ex.correctasDesde || ahora >= new Date(ex.correctasDesde);
}

// ---- Validación y estadísticas ----

export function problemasExamen(ex: Examen): string[] {
  const p: string[] = [];
  if (!ex.titulo.trim()) p.push("Falta el título.");
  if (!ex.grupos.some((g) => g.preguntas.length)) p.push("Agrega al menos una pregunta.");
  if (ex.abre && ex.cierra && new Date(ex.cierra) <= new Date(ex.abre)) p.push("El cierre debe ser posterior a la apertura.");
  if (ex.minutos != null && !(ex.minutos > 0)) p.push("El tiempo debe ser mayor que cero.");
  if (ex.sinRetroceder && !ex.unaALaVez) p.push("«Sin retroceder» requiere mostrar una pregunta a la vez.");
  for (const g of ex.grupos) {
    if (g.elegir > g.preguntas.length) p.push(`«${g.titulo}» pide ${g.elegir} preguntas y solo tiene ${g.preguntas.length}.`);
    for (const q of g.preguntas) {
      if ((q.tipo === "opcion" || q.tipo === "vf") && q.opciones?.filter((o) => o.correcta).length !== 1) p.push(`Una pregunta de «${g.titulo}» necesita exactamente una respuesta correcta: ${q.enunciado.slice(0, 40)}`);
      if (q.tipo === "multiple" && !q.opciones?.some((o) => o.correcta)) p.push(`Una pregunta de «${g.titulo}» no tiene respuestas correctas: ${q.enunciado.slice(0, 40)}`);
      if (q.tipo === "corta" && !q.aceptadas?.length) p.push(`Una pregunta de «${g.titulo}» no tiene respuestas aceptadas: ${q.enunciado.slice(0, 40)}`);
      if (q.tipo === "codigo" && !q.codigo?.casos.length) p.push(`Una pregunta de código de «${g.titulo}» no tiene casos de prueba: ${q.enunciado.slice(0, 40)}`);
    }
  }
  return p;
}

export interface EstadisticaPregunta {
  pregunta: Pregunta;
  respuestas: number;
  promedio: number;
  maximo: number;
  distribucion?: { texto: string; veces: number; correcta: boolean }[];
}

export function estadisticas(ex: Examen, lista: Intento[]) {
  // Solo el intento que cuenta de cada persona.
  const personas = [...new Set(lista.filter((i) => i.examenId === ex.id && i.enviado).map((i) => i.correo))];
  const contados = personas.map((c) => notaExamen(ex, lista, c)!.intento);
  const notas = contados.map((i) => resultadoIntento(ex, i).nota).sort((a, b) => a - b);
  const preguntas: EstadisticaPregunta[] = [];
  for (const g of ex.grupos) {
    for (const p of g.preguntas) {
      if (p.tipo === "texto") continue;
      const conEsta = contados.filter((i) => i.version.some((v) => v.preguntaId === p.id));
      let suma = 0;
      for (const i of conEsta) suma += puntajePregunta(ex, i, i.version.find((v) => v.preguntaId === p.id)!).puntos ?? 0;
      preguntas.push({
        pregunta: p,
        respuestas: conEsta.length,
        promedio: conEsta.length ? redondear(suma / conEsta.length) : 0,
        maximo: g.puntos,
        distribucion: p.opciones?.map((o) => ({
          texto: o.texto,
          correcta: !!o.correcta,
          veces: conEsta.filter((i) => {
            const r = i.respuestas[p.id];
            return Array.isArray(r) ? r.includes(o.id) : r === o.id;
          }).length,
        })),
      });
    }
  }
  const mitad = Math.floor(notas.length / 2);
  return {
    personas: personas.length,
    promedio: notas.length ? redondear(notas.reduce((a, b) => a + b, 0) / notas.length) : 0,
    mediana: notas.length ? (notas.length % 2 ? notas[mitad] : redondear((notas[mitad - 1] + notas[mitad]) / 2)) : 0,
    alta: notas.at(-1) ?? 0,
    baja: notas[0] ?? 0,
    preguntas,
  };
}

export const examenNuevo = (id: string, paraleloId: string): Examen => ({
  id,
  paraleloId,
  parcial: "p1",
  titulo: "",
  instrucciones: "",
  tipo: "calificado",
  publicado: false,
  intentos: 1,
  politica: "mejor",
  mezclarOpciones: true,
  unaALaVez: false,
  sinRetroceder: false,
  resultados: "tras_ultimo",
  verCorrectas: false,
  grupos: [],
  prorrogas: {},
});
