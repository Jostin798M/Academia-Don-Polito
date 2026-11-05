# Unidad 5 · Procesamiento de Datos

**Objetivo de la unidad:** analizar datos con NumPy y Pandas: cargar, seleccionar, filtrar, agrupar y guardar.

**Al terminar, el estudiante puede:**

- Operar con vectores sin escribir bucles.
- Crear Series y DataFrames, y seleccionar filas y columnas.
- Leer y escribir archivos CSV.
- Filtrar con condiciones y resumir datos por categoría.

**Preparación:** en Google Colab ya están instaladas. En una instalación local, se instalan con `pip install numpy pandas`.

---

## 5.1 Introducción a NumPy

NumPy ofrece arreglos: colecciones de un mismo tipo, pensadas para operar con números. En el curso se usan vectores, es decir, arreglos 1D.

```python
import numpy as np

notas = np.array([7.456, 8.123, 9.999])
print(notas, notas.dtype)
print(notas.round(1))
print(notas.astype(int))
```

Salida:

```text
[7.456 8.123 9.999] float64
[ 7.5  8.1 10. ]
[7 8 9]
```

**Puntos clave (web del curso)**

- import numpy as np
- np.array(lista)
- .round(decimales)
- .astype(tipo)

**Pregunta para la clase:** ¿`astype(int)` redondea?

**Respuesta esperada:** no, recorta los decimales. 9.999 pasa a 9, igual que con `int()`.

## 5.2 Operaciones con vectores

Las operaciones se aplican elemento a elemento, sin escribir un `for`. Al operar con un solo número, este se aplica a todos los elementos (broadcasting).

```python
import numpy as np

precios = np.array([10, 20, 30])
cantidades = np.array([2, 1, 3])

print(precios + cantidades)
print(precios * cantidades)
print(precios * 1.15)
print((precios * cantidades).sum())
```

Salida:

```text
[12 21 33]
[20 20 90]
[11.5 23.  34.5]
130
```

Una lista y un vector no se comportan igual:

```python
import numpy as np

print([1, 2] * 2)
print(np.array([1, 2]) * 2)
```

Salida:

```text
[1, 2, 1, 2]
[2 4]
```

**Puntos clave (web del curso)**

- Suma/resta entre arrays
- Multiplicación por escalar
- Operaciones elemento a elemento
- Broadcasting

**Error frecuente:** operar vectores de distinto tamaño.

```python
import numpy as np

print(np.array([1, 2, 3]) + np.array([1, 2]))
```

Error que muestra Python:

```text
ValueError: operands could not be broadcast together with shapes (3,) (2,)
```

## 5.3 Introducción a Pandas

Una `Series` es una columna con índice. Un `DataFrame` es una tabla de filas y columnas.

```python
import pandas as pd
import numpy as np

notas = pd.Series([8, 9, 7], index=["Ana", "Luis", "Sofía"])
print(notas)
print(notas["Luis"])

df = pd.DataFrame({"nombre": ["Ana", "Luis"], "nota": [8, 9]})
print(df)

desde_arreglo = pd.Series(np.array([1.5, 2.5]))
print(desde_arreglo)
```

Salida:

```text
Ana      8
Luis     9
Sofía    7
dtype: int64
9
  nombre  nota
0    Ana     8
1   Luis     9
0    1.5
1    2.5
dtype: float64
```

**Puntos clave (web del curso)**

- import pandas as pd
- pd.Series(data)
- pd.DataFrame(data)
- Índices personalizados

## 5.4 Indexación en DataFrames

`.loc` selecciona por etiqueta y `.iloc` por posición. La diferencia más importante: en `.loc`, el final del rango sí se incluye.

```python
import pandas as pd

df = pd.DataFrame(
    {"carrera": ["Computación", "Electrónica", "Telemática"], "nota": [8, 9, 7]},
    index=["Ana", "Luis", "Sofía"],
)

print(df.loc["Luis"])
print(df.loc["Ana":"Luis", "nota"])
print(df.iloc[0])
print(df.iloc[0:2, 1])
```

Salida:

```text
carrera    Electrónica
nota                 9
Name: Luis, dtype: object
Ana     8
Luis    9
Name: nota, dtype: int64
carrera    Computación
nota                 8
Name: Ana, dtype: object
Ana     8
Luis    9
Name: nota, dtype: int64
```

**Puntos clave (web del curso)**

- .loc[etiqueta]
- .iloc[posición]
- Selección de filas
- Selección de columnas

## 5.5 Columnas de DataFrames

Un par de corchetes devuelve una `Series`; dos pares devuelven un `DataFrame`.

