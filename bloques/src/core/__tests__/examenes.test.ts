import { describe, expect, it } from "vitest";
import {
  calcularVence,
  construirVersion,
  enviarIntento,
  estadisticas,
  estadoExamen,
  examenNuevo,
  fusionarAvance,
  fraccionPregunta,
  iniciarIntento,
  notaExamen,
  preguntaPublica,
  problemasExamen,
  puedeVerCorrectas,
  puedeVerResultados,
  puntajePregunta,
  puntosExamen,
  responder,
  resultadoIntento,
  sinResponder,
  vencido,
  type Examen,
  type Pregunta,
} from "../../ui/plataforma/examenes";

const opciones = (correctas: string[], ...ids: string[]) => ids.map((id) => ({ id, texto: `Texto ${id}`, correcta: correctas.includes(id) }));
const opcion = (id: string): Pregunta => ({ id, tipo: "opcion", enunciado: id, opciones: opciones(["a"], "a", "b", "c", "d") });
const ensayo: Pregunta = { id: "e", tipo: "ensayo", enunciado: "Explica" };
const codigo: Pregunta = { id: "c", tipo: "codigo", enunciado: "Programa", codigo: { casos: [{ entradas: [], esperada: "1\n" }] } };

const base = (cambios: Partial<Examen> = {}): Examen => ({
  ...examenNuevo("x", "p"),
  titulo: "Examen",
  publicado: true,
  grupos: [{ id: "g", titulo: "Grupo", elegir: 2, puntos: 5, preguntas: [opcion("p1"), opcion("p2"), opcion("p3"), opcion("p4")] }],
  ...cambios,
});
const INICIO = new Date("2026-06-01T10:00:00Z");

describe("corrección", () => {
  it("opción y verdadero o falso", () => {
    const p = opcion("p");
    expect(fraccionPregunta(p, "a")).toBe(1);
    expect(fraccionPregunta(p, "b")).toBe(0);
    expect(fraccionPregunta(p, undefined)).toBe(0);
  });
  it("respuesta múltiple: las incorrectas restan y nunca baja de cero", () => {
    const p: Pregunta = { id: "m", tipo: "multiple", enunciado: "", opciones: opciones(["a", "b"], "a", "b", "c", "d") };
    expect(fraccionPregunta(p, ["a", "b"])).toBe(1);
    expect(fraccionPregunta(p, ["a"])).toBe(0.5);
    expect(fraccionPregunta(p, ["a", "c"])).toBe(0);
    expect(fraccionPregunta(p, ["c", "d"])).toBe(0);
    expect(fraccionPregunta(p, [])).toBe(0);
  });
  it("respuesta corta sin distinguir mayúsculas ni espacios", () => {
    const p: Pregunta = { id: "c", tipo: "corta", enunciado: "", aceptadas: ["Lista de tuplas", "tuplas"] };
    expect(fraccionPregunta(p, "  LISTA   de tuplas ")).toBe(1);
    expect(fraccionPregunta(p, "tupla")).toBe(0);
    expect(fraccionPregunta(p, 5)).toBe(0);
  });
  it("numérica exacta con margen, rango y coma decimal", () => {
    const exacta: Pregunta = { id: "n", tipo: "numerica", enunciado: "", numerica: { modo: "exacta", valor: 3.5, margen: 0.1 } };
    expect(fraccionPregunta(exacta, "3,5")).toBe(1);
    expect(fraccionPregunta(exacta, "3.6")).toBe(1);
    expect(fraccionPregunta(exacta, "3.7")).toBe(0);
    expect(fraccionPregunta(exacta, "")).toBe(0);
    expect(fraccionPregunta(exacta, "abc")).toBe(0);
    const rango: Pregunta = { id: "r", tipo: "numerica", enunciado: "", numerica: { modo: "rango", desde: 1, hasta: 2 } };
    expect(fraccionPregunta(rango, "1")).toBe(1);
    expect(fraccionPregunta(rango, "2.01")).toBe(0);
  });
  it("emparejar es proporcional", () => {
    const p: Pregunta = { id: "e", tipo: "emparejar", enunciado: "", pares: [{ izq: "int", der: "entero" }, { izq: "str", der: "texto" }] };
    expect(fraccionPregunta(p, { int: "entero", str: "texto" })).toBe(1);
    expect(fraccionPregunta(p, { int: "entero", str: "otro" })).toBe(0.5);
    expect(fraccionPregunta(p, null)).toBe(0);
  });
  it("ensayo y código quedan para revisar; sin responder valen cero", () => {
    const ex = base({ grupos: [{ id: "g", titulo: "G", elegir: 2, puntos: 10, preguntas: [ensayo, codigo] }] });
    let it0 = iniciarIntento(ex, "a@x.com", [], "i", INICIO);
    expect(resultadoIntento(ex, it0)).toEqual({ nota: 0, maximo: 20, porRevisar: 0 });
    it0 = responder(responder(it0, "e", "Porque sí", INICIO), "c", "print(1)", INICIO);
    expect(resultadoIntento(ex, it0).porRevisar).toBe(2);
    const v = it0.version.find((x) => x.preguntaId === "c")!;
    expect(puntajePregunta(ex, { ...it0, codigo: { c: { aprobados: 1, total: 2 } } }, v).puntos).toBe(5);
  });
  it("la nota del profesor manda, y el ajuste suma o resta sin bajar de cero", () => {
    const ex = base();
    const it0 = iniciarIntento(ex, "a@x.com", [], "i", INICIO);
    const id = it0.version[0].preguntaId;
    const con = { ...it0, respuestas: { [id]: "a" } };
    expect(resultadoIntento(ex, con).nota).toBe(5);
    expect(resultadoIntento(ex, { ...con, manual: { [id]: { puntos: 2 } } }).nota).toBe(2);
    expect(resultadoIntento(ex, { ...con, ajuste: 1.5 }).nota).toBe(6.5);
    expect(resultadoIntento(ex, { ...con, ajuste: -99 }).nota).toBe(0);
  });
});

