# Tema 16 · Pandas

**Objetivo del tema:** analizar una tabla de datos.

**Dónde está:** Unidad 5 (Procesamiento de Datos) · Segundo parcial · 4 h de clase.

**Al terminar, puedes:**

- Crear Series y DataFrames, y seleccionar filas y columnas
- Leer y escribir archivos CSV
- Filtrar con condiciones combinadas
- Ordenar, contar y resumir por categoría

**Regla de este tema:** Resuelve con Pandas y sin bucles, salvo que el enunciado lo pida. Combina condiciones con & y |, cada una entre paréntesis.

**Apartados:**

- 16.1 Series y DataFrame
- 16.2 Seleccionar con loc e iloc
- 16.3 Columnas calculadas
- 16.4 Mirar y describir la tabla
- 16.5 Archivos CSV
- 16.6 Filtros
- 16.7 Reemplazar con mask
- 16.8 Ordenar y contar
- 16.9 Agrupar y repaso

## 16.1 Series y DataFrame

**Archivos de este tema.** Los ejemplos usan los mismos archivos que los ejercicios de la plataforma.

`notas.csv`:

```text
nombre,carrera,parcial,final
Ana,Computacion,8,9
Luis,Electronica,5,6
Sofia,Computacion,7,4
Pedro,Telematica,9,8
Marta,Electronica,6,7
```

`ventas.csv`:

```text
ciudad,categoria,ventas,clientes,ingresos
Guayaquil,Hogar,120,80,2400
Quito,Hogar,90,70,1800
Guayaquil,Ropa,200,150,3000
Cuenca,Ropa,60,50,900
Quito,Ropa,110,90,1650
Cuenca,Hogar,40,30,800
```

### Una Series es una columna; un DataFrame, una tabla

**Índice:** Cada fila tiene un índice. Si no se indica, Pandas numera desde 0.

```python
import pandas as pd
notas = pd.Series([8, 9, 7], index=["Ana", "Luis", "Sofía"])
print(notas["Luis"])
df = pd.DataFrame({"nombre": ["Ana", "Luis"], "nota": [8, 9]})
print(df)
```

Salida:

```text
9
  nombre  nota
0    Ana     8
1   Luis     9
```

### Un DataFrame tiene índice, columnas y una forma

**`notas.csv`:** El archivo de los ejercicios de la plataforma: 5 estudiantes y 4 columnas.

**`df.shape`:** Una tupla con (filas, columnas).

**`df.columns`:** Los nombres de las columnas.

**Cada columna es una Series:** `df["final"]` es una Series con su propio tipo.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
print(df)
print(df.shape)
print(list(df.columns))
print(type(df["final"]))
```

Salida:

```text
  nombre      carrera  parcial  final
0    Ana  Computacion        8      9
1   Luis  Electronica        5      6
2  Sofia  Computacion        7      4
3  Pedro   Telematica        9      8
4  Marta  Electronica        6      7
(5, 4)
['nombre', 'carrera', 'parcial', 'final']
<class 'pandas.Series'>
```

**Practica:** Crear un DataFrame (fácil) está en la sección Ejercicios como U5-01.

## 16.2 Seleccionar con loc e iloc

### .loc selecciona por etiqueta; .iloc, por posición

**La diferencia clave:** Con `.loc` el final del rango sí se incluye. Con `.iloc`, igual que en las listas, no.

```python
import pandas as pd
df = pd.DataFrame(
    {"carrera": ["Comp", "Elec", "Tele"], "nota": [8, 9, 7]},
    index=["Ana", "Luis", "Sofía"],
)
print(df.loc["Ana":"Luis", "nota"])
print(df.iloc[0:2, 1])
```

Salida:

```text
Ana     8
Luis    9
Name: nota, dtype: int64
Ana     8
Luis    9
Name: nota, dtype: int64
```

### Cada forma de seleccionar devuelve algo distinto

- **`df.loc[0, "nombre"]`:** Qué selecciona: Fila con índice 0, columna `nombre` · Resultado real: `'Ana'`
- **`df.iloc[-1, 0]`:** Qué selecciona: Última fila, primera columna · Resultado real: `'Marta'`
- **`df["final"].max()`:** Qué selecciona: El mayor de una columna · Resultado real: `9`
- **`len(df.loc[0:2])`:** Qué selecciona: Filas 0 a 2, incluida la 2 · Resultado real: `3`
- **`len(df.iloc[0:2])`:** Qué selecciona: Posiciones 0 y 1 · Resultado real: `2`
- **`type(df[["nombre", "final"]])`:** Qué selecciona: Doble corchete · Resultado real: `'DataFrame'`
- **`df["nota"]`:** Qué selecciona: Una columna que no existe · Resultado real: `KeyError`

**Practica:** Seleccionar columnas y filas (fácil) está en la sección Ejercicios como U5-02.

**Practica también:** Índices: posición con iloc (U5-14), Índices: loc frente a iloc (U5-15), en la sección Ejercicios.

## 16.3 Columnas calculadas

### Una columna nueva se calcula con toda la columna a la vez

**Error frecuente:** `df.drop(...)` devuelve una tabla nueva. Si no guardas el resultado, `df` no cambia.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
df["promedio"] = (df["parcial"] + df["final"]) / 2
print(df[["nombre", "promedio"]])
print(df.drop(columns=["parcial", "final"]).head(2))
```

