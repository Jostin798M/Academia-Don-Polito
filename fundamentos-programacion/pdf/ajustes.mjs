// Colores de las guías por unidad y lo que cambia para el estudiante. El Tema 15 no tiene guía: las guías van sin NumPy.
// Cada cambio exige que el texto exista: si la fuente cambia, la guía falla en lugar de salir mal.

export const COLORES = { 1: ["#123a8f", "#0e7490"], 2: ["#1e40af", "#7c3aed"], 3: ["#5b21b6", "#a21caf"], 4: ["#047857", "#0ea5e9"], 5: ["#0f172a", "#2563eb"] };
export const SIN_GUIA = [15];
export const CAMBIOS = {
  1: [[/^- \*\*Arreglo de NumPy:\*\*.*\n/m, ""]],
  16: [[/\*\*Igual que NumPy:\*\* La condición/, "**Filtro:** La condición"]],
};