describe("versiones", () => {
  it("el grupo elige la cantidad indicada y los puntos cuentan las elegidas", () => {
    const ex = base();
    const v = construirVersion(ex, "ana");
    expect(v).toHaveLength(2);
    expect(new Set(v.map((x) => x.preguntaId)).size).toBe(2);
    expect(puntosExamen(ex)).toBe(10);
  });
  it("es estable para una persona y cambia entre personas", () => {
    const ex = base();
    expect(construirVersion(ex, "ana")).toEqual(construirVersion(ex, "ana"));
    const distintas = new Set(Array.from({ length: 12 }, (_, i) => JSON.stringify(construirVersion(ex, `p${i}`))));
    expect(distintas.size).toBeGreaterThan(1);
  });
  it("mezcla opciones solo si se pide, y nunca Verdadero o Falso", () => {
    const orden = (ex: Examen) => construirVersion(ex, "ana")[0].opciones;
    expect(orden(base({ mezclarOpciones: false }))).toEqual(["a", "b", "c", "d"]);
    const distintas = new Set(Array.from({ length: 10 }, (_, i) => construirVersion(base(), `s${i}`)[0].opciones!.join()));
    expect(distintas.size).toBeGreaterThan(1);
    const vf: Pregunta = { id: "v", tipo: "vf", enunciado: "", opciones: opciones(["f"], "v", "f") };
    expect(construirVersion(base({ grupos: [{ id: "g", titulo: "G", elegir: 1, puntos: 1, preguntas: [vf] }] }), "x")[0].opciones).toEqual(["v", "f"]);
  });
  it("lo que recibe el estudiante no contiene respuestas ni pruebas ocultas", () => {
    const secreto: Pregunta = { id: "s", tipo: "corta", enunciado: "E", aceptadas: ["SECRETO"], comentarioCorrecto: "SECRETO" };
    const op = opcion("o");
    const cod: Pregunta = { ...codigo, codigo: { casos: [{ entradas: [], esperada: "SECRETO" }], solucion: "SECRETO", inicial: "# hola" } };
    const par: Pregunta = { id: "m", tipo: "emparejar", enunciado: "", pares: [{ izq: "a", der: "b" }] };
    const ex = base({ grupos: [{ id: "g", titulo: "G", elegir: 4, puntos: 1, preguntas: [secreto, op, cod, par] }] });
    const v = construirVersion(ex, "ana");
    const texto = JSON.stringify(ex.grupos[0].preguntas.map((p) => preguntaPublica(p, v.find((x) => x.preguntaId === p.id)!)));
    expect(texto).not.toContain("SECRETO");
    expect(texto).not.toContain("correcta");
    expect(texto).not.toContain("aceptadas");
    expect(texto).not.toContain("casos");
    expect(texto).toContain("# hola");
  });
});