Salida:

```text
  nombre  promedio
0    Ana       8.5
1   Luis       5.5
2  Sofia       5.5
3  Pedro       8.5
4  Marta       6.5
  nombre      carrera  promedio
0    Ana  Computacion       8.5
1   Luis  Electronica       5.5
```

**Practica:** Columna calculada (fácil) está en la sección Ejercicios como U5-03.

## 16.4 Mirar y describir la tabla

### Primero se mira la tabla, luego se calcula

**También:** `.info()` resume columnas, tipos y valores no nulos, y se muestra sin `print`. En Pandas 3 el texto aparece como `str`; antes, como `object`.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
print(df.head(2))
print(df.tail(1))
print(df["final"].mean(), df["final"].min(), df["final"].max())
```

Salida:

```text
  nombre      carrera  parcial  final
0    Ana  Computacion        8      9
1   Luis  Electronica        5      6
  nombre      carrera  parcial  final
4  Marta  Electronica        6      7
6.8 4 9
```

### describe resume todas las columnas numéricas

**Cómo leerlo:** `count` es la cantidad, `mean` el promedio, `std` la dispersión, `50%` la mediana, y `min` y `max` los extremos.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
print(df.describe())
```

Salida:

```text
        parcial     final
count  5.000000  5.000000
mean   7.000000  6.800000
std    1.581139  1.923538
min    5.000000  4.000000
25%    6.000000  6.000000
50%    7.000000  7.000000
75%    8.000000  8.000000
max    9.000000  9.000000
```

**Practica:** Estadísticas básicas (fácil) está en la sección Ejercicios como U5-04.

## 16.5 Archivos CSV

### to_csv guarda la tabla y read_csv la vuelve a leer

**Error frecuente:** Olvidar `index=False` al guardar: al volver a leer aparece una columna extra `Unnamed: 0`.

```python
import pandas as pd
df = pd.DataFrame({"nombre": ["Ana", "Luis"], "nota": [8, 9]})
df.to_csv("mis_notas.csv", index=False)
print(open("mis_notas.csv").read())
leido = pd.read_csv("mis_notas.csv")
print(leido)
```

Salida:

```text
nombre,nota
Ana,8
Luis,9

  nombre  nota
0    Ana     8
1   Luis     9
```

### Unos pocos parámetros resuelven casi cualquier archivo

- **`sep`:** Para qué sirve: El separador no es coma · Ejemplo: `pd.read_csv("datos.csv", sep=";")`
- **`header=None`:** Para qué sirve: El archivo no trae fila de encabezados · Ejemplo: `pd.read_csv("datos.csv", header=None)`
- **`names`:** Para qué sirve: Poner nombres a las columnas · Ejemplo: `names=["alumno", "nota"]`
- **`skiprows`:** Para qué sirve: Saltar filas del inicio · Ejemplo: `skiprows=1`
- **`index_col`:** Para qué sirve: Usar una columna como índice · Ejemplo: `index_col="nombre"`
- **`index=False`:** Para qué sirve: Al guardar, no escribir el índice · Ejemplo: `df.to_csv("salida.csv", index=False)`

**Practica también:** Reporte en un archivo (U5-10), en la sección Ejercicios.

## 16.6 Filtros

### Una condición sobre una columna se convierte en filtro

**Igual que NumPy:** La condición da una Series de `True` y `False`, como en el tema 15. Dentro de los corchetes, solo quedan las filas `True`.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
print(df["final"] >= 7)
print(df[df["final"] >= 7])
```

Salida:

```text
0     True
1    False
2    False
3     True
4     True
Name: final, dtype: bool
  nombre      carrera  parcial  final
