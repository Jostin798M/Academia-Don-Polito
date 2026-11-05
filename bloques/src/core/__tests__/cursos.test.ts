import { esColorPropio, hexAHsv, hsvAHex, luminancia, normalizarHex } from "../../ui/plataforma/cursos";
import { describe, expect, it } from "vitest";
import { copiarCurso, moduloVisible, nombreCurso, proximasFechas, subtituloCurso, urlSegura, type Modulo } from "../../ui/plataforma/cursos";
import { examenNuevo } from "../../ui/plataforma/examenes";
import type { Datos, Paralelo, Tarea } from "../../ui/plataforma/modelo";

const curso: Paralelo = {
  id: "a",
  materia: "Fundamentos",
  nombre: "Paralelo 1",
  periodo: "2026",
  estudiantes: [{ correo: "x@example.com", nombre: "X" }],
  unidades: { 1: "2026-01-01T00:00:00Z" },
  anuncios: [{ id: "n", titulo: "t", texto: "x", fecha: "2026-01-01T00:00:00Z" }],
  clases: [{ id: "c", titulo: "t", url: "https://example.com" }],
  recursos: [{ id: "r", titulo: "t", url: "https://example.com" }],
  modulos: [
    {
      id: "m",
      titulo: "Semana 1",
      publicado: true,
      desde: "2026-01-01T00:00:00Z",
      items: [
        { id: "i1", tipo: "tarea", titulo: "T", ref: "t1" },
        { id: "i2", tipo: "examen", titulo: "E", ref: "e1" },
        { id: "i3", tipo: "apunte", titulo: "A", paginaId: "p1" },
        { id: "i4", tipo: "ejercicio", titulo: "J", ref: "u1-01" },
      ],
    },
  ],
};
const tarea: Tarea = { id: "t1", paraleloId: "a", titulo: "Tarea", ejercicios: ["u1-01"], abre: "2026-01-01T00:00:00Z", cierra: "2026-03-01T00:00:00Z", puntos: 10, publicada: true };
const examen = { ...examenNuevo("e1", "a"), titulo: "Examen", publicado: true, cierra: "2026-02-01T00:00:00Z", prorrogas: { "x@example.com": { minutos: 5 } } };
const datos: Datos = { paralelos: [curso], tareas: [tarea, { ...tarea, id: "otra", paraleloId: "b" }], entregas: [], examenes: [examen], intentos: [] };

describe("enlaces", () => {
  it("solo acepta enlaces web", () => {
    expect(urlSegura(" https://meet.example.com/abc ")).toBe("https://meet.example.com/abc");
    expect(urlSegura("http://example.com")).toBe("http://example.com/");
    expect(urlSegura("javascript:alert(1)")).toBeNull();
    expect(urlSegura("JaVaScRiPt:alert(1)")).toBeNull();
    expect(urlSegura("data:text/html,<script>1</script>")).toBeNull();
    expect(urlSegura("example.com")).toBeNull();
    expect(urlSegura("")).toBeNull();
  });
});

describe("módulos", () => {
  it("visibles solo si están publicados y ya llegó su fecha", () => {
    const m: Modulo = { id: "m", titulo: "x", publicado: true, items: [] };
    const hoy = new Date("2026-06-01");
    expect(moduloVisible(m, hoy)).toBe(true);
    expect(moduloVisible({ ...m, publicado: false }, hoy)).toBe(false);
    expect(moduloVisible({ ...m, desde: "2026-07-01T00:00:00Z" }, hoy)).toBe(false);
    expect(moduloVisible({ ...m, desde: "2026-05-01T00:00:00Z" }, hoy)).toBe(true);
  });
});