describe("tiempo y disponibilidad", () => {
  const ex30 = base({ minutos: 30 });
  it("vence por tiempo, por cierre o por lo que ocurra antes", () => {
    expect(calcularVence(base(), "a", INICIO)).toBeNull();
    expect(calcularVence(ex30, "a", INICIO)).toBe("2026-06-01T10:30:00.000Z");
    expect(calcularVence({ ...ex30, cierra: "2026-06-01T10:10:00Z" }, "a", INICIO)).toBe("2026-06-01T10:10:00.000Z");
  });
  it("la prórroga solo afecta a esa persona", () => {
    const ex = { ...ex30, prorrogas: { ana: { minutos: 15 } } };
    expect(calcularVence(ex, "ana", INICIO)).toBe("2026-06-01T10:45:00.000Z");
    expect(calcularVence(ex, "luis", INICIO)).toBe("2026-06-01T10:30:00.000Z");
  });
  it("estados y agotamiento de intentos", () => {
    const antes = new Date("2026-05-01");
    const ex = base({ abre: "2026-05-20T00:00:00Z", cierra: "2026-07-01T00:00:00Z" });
    expect(estadoExamen({ ...ex, publicado: false }, "a", [], INICIO)).toBe("borrador");
    expect(estadoExamen(ex, "a", [], antes)).toBe("programado");
    expect(estadoExamen(ex, "a", [], INICIO)).toBe("disponible");
    expect(estadoExamen(ex, "a", [], new Date("2026-08-01"))).toBe("cerrado");
    const abierto = iniciarIntento(ex, "a", [], "i", INICIO);
    expect(estadoExamen(ex, "a", [abierto], INICIO)).toBe("en_curso");
    const hecho = enviarIntento(abierto, false, INICIO);
    expect(estadoExamen(ex, "a", [hecho], INICIO)).toBe("agotado");
    expect(estadoExamen({ ...ex, prorrogas: { a: { intentos: 1 } } }, "a", [hecho], INICIO)).toBe("disponible");
    expect(estadoExamen({ ...ex, intentos: -1 }, "a", [hecho], INICIO)).toBe("disponible");
    expect(estadoExamen({ ...ex, prorrogas: { a: { cierra: "2026-09-01T00:00:00Z" } } }, "a", [], new Date("2026-08-01"))).toBe("disponible");
  });
  it("con el tiempo vencido no se aceptan respuestas, y el envío automático usa la hora de vencimiento", () => {
    const it0 = iniciarIntento(ex30, "a", [], "i", INICIO);
    const tarde = new Date("2026-06-01T11:00:00Z");
    expect(vencido(it0, tarde)).toBe(true);
    expect(responder(it0, "p1", "a", tarde).respuestas).toEqual({});
    expect(responder(it0, "p1", "a", INICIO).respuestas).toEqual({ p1: "a" });
    const enviado = enviarIntento(it0, true, tarde);
    expect(enviado.enviado).toBe("2026-06-01T10:30:00.000Z");
    expect(enviado.autoenviado).toBe(true);
    expect(responder(enviado, "p1", "a", INICIO)).toBe(enviado);
  });
  it("el avance del estudiante no pisa la prórroga ni las notas del profesor", () => {
    const guardado = { ...iniciarIntento(ex30, "a", [], "i", INICIO), vence: "2026-06-01T11:00:00.000Z", manual: { p1: { puntos: 3 } }, ajuste: 2 };
    const pestanaVieja = { ...iniciarIntento(ex30, "a", [], "i", INICIO), respuestas: { p1: "a" }, posicion: 1, ajuste: 99, manual: {} };
    const f = fusionarAvance(guardado, pestanaVieja, new Date("2026-06-01T10:40:00Z"));
    expect(f.vence).toBe("2026-06-01T11:00:00.000Z");
    expect(f.manual).toEqual({ p1: { puntos: 3 } });
    expect(f.ajuste).toBe(2);
    expect(f.respuestas).toEqual({ p1: "a" });
    expect(f.posicion).toBe(1);
  });
  it("con el tiempo vencido no entran respuestas, y lo enviado ya no cambia", () => {
    const guardado = { ...iniciarIntento(ex30, "a", [], "i", INICIO), respuestas: { p1: "a" } };
    const tarde = new Date("2026-06-01T11:00:00Z");
    expect(fusionarAvance(guardado, { ...guardado, respuestas: { p1: "b" } }, tarde).respuestas).toEqual({ p1: "a" });
    const hecho = enviarIntento(guardado, false, INICIO);
    expect(fusionarAvance(hecho, { ...guardado, respuestas: { p1: "b" } }, INICIO)).toBe(hecho);
    const envioTardio = fusionarAvance(guardado, { ...guardado, enviado: "2026-06-01T12:00:00.000Z" }, tarde);
    expect(envioTardio.enviado).toBe("2026-06-01T10:30:00.000Z");
  });
  it("los eventos de la pestaña se suman sin repetirse", () => {
    const guardado = iniciarIntento(ex30, "a", [], "i", INICIO);
    const salida = { tipo: "salio" as const, t: "2026-06-01T10:01:00.000Z" };
    const una = fusionarAvance(guardado, { ...guardado, eventos: [...guardado.eventos, salida] }, INICIO);
    expect(una.eventos).toHaveLength(2);
    expect(fusionarAvance(una, una, INICIO).eventos).toHaveLength(2);
  });
  it("detecta preguntas sin responder", () => {
    const ex = base();
    let it0 = iniciarIntento(ex, "a", [], "i", INICIO);
    expect(sinResponder(it0, ex)).toHaveLength(2);
    it0 = responder(it0, it0.version[0].preguntaId, "b", INICIO);
    expect(sinResponder(it0, ex)).toHaveLength(1);
  });
});