```python
import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis"], "parcial": [8, 6], "final": [9, 7]})

print(df["nombre"])
print(df[["nombre", "final"]])

df["promedio"] = (df["parcial"] + df["final"]) / 2
print(df)

sin_parcial = df.drop(columns=["parcial"])
print(sin_parcial)
```

Salida:

```text
0     Ana
1    Luis
Name: nombre, dtype: str
  nombre  final
0    Ana      9
1   Luis      7
  nombre  parcial  final  promedio
0    Ana        8      9       8.5
1   Luis        6      7       6.5
  nombre  final  promedio
0    Ana      9       8.5
1   Luis      7       6.5
```

**Puntos clave (web del curso)**

- df["columna"]
- df[["col1", "col2"]]
- df["nueva"] = valores
- Eliminar: df.drop()

**Error frecuente:** `df.drop(columns=["parcial"])` devuelve una tabla nueva. Si no se guarda el resultado, `df` no cambia.

## 5.6 Métodos de análisis

Los primeros pasos al abrir cualquier conjunto de datos.

```python
import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis", "Sofía", "Pedro"], "nota": [8, 5, 7, 9]})

print(df.head(2))
print(df.tail(1))
print(df["nota"].mean(), df["nota"].sum(), df["nota"].min(), df["nota"].max())
```

Salida:

```text
  nombre  nota
0    Ana     8
1   Luis     5
  nombre  nota
3  Pedro     9
7.25 29 5 9
```

`.info()` resume la estructura: columnas, tipos y valores no nulos. Muestra el resultado por sí solo, sin `print`.

```python
import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis", "Sofía", "Pedro"], "nota": [8, 5, 7, 9]})

df.info()
```

Salida:

```text
<class 'pandas.DataFrame'>
RangeIndex: 4 entries, 0 to 3
Data columns (total 2 columns):
 #   Column  Non-Null Count  Dtype
---  ------  --------------  -----
 0   nombre  4 non-null      str  
 1   nota    4 non-null      int64
dtypes: int64(1), str(1)
memory usage: 196.0 bytes
```

`.describe()` calcula las estadísticas de las columnas numéricas.

```python
import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis", "Sofía", "Pedro"], "nota": [8, 5, 7, 9]})

print(df.describe())
```

Salida:

```text
           nota
count  4.000000
mean   7.250000
std    1.707825
min    5.000000
25%    6.500000
50%    7.500000
75%    8.250000
max    9.000000
```

**Puntos clave (web del curso)**

- .info() estructura
- .describe() estadísticas
- .mean() promedio
- .head(n) primeros

**Nota de versión:** en Pandas 3 las columnas de texto aparecen como `str` en `.info()`. En versiones anteriores, como `object`.

## 5.7 Manejo de archivos CSV

`to_csv` guarda y `read_csv` lee. El ejemplo crea su propio archivo para poder ejecutarse en cualquier sitio.

```python
import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis"], "nota": [8, 9]})
df.to_csv("notas.csv", index=False)
print(open("notas.csv").read())

leido = pd.read_csv("notas.csv")
print(leido)

df.to_csv("notas_pc.csv", sep=";", index=False)
con_separador = pd.read_csv("notas_pc.csv", sep=";", index_col="nombre")
print(con_separador)

sin_encabezado = pd.read_csv("notas.csv", header=None, skiprows=1, names=["alumno", "calificacion"])
print(sin_encabezado)
```

Salida:

```text
nombre,nota
Ana,8
Luis,9

  nombre  nota
0    Ana     8
1   Luis     9
        nota
nombre      
Ana        8
Luis       9
  alumno  calificacion
0    Ana             8
1   Luis             9
```

**Puntos clave (web del curso)**

- pd.read_csv(archivo)
- sep para delimitador
- header para encabezados
- df.to_csv(archivo)

**Error frecuente:** olvidar `index=False` al guardar. Al volver a leer el archivo aparece una columna extra `Unnamed: 0`.

## 5.8 Operaciones booleanas

Una condición sobre una columna produce una serie de `True` y `False` que sirve de filtro. Se usa `&` y `|` en lugar de `and` y `or`, y cada condición va entre paréntesis.

```python
import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis", "Sofía"], "nota": [8, 5, 7], "carrera": ["C", "E", "C"]})

print(df["nota"] >= 6)
print(df[df["nota"] >= 6])
```

Salida:

```text
0     True
1    False
2     True
Name: nota, dtype: bool
  nombre  nota carrera
0    Ana     8       C
2  Sofía     7       C
```

Para combinar condiciones, `&` exige que se cumplan ambas y `|` basta con una.