0    Ana  Computacion        8      9
3  Pedro   Telematica        9      8
4  Marta  Electronica        6      7
```

### & exige ambas; | basta con una; ~ invierte

- **`df[df["final"] >= 7]`:** Nombres que quedan (real): `['Ana', 'Pedro', 'Marta']`
- **`df[(df["final"] >= 6) & (df["carrera"] == "Computacion")]`:** Nombres que quedan (real): `['Ana']`
- **`df[(df["parcial"] < 6) | (df["final"] < 6)]`:** Nombres que quedan (real): `['Luis', 'Sofia']`
- **`df[~(df["final"] >= 7)]`:** Nombres que quedan (real): `['Luis', 'Sofia']`
- **`df[df["carrera"].isin(["Telematica", "Electronica"])]`:** Nombres que quedan (real): `['Luis', 'Pedro', 'Marta']`
- **`df[(df["final"] >= 6) and (df["parcial"] >= 6)]`:** Nombres que quedan (real): `ValueError`

Cada condición va entre paréntesis. Con `and` y `or` Python da `ValueError`: usa `&` y `|`.

**Practica:** Filtrar con dos condiciones (intermedio) está en la sección Ejercicios como U5-05.

**Practica también:** Consultar una categoría (U5-12), en la sección Ejercicios.

## 16.7 Reemplazar con mask

### mask reemplaza los valores que cumplen una condición

**Se lee así:** «Enmascara con 0 los valores donde `final < 5`». Los demás quedan igual.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
df["ajustado"] = df["final"].mask(df["final"] < 5, 0)
print(df[["nombre", "final", "ajustado"]])
```

Salida:

```text
  nombre  final  ajustado
0    Ana      9         9
1   Luis      6         6
2  Sofia      4         0
3  Pedro      8         8
4  Marta      7         7
```

**Practica:** Reemplazar valores (intermedio) está en la sección Ejercicios como U5-09.

## 16.8 Ordenar y contar

### sort_values ordena; value_counts cuenta cada valor

**ventas.csv:** Es el archivo de los ejercicios u5-06 y u5-07. `df["ciudad"].unique()` lista las ciudades distintas.

```python
import pandas as pd
df = pd.read_csv("ventas.csv")
print(df.sort_values(by="ingresos", ascending=False).head(3))
print(df["categoria"].value_counts())
```

Salida:

```text
      ciudad categoria  ventas  clientes  ingresos
2  Guayaquil      Ropa     200       150      3000
0  Guayaquil     Hogar     120        80      2400
1      Quito     Hogar      90        70      1800
categoria
Hogar    3
Ropa     3
Name: count, dtype: int64
```

**Practica también:** Ordenar y contar (U5-07), Índices: el mejor tras ordenar (U5-16), en la sección Ejercicios.

## 16.9 Agrupar y repaso

### groupby separa por categoría y resume cada grupo

**Se lee así:** «Agrupa por ciudad, toma la columna ingresos y súmala». Con `.agg()` se piden varios resúmenes a la vez.

```python
import pandas as pd
df = pd.read_csv("ventas.csv")
print(df.groupby("ciudad")["ingresos"].sum())
print(df.groupby("categoria").agg(
    total=("ventas", "sum"), filas=("ventas", "count")))
```

Salida:

```text
ciudad
Cuenca       1700
Guayaquil    5400
Quito        3450
Name: ingresos, dtype: int64
           total  filas
categoria              
Hogar        250      3
Ropa         370      3
```

**Practica:** Agrupar por categoría (intermedio) está en la sección Ejercicios como U5-06.

**Practica:** ¿Qué imprime? (intermedio) está en la sección Ejercicios como U5-08.

**Practica:** Corregir un programa (avanzado) está en la sección Ejercicios como U5-13.

### Ejercicio: Reporte por carrera

Lee `notas.csv` y agrega una columna `promedio` con el promedio de `parcial` y `final`. Muestra cuántos estudiantes tienen promedio de 6 o más, el promedio de `promedio` por `carrera` ordenado de mayor a menor, y el nombre del mejor estudiante.

**Archivo notas.csv:**

```text
nombre,carrera,parcial,final
Ana,Computacion,8,9
Luis,Electronica,5,6
Sofia,Computacion,7,4
Pedro,Telematica,9,8
Marta,Electronica,6,7
```

**Salida esperada:**

```text
3
carrera
Telematica     8.5
Computacion    7.0
Electronica    6.0
Name: promedio, dtype: float64
Ana
```

**Practica también:** Resumen por carrera (U5-11), en la sección Ejercicios.

## Resumen del tema

- Series y DataFrame
- read_csv y to_csv
- loc e iloc
- Filtros con &, |, ~
- Columnas calculadas
- mask
- head, describe
- sort_values y groupby
