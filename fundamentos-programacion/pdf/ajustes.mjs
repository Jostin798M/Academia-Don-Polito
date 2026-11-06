// Cómo se arma la guía de cada unidad para el estudiante: los temas salen de `paginas/`, en el orden de clase.
// Las guías van sin NumPy: el Tema 15 no entra y sus menciones se adaptan. Si la fuente cambia y un texto ya no existe, la guía falla.

export const UNIDADES = {
  1: { colores: ["#123a8f", "#0e7490"], cambiar: [["| Arreglo de NumPy | `np.array([1, 2])` | `ndarray` | Tema 15 |\n", ""]] },
  2: { colores: ["#1e40af", "#7c3aed"], cambiar: [] },
  3: { colores: ["#5b21b6", "#a21caf"], cambiar: [] },
  4: { colores: ["#047857", "#0ea5e9"], cambiar: [] },
  5: {
    colores: ["#0f172a", "#2563eb"],
    sinTemas: [15],
    objetivo: "analizar tablas de datos con Pandas.",
    cambiar: [["**Igual que NumPy:** La condición", "**Filtro:** La condición"]],
  },
};
