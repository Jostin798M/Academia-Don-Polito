import { PRACTICA } from "../nuevos/practica.mjs";
// Hoja de ejercicios de la Unidad 5: Pandas, sin NumPy.
const VENTAS = `ciudad,categoria,ventas,clientes,ingresos
Guayaquil,Hogar,120,80,2400
Quito,Hogar,90,70,1800
Guayaquil,Ropa,200,150,3000
Cuenca,Ropa,60,50,900
Quito,Ropa,110,90,1650
Cuenca,Hogar,40,30,800
`;

const NOTAS = `nombre,carrera,parcial,final
Ana,Computacion,8,9
Luis,Electronica,5,6
Sofia,Computacion,7,4
Pedro,Telematica,9,8
Marta,Electronica,6,7
`;

const INICIO_NOTAS = `import pandas as pd

df = pd.read_csv("notas.csv")
`;

export const HOJA = {
  unidad: 5,
  titulo: "Procesamiento de Datos",
  colores: ["#0f172a", "#1d4ed8"],
  prohibir: ["break", "continue", "pass", "externas", "anidada", "dict_anidado", "numpy"],
  indicacion: "Resuelve con Pandas y sin bucles, salvo que el enunciado lo pida. Combina condiciones con `&` y `|`, cada una entre paréntesis. Los archivos de cada ejercicio están en el enunciado: créalos con ese contenido en tu carpeta o en Colab.",
  referencia: [
    ["Crear y leer", ["pd.DataFrame(datos)", "pd.Series(lista)", "pd.read_csv(archivo)", "df.to_csv(archivo, index=False)"]],
    ["Explorar", ["df.head(n)", "df.tail(n)", "df.info()", "df.describe()", "df.columns", "len(df)"]],
    ["Seleccionar", ['df["col"]', 'df[["a", "b"]]', "df.loc[fila, col]", "df.iloc[i]", "df[condicion]", "(a) & (b)", "(a) | (b)"]],
    ["Calcular", ["s.sum()", "s.mean()", "s.max()", "s.min()", "s.count()", "s.idxmax()", "s.unique()", "s.value_counts()", "s.mask(cond, valor)"]],
    ["Ordenar y agrupar", ['df.sort_values(by="col", ascending=False)', 'df.groupby("a")["b"].sum()', 'df.groupby("a").agg(x=("b", "mean"))', "s.reset_index()", 'df.drop(columns=["a"])']],
  ],
  ejercicios: [
    {
      nivel: "Fácil", tema: "16.1", titulo: "Crear un DataFrame",
      enunciado: "Crea un DataFrame con los nombres `Ana` y `Luis`, y las edades `19` y `20`. Muéstralo, junto con la edad de la fila 1.",
      solucion: `import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis"], "edad": [19, 20]})
print(df)
print(df.loc[1, "edad"])`,
      casos: [{}],
      revisar: "Que las columnas se definan con listas del mismo tamaño.",
    },
    {
      nivel: "Fácil", tema: "16.2", titulo: "Seleccionar columnas y filas",
      enunciado: "Lee `notas.csv`. Muestra solo las columnas `nombre` y `final`, y después el nombre de la última fila usando `iloc`.",
      archivos: { "notas.csv": NOTAS },
      solucion: `${INICIO_NOTAS}
print(df[["nombre", "final"]])
print(df.iloc[-1]["nombre"])`,
      casos: [{}],
      revisar: "Dos pares de corchetes para varias columnas. `iloc[-1]` sigue funcionando si el archivo crece.",
    },
    {
      nivel: "Fácil", tema: "16.3", titulo: "Columna calculada",
      enunciado: "Lee `notas.csv` y agrega una columna `promedio` con el promedio del parcial y el final. Muestra el nombre y el promedio de cada estudiante.",
      archivos: { "notas.csv": NOTAS },
      solucion: `${INICIO_NOTAS}
df["promedio"] = (df["parcial"] + df["final"]) / 2
print(df[["nombre", "promedio"]])`,
      casos: [{}],
      revisar: "Operación vectorizada, sin bucles. Los paréntesis son necesarios para sumar antes de dividir.",
    },
    {
      nivel: "Fácil", tema: "16.4", titulo: "Estadísticas básicas",
      enunciado: "Lee `notas.csv`. Muestra la media, el máximo y el mínimo de `final`, y cuántos estudiantes hay.",
      archivos: { "notas.csv": NOTAS },
      solucion: `${INICIO_NOTAS}
print(df["final"].mean())
print(df["final"].max(), df["final"].min())
print(len(df))`,
      casos: [{}],
      revisar: "Se acepta `df[\"nombre\"].count()` para la cantidad, aunque ignora los valores vacíos.",
    },
    {
      nivel: "Intermedio", tema: "16.6", titulo: "Filtrar con dos condiciones",
      enunciado: "Lee `notas.csv`. Muestra quiénes tienen `final` de 6 o más y son de `Computacion`. Después, muestra quiénes tienen `parcial` menor que 6 o `final` menor que 6.",
      archivos: { "notas.csv": NOTAS },
      solucion: `${INICIO_NOTAS}
print(df[(df["final"] >= 6) & (df["carrera"] == "Computacion")])
print(df[(df["parcial"] < 6) | (df["final"] < 6)])`,
      casos: [{}],
      revisar: "`and` y `or` dan `ValueError` aquí. Sin paréntesis, `&` se evalúa antes que las comparaciones.",
    },
    {
      nivel: "Intermedio", tema: "16.9", titulo: "Agrupar por categoría",
      enunciado: "Lee `ventas.csv`. Muestra el total de `ingresos` por `ciudad`, y la ciudad con el mayor total.",
      archivos: { "ventas.csv": VENTAS },
      solucion: `import pandas as pd

df = pd.read_csv("ventas.csv")
totales = df.groupby("ciudad")["ingresos"].sum()
print(totales)
print(totales.idxmax())`,
      casos: [{}],
      revisar: "`idxmax` devuelve la etiqueta, y `max` el valor. Aquí se pide la ciudad.",
    },
    {
      nivel: "Intermedio", tema: "16.8", titulo: "Ordenar y contar",
      enunciado: "Lee `ventas.csv`. Muestra las 3 filas con más `ventas`, de mayor a menor, y cuántas filas hay por `categoria`.",
      archivos: { "ventas.csv": VENTAS },
      solucion: `import pandas as pd

df = pd.read_csv("ventas.csv")
print(df.sort_values(by="ventas", ascending=False).head(3))
print(df["categoria"].value_counts())`,
      casos: [{}],
      revisar: "Que ordene antes de usar `head`. `ascending=False` es el detalle que suele faltar.",
    },
    {
      nivel: "Intermedio", tema: "16.9", titulo: "¿Qué imprime?",
      enunciado: "Sin ejecutarlo, escribe lo que imprime este programa.",
      traza: true,
      solucion: `import pandas as pd

df = pd.DataFrame({
    "grupo": ["A", "B", "A", "B"],
    "valor": [4, 10, 8, 2],
})

print(len(df[df["valor"] > 3]))
print(df.groupby("grupo")["valor"].mean()["B"])
print(df["valor"].mask(df["valor"] < 5, 0).sum())
print(df.loc[1, "grupo"], df.iloc[2]["valor"])`,
      revisar: "`mask` reemplaza los valores que cumplen la condición: quedan 0, 10, 8 y 0.",
    },
    {
      nivel: "Intermedio", tema: "16.7", titulo: "Reemplazar valores", exige: ["mask"],
      enunciado: "Lee `notas.csv` y crea una columna `final_ajustado` donde las notas de `final` menores que 5 pasan a `0`, usando `mask`. Muestra el nombre, `final` y `final_ajustado`.",
      archivos: { "notas.csv": NOTAS },
      solucion: `${INICIO_NOTAS}
df["final_ajustado"] = df["final"].mask(df["final"] < 5, 0)
print(df[["nombre", "final", "final_ajustado"]])`,
      casos: [{}],
      revisar: "`mask` no cambia la columna original: hay que guardar el resultado.",
    },
    {
      nivel: "Avanzado", tema: "16.5", titulo: "Reporte en un archivo",
      enunciado: "Lee `ventas.csv` y agrega `ingreso_por_cliente`, redondeado a dos decimales. Guarda en `reporte.csv`, sin índice, las columnas `ciudad`, `categoria` e `ingreso_por_cliente` de las filas con más de 80 `ventas`, de mayor a menor ingreso por cliente. Vuelve a leer el archivo y muéstralo.",
      archivos: { "ventas.csv": VENTAS },
      solucion: `import pandas as pd

df = pd.read_csv("ventas.csv")
df["ingreso_por_cliente"] = (df["ingresos"] / df["clientes"]).round(2)

filtrado = df[df["ventas"] > 80].sort_values(by="ingreso_por_cliente", ascending=False)
filtrado[["ciudad", "categoria", "ingreso_por_cliente"]].to_csv("reporte.csv", index=False)

print(pd.read_csv("reporte.csv"))`,
      casos: [{}],
      revisar: "Sin `index=False` aparece la columna extra `Unnamed: 0` al leerlo. Debe ordenar antes de elegir las columnas o incluir la columna de orden.",
    },
    {
      nivel: "Avanzado", tema: "16.9", titulo: "Resumen por carrera",
      enunciado: "Lee `notas.csv`, calcula `promedio` como en el ejercicio 3, y crea un resumen por `carrera` con el promedio de `promedio` y la cantidad de estudiantes. Ordénalo de mayor a menor promedio y muéstralo.",
      archivos: { "notas.csv": NOTAS },
      solucion: `${INICIO_NOTAS}
df["promedio"] = (df["parcial"] + df["final"]) / 2
resumen = df.groupby("carrera").agg(media=("promedio", "mean"), estudiantes=("nombre", "count"))
print(resumen.sort_values(by="media", ascending=False))`,
      casos: [{}],
      revisar: "`agg` con nombres deja columnas legibles. También se aceptan dos `groupby` separados.",
    },
    {
      nivel: "Avanzado", tema: "16.6", titulo: "Consultar una categoría",
      enunciado: "Lee `ventas.csv` y pide una categoría por teclado. Si existe, muestra sus filas ordenadas por `ingresos` de mayor a menor. Si no existe, muestra `Categoría no encontrada`.",
      archivos: { "ventas.csv": VENTAS },
      solucion: `import pandas as pd

df = pd.read_csv("ventas.csv")
categoria = input("Categoría: ")

filas = df[df["categoria"] == categoria]
if len(filas) > 0:
    print(filas.sort_values(by="ingresos", ascending=False))
else:
    print("Categoría no encontrada")`,
      casos: [{ entradas: ["Ropa"] }, { entradas: ["Juguetes"] }],
      revisar: "También vale `categoria in df[\"categoria\"].unique()`. Sin `.unique()` o `.values`, `in` busca en el índice y da un resultado incorrecto.",
    },
    {
      nivel: "Avanzado", tema: "16.9", titulo: "Corregir un programa",
      enunciado: "Este programa debe mostrar las filas de Quito con más de 100 ventas y el total de ventas de esa ciudad, pero tiene cuatro errores. Reescríbelo para que muestre solo la fila de `Ropa` en Quito y luego `Total: 200`. Explica cada corrección.",
      depurar: true,
      archivos: { "ventas.csv": VENTAS },
      dado: `import pandas as pd

df = pd.read_csv("ventas")
filtro = df[(df["ciudad"] == "Quito") and (df["ventas"] > 100)]
print(filtro)
print("Total:", df["ventas"].total)
df.drop(columns="clientes")
print(df["clientes"])`,
      solucion: `import pandas as pd

df = pd.read_csv("ventas.csv")
filtro = df[(df["ciudad"] == "Quito") & (df["ventas"] > 100)]
print(filtro)
print("Total:", df[df["ciudad"] == "Quito"]["ventas"].sum())`,
      revisar: "Errores: falta la extensión del archivo; `and` en lugar de `&`; `.total` no existe y el total debe ser solo de Quito; y las dos últimas líneas no corresponden a la salida pedida. Aprovecha para explicar que `drop` sin guardar no cambia `df`.",
    },
    {
      nivel: "Fácil", tema: "16.2", titulo: "Índices: posición con iloc",
      enunciado: "Crea este DataFrame: `{\"nombre\": [\"Ana\", \"Luis\", \"Marta\", \"Pedro\"], \"nota\": [8, 5, 9, 6]}`. Con `.iloc` muestra la primera fila, la última fila, la nota de la tercera fila y las dos primeras filas.",
      solucion: `import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis", "Marta", "Pedro"], "nota": [8, 5, 9, 6]})
print(df.iloc[0])
print(df.iloc[-1])
print(df.iloc[2, 1])
print(df.iloc[0:2])`,
      casos: [{}],
      revisar: "`.iloc` trabaja con posiciones como una lista: la tercera fila es la 2 y el final del rango no se incluye.",
    },
    {
      nivel: "Intermedio", tema: "16.2", titulo: "Índices: loc frente a iloc",
      enunciado: "Crea un DataFrame con `nota` igual a `[8, 5, 9, 6]` y con índice `[\"Ana\", \"Luis\", \"Marta\", \"Pedro\"]`. Muestra de Ana a Marta con `.loc` y luego con `.iloc`, de modo que ambos den las mismas filas. Después muestra la nota de Pedro de las dos formas.",
      solucion: `import pandas as pd

df = pd.DataFrame({"nota": [8, 5, 9, 6]}, index=["Ana", "Luis", "Marta", "Pedro"])
print(df.loc["Ana":"Marta"])
print(df.iloc[0:3])
print(df.loc["Pedro", "nota"])
print(df.iloc[3, 0])`,
      casos: [{}],
      revisar: "En `.loc` el final del rango se incluye; en `.iloc`, no. Por eso uno termina en `Marta` y el otro en 3.",
    },
    {
      nivel: "Avanzado", tema: "16.8", titulo: "Índices: el mejor tras ordenar",
      enunciado: "Con `{\"producto\": [\"pan\", \"leche\", \"queso\", \"huevos\"], \"ventas\": [30, 80, 20, 50]}`, ordena de mayor a menor por ventas. Muestra con `.iloc` el producto más vendido y el tercero. Después, con `.loc` y la etiqueta original, muestra las ventas de la fila que al inicio era la 0.",
      solucion: `import pandas as pd

df = pd.DataFrame({"producto": ["pan", "leche", "queso", "huevos"], "ventas": [30, 80, 20, 50]})
orden = df.sort_values("ventas", ascending=False)
print(orden.iloc[0]["producto"])
print(orden.iloc[2]["producto"])
print(orden.loc[0, "ventas"])`,
      casos: [{}],
      revisar: "Ordenar cambia las posiciones, pero cada fila conserva su etiqueta: `.iloc` y `.loc` ya no coinciden.",
    },
    ...PRACTICA[5],
  ],
};