describe("política de nota y resultados", () => {
  const ex = base({ intentos: 3 });
  const hacer = (numero: number, acierta: boolean) => {
    const previos = Array.from({ length: numero - 1 }, (_, i) => ({ examenId: ex.id, correo: "a", numero: i + 1 })) as never[];
    const i = iniciarIntento(ex, "a", previos, `i${numero}`, INICIO);
    const respuestas = Object.fromEntries(i.version.map((v) => [v.preguntaId, acierta ? "a" : "b"]));
    return enviarIntento({ ...i, respuestas }, false, INICIO);
  };
  it("más alta o último intento", () => {
    const lista = [hacer(1, true), hacer(2, false)];
    expect(notaExamen(ex, lista, "a")?.nota).toBe(10);
    expect(notaExamen({ ...ex, politica: "ultimo" }, lista, "a")?.nota).toBe(0);
    expect(notaExamen(ex, [], "a")).toBeNull();
  });
  it("visibilidad de resultados y respuestas correctas", () => {
    const uno = [hacer(1, true)];
    const ahora = new Date("2026-06-02");
    expect(puedeVerResultados({ ...ex, resultados: "siempre" }, "a", uno)).toBe(true);
    expect(puedeVerResultados({ ...ex, resultados: "nunca" }, "a", uno)).toBe(false);
    expect(puedeVerResultados({ ...ex, resultados: "tras_ultimo" }, "a", uno)).toBe(false);
    expect(puedeVerResultados({ ...ex, resultados: "tras_ultimo", intentos: 1 }, "a", uno)).toBe(true);
    const visible = { ...ex, resultados: "siempre" as const, verCorrectas: true };
    expect(puedeVerCorrectas(visible, "a", uno, ahora)).toBe(true);
    expect(puedeVerCorrectas({ ...visible, correctasDesde: "2026-07-01T00:00:00Z" }, "a", uno, ahora)).toBe(false);
    expect(puedeVerCorrectas({ ...visible, verCorrectas: false }, "a", uno, ahora)).toBe(false);
  });
  it("estadísticas con solo el intento que cuenta", () => {
    const e = estadisticas(ex, [hacer(1, true), hacer(2, false)]);
    expect(e.personas).toBe(1);
    expect(e.promedio).toBe(10);
    const conRespuestas = e.preguntas.filter((p) => p.respuestas > 0);
    expect(conRespuestas).toHaveLength(2);
    expect(conRespuestas[0].promedio).toBe(5);
    expect(conRespuestas[0].distribucion?.find((d) => d.correcta)?.veces).toBe(1);
  });
});

describe("validación", () => {
  it("avisa de lo que impide publicar", () => {
    expect(problemasExamen(base())).toEqual([]);
    expect(problemasExamen(examenNuevo("a", "b")).length).toBeGreaterThan(0);
    expect(problemasExamen(base({ sinRetroceder: true })).join()).toMatch(/una pregunta a la vez/);
    expect(problemasExamen(base({ minutos: 0 })).join()).toMatch(/tiempo/);
    const g = (preguntas: Pregunta[], elegir = 1) => [{ id: "g", titulo: "G", elegir, puntos: 1, preguntas }];
    expect(problemasExamen(base({ grupos: g([opcion("a")], 3) })).join()).toMatch(/pide 3/);
    expect(problemasExamen(base({ grupos: g([{ id: "o", tipo: "opcion", enunciado: "x", opciones: opciones([], "a", "b") }]) })).join()).toMatch(/exactamente una/);
    expect(problemasExamen(base({ grupos: g([{ id: "c", tipo: "codigo", enunciado: "x", codigo: { casos: [] } }]) })).join()).toMatch(/casos/);
  });
});