```python
import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis", "Sofía"], "nota": [8, 5, 7], "carrera": ["C", "E", "C"]})

print(df[(df["nota"] >= 6) & (df["carrera"] == "C")])
print(df[(df["nota"] < 6) | (df["nombre"] == "Ana")])
```

Salida:

```text
  nombre  nota carrera
0    Ana     8       C
2  Sofía     7       C
  nombre  nota carrera
0    Ana     8       C
1   Luis     5       E
```

`.mask()` reemplaza los valores que cumplen la condición.

```python
import pandas as pd

df = pd.DataFrame({"nombre": ["Ana", "Luis", "Sofía"], "nota": [8, 5, 7], "carrera": ["C", "E", "C"]})

print(df["nota"].mask(df["nota"] < 6, 0))
```

Salida:

```text
0    8
1    0
2    7
Name: nota, dtype: int64
```

Usar `and` da error, porque Python no sabe reducir una columna completa a un solo valor:

```python
import pandas as pd

df = pd.DataFrame({"nota": [8, 5], "carrera": ["C", "E"]})
print(df[(df["nota"] >= 6) and (df["carrera"] == "C")])
```

Error que muestra Python:

```text
ValueError: The truth value of a Series is ambiguous. Use a.empty, a.item(), a.any() or a.all().
```

**Puntos clave (web del curso)**

- df[condicion]
- & para AND
- | para OR
- .mask() para reemplazar

## 5.9 Agregaciones y estadísticas

Ordenar, ver valores distintos y resumir por categoría.

```python
import pandas as pd

df = pd.DataFrame({
    "carrera": ["C", "E", "C", "T", "E"],
    "nota": [8, 5, 9, 7, 6],
})

print(df.sort_values(by="nota", ascending=False))
print(df[df["carrera"].isin(["C", "T"])])
```

Salida:

```text
  carrera  nota
2       C     9
0       C     8
3       T     7
4       E     6
1       E     5
  carrera  nota
0       C     8
2       C     9
3       T     7
```

`.unique()` lista los valores distintos y `.value_counts()` cuenta cuántas veces aparece cada uno.

```python
import pandas as pd

df = pd.DataFrame({
    "carrera": ["C", "E", "C", "T", "E"],
    "nota": [8, 5, 9, 7, 6],
})

print(df["carrera"].unique())
print(df["carrera"].value_counts())
```

Salida:

```text
<StringArray>
['C', 'E', 'T']
Length: 3, dtype: str
carrera
C    2
E    2
T    1
Name: count, dtype: int64
```

`.groupby()` separa las filas por categoría y calcula un resumen de cada grupo. Con `.agg()` se piden varios resúmenes a la vez.

```python
import pandas as pd

df = pd.DataFrame({
    "carrera": ["C", "E", "C", "T", "E"],
    "nota": [8, 5, 9, 7, 6],
})

print(df.groupby("carrera")["nota"].mean())
print(df.groupby("carrera").agg(promedio=("nota", "mean"), estudiantes=("nota", "count")))
```

Salida:

```text
carrera
C    8.5
E    5.5
T    7.0
Name: nota, dtype: float64
         promedio  estudiantes
carrera                       
C             8.5            2
E             5.5            2
T             7.0            1
```

**Puntos clave (web del curso)**

- .sort_values(by)
- .unique() valores únicos
- .value_counts()
- .groupby(col).agg()

**Actividad integradora:** con un CSV de la clase, responder a tres preguntas: ¿cuál es el promedio por carrera?, ¿cuántos aprobaron?, ¿quiénes son los tres mejores?

---

## Ejercicios

### Ejercicio Basico - NumPy y Pandas

**Dificultad:** Fácil

Ejercicio introductorio sobre NumPy arrays y operaciones basicas con Pandas DataFrames.

[Abrir en Colab](https://colab.research.google.com/drive/1aTvPxPSIb5Mqstwbo4nB3PWhaPQg89p5?usp=sharing)



### Ejercicio Intermedio - CSV, Filtros y Sort con Pandas

**Dificultad:** Intermedio

Ejercicio sobre lectura de archivos CSV, filtrado de datos y ordenamiento con Pandas.

[Abrir en Colab](https://colab.research.google.com/drive/1XNbBF2ea8tkVD74iM4TUDUMvWRn5HAX5?usp=sharing)



### Ejercicio Avanzado - GroupBy y Agregaciones

**Dificultad:** Avanzado

Ejercicio avanzado sobre agrupamiento de datos con groupby, funciones de agregacion y analisis estadistico.

[Abrir en Colab](https://colab.research.google.com/drive/1up_PXoU2Qx-RGKlLoVRw4k5QPp6uYT0P?usp=sharing)
