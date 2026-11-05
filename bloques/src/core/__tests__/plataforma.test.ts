import { describe, expect, it } from "vitest";
import { calificacionesCsv, estadoTarea, leerListaBlanca, nombreDesdeCorreo, notaEjercicio, notaTarea, paraleloDe, unidadVisible, validarTarea, type Datos, type Entrega, type Paralelo, type Tarea } from "../../ui/plataforma/modelo";

const paralelo: Paralelo = {
  id: "p",
  nombre: "A",
  periodo: "2026",
  estudiantes: [{ correo: "ana@example.com", nombre: "Ana" }, { correo: "luis@example.com", nombre: "=Luis" }],
  unidades: { 1: "2026-01-01T00:00:00Z", 2: "2030-01-01T00:00:00Z", 3: null },
};
const tarea: Tarea = { id: "t", paraleloId: "p", titulo: "Tarea, 1", ejercicios: ["a", "b"], abre: "2026-01-01T00:00:00Z", cierra: "2026-02-01T00:00:00Z", puntos: 10, publicada: true };
const entrega = (cambios: Partial<Entrega>): Entrega => ({ tareaId: "t", ejercicioId: "a", correo: "ana@example.com", codigo: "", enviada: "2026-01-02T00:00:00Z", aprobado: true, ...cambios });

describe("lista blanca", () => {
  it("acepta varios formatos, normaliza y quita repetidos", () => {
    const r = leerListaBlanca("Ana@Example.com, Ana Paz\nLuis Rio <luis@example.com>\n\nmarta@example.com;Marta\nana@example.com\nsin arroba\ncarlos@example.com\tCarlos");
    expect(r.validos.map((e) => e.correo)).toEqual(["ana@example.com", "luis@example.com", "marta@example.com", "carlos@example.com"]);
    expect(r.validos[0].nombre).toBe("Ana Paz");
    expect(r.validos[1].nombre).toBe("Luis Rio");
    expect(r.invalidos).toEqual(["sin arroba"]);
  });
  it("sin nombre usa la parte del correo, y exige un dominio con punto", () => {
    const r = leerListaBlanca("pedro@example.com\nmal@dominio");
    expect(r.validos[0].nombre).toBe("Pedro");
    expect(r.invalidos).toEqual(["mal@dominio"]);
  });
  it("acepta varios correos en una línea", () => {
    const r = leerListaBlanca("a@example.com, b@example.com; c@example.com\td@example.com e@example.com\nmal@x f@example.com");
    expect(r.validos.map((e) => e.correo)).toEqual(["a@example.com", "b@example.com", "c@example.com", "d@example.com", "e@example.com", "f@example.com"]);
    expect(r.invalidos).toEqual(["mal@x"]);
  });
  it("forma un nombre legible a partir del correo", () => {
    expect(nombreDesdeCorreo("maria.rodriguez2@espol.edu.ec")).toBe("Maria Rodriguez");
    expect(nombreDesdeCorreo("jose_luis-paz@example.com")).toBe("Jose Luis Paz");
    expect(nombreDesdeCorreo("12345@example.com")).toBe("12345");
  });
});

describe("fechas", () => {
  it("estado de una tarea", () => {
    expect(estadoTarea({ ...tarea, publicada: false }, new Date("2026-01-15"))).toBe("borrador");
    expect(estadoTarea(tarea, new Date("2025-12-31"))).toBe("programada");
    expect(estadoTarea(tarea, new Date("2026-01-15"))).toBe("abierta");
    expect(estadoTarea(tarea, new Date("2026-02-02"))).toBe("cerrada");
  });
  it("publicación de unidades", () => {
    const hoy = new Date("2026-06-01");
    expect(unidadVisible(paralelo, 1, hoy)).toBe(true);
    expect(unidadVisible(paralelo, 2, hoy)).toBe(false);
    expect(unidadVisible(paralelo, 3, hoy)).toBe(false);
    expect(unidadVisible(paralelo, 4, hoy)).toBe(false);
  });
  it("valida el formulario", () => {
    expect(validarTarea(tarea)).toBeNull();
    expect(validarTarea({ ...tarea, titulo: " " })).toMatch(/título/);
    expect(validarTarea({ ...tarea, ejercicios: [] })).toMatch(/ejercicio/);
    expect(validarTarea({ ...tarea, puntos: 0 })).toMatch(/puntos/);
    expect(validarTarea({ ...tarea, cierra: tarea.abre })).toMatch(/posterior/);
  });
});

describe("notas", () => {
  it("la del profesor tiene prioridad sobre la automática", () => {
    expect(notaEjercicio(undefined, tarea)).toBe(0);
    expect(notaEjercicio(entrega({}), tarea)).toBe(5);
    expect(notaEjercicio(entrega({ aprobado: false }), tarea)).toBe(0);
    expect(notaEjercicio(entrega({ aprobado: false, nota: 3 }), tarea)).toBe(3);
    expect(notaEjercicio(entrega({ aprobado: null }), tarea)).toBeNull();
    expect(notaEjercicio(entrega({ aprobado: null, nota: 0 }), tarea)).toBe(0);
  });
  it("suma y separa lo que falta revisar", () => {
    const d: Datos = { paralelos: [paralelo], tareas: [tarea], examenes: [], intentos: [], entregas: [entrega({}), entrega({ ejercicioId: "b", aprobado: null })] };
    expect(notaTarea(d, tarea, "ana@example.com")).toEqual({ nota: 5, entregados: 2, porRevisar: 1 });
    expect(notaTarea(d, tarea, "luis@example.com")).toEqual({ nota: 0, entregados: 0, porRevisar: 0 });
  });
  it("el CSV escapa comas y neutraliza fórmulas", () => {
    const d: Datos = { paralelos: [paralelo], tareas: [tarea], examenes: [], intentos: [], entregas: [entrega({})] };
    const csv = calificacionesCsv(d, paralelo);
    expect(csv).toContain('"Tarea, 1 (/10)"');
    expect(csv).toContain("ana@example.com,Ana,5,5");
    expect(csv).toContain("'=Luis");
  });
  it("un estudiante pertenece a un paralelo activo", () => {
    const d: Datos = { paralelos: [paralelo], tareas: [], examenes: [], intentos: [], entregas: [] };
    expect(paraleloDe(d, "ana@example.com")?.id).toBe("p");
    expect(paraleloDe(d, "x@example.com")).toBeUndefined();
    expect(paraleloDe({ ...d, paralelos: [{ ...paralelo, archivado: true }] }, "ana@example.com")).toBeUndefined();
  });
});