describe("copiar un curso", () => {
  let n = 0;
  const copia = copiarCurso(curso, datos, { id: "b2", nombre: "Paralelo 2", periodo: "2027" }, () => `id${++n}`);
  it("no copia estudiantes, anuncios, clases ni fechas", () => {
    expect(copia.curso.estudiantes).toEqual([]);
    expect(copia.curso.anuncios).toEqual([]);
    expect(copia.curso.clases).toEqual([]);
    expect(copia.curso.unidades).toEqual({});
    expect(copia.curso.materia).toBe("Fundamentos");
    expect(copia.curso.modulos![0].publicado).toBe(false);
    expect(copia.curso.modulos![0].desde).toBeUndefined();
  });
  it("copia tareas y exámenes como borradores, solo los de ese curso", () => {
    expect(copia.tareas).toHaveLength(1);
    expect(copia.tareas[0].publicada).toBe(false);
    expect(copia.tareas[0].paraleloId).toBe("b2");
    expect(copia.examenes[0].publicado).toBe(false);
    expect(copia.examenes[0].cierra).toBeUndefined();
    expect(copia.examenes[0].prorrogas).toEqual({});
  });
  it("los módulos apuntan a las copias, no a los originales", () => {
    const items = copia.curso.modulos![0].items;
    expect(items[0].ref).toBe(copia.tareas[0].id);
    expect(items[1].ref).toBe(copia.examenes[0].id);
    expect(items[2].paginaId).toBe("p1");
    expect(items[3].ref).toBe("u1-01");
    expect(items[0].id).not.toBe("i1");
  });
});

describe("tarjeta y fechas", () => {
  it("nombre y subtítulo", () => {
    expect(nombreCurso(curso)).toBe("Fundamentos");
    expect(subtituloCurso(curso)).toBe("Paralelo 1 · 2026");
    expect(nombreCurso({ ...curso, materia: undefined })).toBe("Paralelo 1");
    expect(subtituloCurso({ ...curso, materia: undefined })).toBe("2026");
  });
  it("próximas fechas ordenadas, sin las pasadas ni las de otros cursos", () => {
    const hoy = new Date("2026-01-15");
    expect(proximasFechas(datos, curso, hoy).map((f) => f.id)).toEqual(["e1", "t1"]);
    expect(proximasFechas(datos, curso, new Date("2026-02-15")).map((f) => f.id)).toEqual(["t1"]);
    expect(proximasFechas(datos, curso, new Date("2026-04-01"))).toEqual([]);
  });
});

describe("color propio de un curso", () => {
  it("convierte entre hexadecimal y HSV sin perder el color", () => {
    for (const hex of ["#ff0000", "#00ff00", "#0000ff", "#e11d48", "#1154a6", "#ffffff", "#000000", "#808080", "#7fd4f5"]) expect(hsvAHex(hexAHsv(hex))).toBe(hex);
  });
  it("calcula los colores primarios", () => {
    expect(hsvAHex({ h: 0, s: 1, v: 1 })).toBe("#ff0000");
    expect(hsvAHex({ h: 120, s: 1, v: 1 })).toBe("#00ff00");
    expect(hsvAHex({ h: 240, s: 1, v: 1 })).toBe("#0000ff");
    expect(hsvAHex({ h: 360, s: 1, v: 1 })).toBe("#ff0000");
    expect(hsvAHex({ h: 200, s: 0, v: 1 })).toBe("#ffffff");
  });
  it("acepta solo códigos hexadecimales", () => {
    expect(normalizarHex("#ABC")).toBe("#aabbcc");
    expect(normalizarHex(" e11d48 ")).toBe("#e11d48");
    for (const malo of ["", "#12", "#12345", "rojo", "#gggggg", "url(x)", "#1234567"]) expect(normalizarHex(malo)).toBeNull();
  });
  it("distingue colores claros y oscuros", () => {
    expect(luminancia("#ffffff")).toBeCloseTo(1);
    expect(luminancia("#000000")).toBe(0);
    expect(luminancia("#ffe600")).toBeGreaterThan(0.45);
    expect(luminancia("#092b60")).toBeLessThan(0.45);
  });
  it("reconoce los azules de la marca", () => {
    expect(esColorPropio("#1154A6")).toBe(false);
    expect(esColorPropio("#e11d48")).toBe(true);
    expect(esColorPropio(undefined)).toBe(false);
  });
});
