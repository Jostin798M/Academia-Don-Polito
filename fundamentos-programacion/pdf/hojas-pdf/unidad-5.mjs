import { HOJAS_NUEVAS } from "../nuevos/hojas.mjs";
// Hoja de la Unidad 5: Pandas con un conjunto de datos propio, en problemas de varios pasos.
const EMPLEADOS = `nombre,area,ciudad,sueldo,anios,evaluacion
Ana,Sistemas,Guayaquil,1500,5,9
Luis,Ventas,Quito,900,2,7
Sofia,Sistemas,Quito,1800,8,8
Pedro,Ventas,Guayaquil,1100,4,5
Marta,Finanzas,Cuenca,1300,6,9
Jorge,Finanzas,Guayaquil,950,1,6
Eva,Ventas,Cuenca,1000,3,8
Raul,Sistemas,Guayaquil,1200,2,6
`;
const archivos = { "empleados.csv": EMPLEADOS };
const INICIO = `import pandas as pd

df = pd.read_csv("empleados.csv")
`;

export const INDICACION = "Reto de la Unidad 5. Usa Pandas y sin bucles. Combina condiciones con `&` y `|`, cada una entre paréntesis. Trabaja con `empleados.csv`, que tiene las columnas nombre, area, ciudad, sueldo, anios y evaluacion. Estos ejercicios no están en la plataforma.";
export const EJERCICIOS = [
  {
    nivel: "Intermedio", tema: "16.6", titulo: "Empleados destacados", archivos,
    enunciado: "Lee `empleados.csv` y muestra `nombre` y `area` de quienes tienen evaluación de 8 o más, y al menos 3 años, ordenados por `sueldo` de mayor a menor. Usa `to_string(index=False)`.",
    solucion: `${INICIO}destacados = df[(df["evaluacion"] >= 8) & (df["anios"] >= 3)]
ordenados = destacados.sort_values("sueldo", ascending=False)
print(ordenados[["nombre", "area"]].to_string(index=False))`,
    revisar: "Hay que ordenar antes de seleccionar las columnas: al final, `sueldo` ya no estaría.",
  },
  {
    nivel: "Intermedio", tema: "16.3", titulo: "Aumento por antigüedad", archivos,
    enunciado: "Lee `empleados.csv` y agrega `nuevo_sueldo`, que es el sueldo con 5 % de aumento más 10 por cada año trabajado. Muestra el nombre y el nuevo sueldo del mejor pagado, en una línea separados por un espacio.",
    solucion: `${INICIO}df["nuevo_sueldo"] = df["sueldo"] * 1.05 + df["anios"] * 10
mejor = df.sort_values("nuevo_sueldo", ascending=False).iloc[0]
print(mejor["nombre"], mejor["nuevo_sueldo"])`,
    revisar: "`iloc[0]` toma la primera fila después de ordenar.",
  },
  {
    nivel: "Intermedio", tema: "16.9", titulo: "Sueldo por ciudad", archivos,
    enunciado: "Lee `empleados.csv` y muestra el sueldo promedio por `ciudad`, redondeado a dos decimales, de mayor a menor.",
    solucion: `${INICIO}print(df.groupby("ciudad")["sueldo"].mean().round(2).sort_values(ascending=False))`,
    revisar: "El orden de los pasos importa: agrupar, calcular, redondear y ordenar.",
  },
  {
    nivel: "Intermedio", tema: "16.9", titulo: "Personas por área", archivos,
    enunciado: "Lee `empleados.csv` y muestra cuántas personas hay por `area` y, en otra línea, el nombre del área con más personas.",
    solucion: `${INICIO}conteo = df["area"].value_counts()
print(conteo)
print(conteo.index[0])`,
    revisar: "`value_counts` ya entrega el resultado de mayor a menor.",
  },
  {
    nivel: "Avanzado", tema: "16.9", titulo: "Resumen por área", archivos,
    enunciado: "Lee `empleados.csv` y muestra, por `area`, el sueldo promedio, el sueldo máximo y la evaluación promedio, con las columnas `sueldo_promedio`, `sueldo_maximo` y `evaluacion_promedio`.",
    solucion: `${INICIO}resumen = df.groupby("area").agg(
    sueldo_promedio=("sueldo", "mean"),
    sueldo_maximo=("sueldo", "max"),
    evaluacion_promedio=("evaluacion", "mean"),
)
print(resumen)`,
    revisar: "`agg` con nombres da una tabla clara, sin columnas de varios niveles.",
  },
  {
    nivel: "Avanzado", tema: "16.6 y 16.9", titulo: "Sobre el promedio de su ciudad", archivos,
    enunciado: "Lee `empleados.csv`. Calcula el sueldo promedio general y muestra cuántos empleados lo superan en cada `ciudad`. Solo aparecen las ciudades que tengan alguno.",
    solucion: `${INICIO}promedio = df["sueldo"].mean()
print(df[df["sueldo"] > promedio].groupby("ciudad")["nombre"].count())`,
    revisar: "Primero se filtra y luego se agrupa. Al revés, se contaría a todos.",
  },
  {
    nivel: "Avanzado", tema: "16.5 y 16.6", titulo: "Reporte de bonos", archivos,
    enunciado: "Lee `empleados.csv`. Quienes tengan evaluación de 8 o más reciben un `bono` del 10 % de su sueldo. Guárdalos en `bonos.csv`, sin el índice, con `nombre` y `bono`. Lee el archivo y muestra `Personas: ` con cuántas filas tiene y `Total: ` con la suma de los bonos.",
    solucion: `${INICIO}elegidos = df[df["evaluacion"] >= 8].copy()
elegidos["bono"] = elegidos["sueldo"] * 0.10
elegidos[["nombre", "bono"]].to_csv("bonos.csv", index=False)
leido = pd.read_csv("bonos.csv")
print(f"Personas: {len(leido)}")
print(f"Total: {leido['bono'].sum()}")`,
    revisar: "`copy` evita el aviso de Pandas al agregar una columna a un filtro.",
  },
  {
    nivel: "Avanzado", tema: "16.6 y 16.9", titulo: "Consultar un área", archivos,
    enunciado: "Lee `empleados.csv` y pide un área. Si no existe, muestra `No existe`. Si existe, muestra el nombre del empleado con mejor evaluación en esa área, y su sueldo. En un empate, gana el que aparece primero en el archivo.",
    solucion: `${INICIO}area = input("Área: ")
filas = df[df["area"] == area]
if len(filas) == 0:
    print("No existe")
else:
    mejor = filas.sort_values("evaluacion", ascending=False, kind="stable").iloc[0]
    print(mejor["nombre"], mejor["sueldo"])`,
    casos: [{ entradas: ["Ventas"] }, { entradas: ["Legal"] }],
    revisar: "`kind=\"stable\"` conserva el orden original en los empates.",
  },
  ...HOJAS_NUEVAS[5],
];
