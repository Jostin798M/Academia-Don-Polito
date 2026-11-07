# Tema 16 · Pandas

**Objetivo del tema:** analizar una tabla de datos.

**Dónde está:** Segundo parcial · 4 h de clase.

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

### De listas a tablas

Todo lo que hiciste con listas y diccionarios sirve para entender Pandas, que resuelve de una manera ordenada el trabajo con datos tabulares. Hay dos objetos:

- **Serie:** una columna, con valores de un mismo tipo y un **índice** que da nombre a cada fila.
- **DataFrame:** una tabla, que es un conjunto de Series con el mismo índice. Cada columna tiene nombre.

Puedes pensar un DataFrame como un diccionario donde cada clave es el nombre de una columna y cada valor es la columna completa. Por eso `df["nota"]` usa la misma sintaxis que un diccionario.

```python
import pandas as pd
df = pd.DataFrame({"nombre": ["Ana", "Luis"], "nota": [8, 6]})
print(df)
print(df["nota"])
print(type(df), type(df["nota"]))
```

Salida:

```text
  nombre  nota
0    Ana     8
1   Luis     6
0    8
1    6
Name: nota, dtype: int64
<class 'pandas.DataFrame'> <class 'pandas.Series'>
```

**Sin bucles.** Igual que al vectorizar, las operaciones se aplican a toda la columna. Si estás escribiendo un `for` para recorrer filas, casi seguro hay una forma mejor y más rápida.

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

**Practica:** Crear un DataFrame (fácil), en la sección Ejercicios.

## 16.2 Seleccionar con loc e iloc

### loc e iloc

Es la distinción que más cuesta. `loc` trabaja con **etiquetas**: nombres de filas y de columnas. `iloc` trabaja con **posiciones**: números, igual que una lista. Ambos usan `[filas, columnas]`.

```python
import pandas as pd
df = pd.DataFrame({"nota": [8, 6, 9], "edad": [19, 20, 21]}, index=["Ana", "Luis", "Eva"])
print(df.loc["Luis", "nota"])
print(df.iloc[1, 0])
print(df.loc["Ana":"Luis", "nota"])
print(df.iloc[0:2, 0])
```

Salida:

```text
6
6
Ana     8
Luis    6
Name: nota, dtype: int64
Ana     8
Luis    6
Name: nota, dtype: int64
```

**Observa la diferencia.** En `loc`, la rebanada **incluye** el final; en `iloc`, no. Tiene lógica: con etiquetas, no hay una «siguiente» posición evidente. `df["col"]` selecciona una columna y `df[["a", "b"]]` selecciona varias y devuelve un DataFrame: los dobles corchetes son una lista de nombres.

**Si la tabla se filtró o reordenó,** las etiquetas originales se mantienen y ya no coinciden con las posiciones. Es un error frecuente usar `loc[0]` esperando la primera fila.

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

**Practica:** Seleccionar columnas y filas (fácil), en la sección Ejercicios.

**Practica también:** Índices: posición con iloc, Índices: loc frente a iloc, en la sección Ejercicios.

## 16.3 Columnas calculadas

### Columnas calculadas

Asignar a un nombre nuevo crea una columna, calculada fila por fila, sin bucle. Pandas alinea cada valor por su índice.

```python
import pandas as pd
df = pd.DataFrame({"parcial": [8, 5], "final": [9, 6]})
df["promedio"] = (df["parcial"] + df["final"]) / 2
df["puntos_extra"] = 1
print(df)
```

Salida:

```text
   parcial  final  promedio  puntos_extra
0        8      9       8.5             1
1        5      6       5.5             1
```

**Modifica o devuelve.** Muchas operaciones de Pandas, como `sort_values` o `drop`, devuelven una tabla nueva y dejan la original. Si no guardas el resultado, se pierde, igual que con los métodos de texto.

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

**Practica:** Columna calculada (fácil), en la sección Ejercicios.

### Ejercicio: Nota ponderada y piso

Crea una tabla con `Parcial`, `Proyecto` y `Examen` para `Rosa` (70, 80, 75), `Saul` (85, 88, 90) e `Ivan` (60, 70, 20), con los nombres como índice. Sube a 50 cualquier examen menor con `mask`. Crea `Final` con 30 %, 30 % y 40 %. Muestra quién tiene la mejor nota con `idxmax`, y cuántos aprobaron con 70 o más.

**Salida esperada:**

```text
Rosa    75.0
Saul    87.9
Ivan    59.0
Saul
2
```

## 16.4 Mirar y describir la tabla

### Lo primero: mirar los datos

Antes de calcular nada, un analista revisa lo que tiene. Datos mal leídos producen resultados falsos sin dar ningún error.

- **`head()` y `tail()`:** las primeras y las últimas filas.
- **`shape`:** cuántas filas y columnas. Es un atributo, por lo que va sin paréntesis.
- **`columns`:** los nombres exactos de las columnas.
- **`dtypes`:** el tipo de cada columna. Si una columna numérica aparece como `object`, hay texto escondido entre sus valores.
- **`describe()`:** promedio, mínimo, máximo y cuartiles de las columnas numéricas.

**Lo que debes preguntarte.** ¿El número de filas es el esperado? ¿Algún mínimo o máximo es absurdo, como una nota de 100 en una escala de 10? ¿Faltan datos? Revisarlo evita sacar conclusiones equivocadas.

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

**Practica:** Estadísticas básicas (fácil), en la sección Ejercicios.

## 16.5 Archivos CSV

### Leer un CSV

Un CSV es un archivo de texto: cada línea es una fila, y las comas separan las columnas. `read_csv` hace lo que aprendiste a hacer a mano con `split`: separa, reconoce el encabezado y convierte los números.

**Cuándo falla.** Si `FileNotFoundError` aparece, el archivo no está en la carpeta en que se ejecuta el programa. Si te falta una columna, abre el archivo y compara el encabezado: un espacio en `" nota"` lo hace un nombre distinto. Si el separador es `;`, indícalo con `sep=";"`.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
print(df.shape)
print(list(df.columns))
print(df.dtypes)
```

Salida:

```text
(5, 4)
['nombre', 'carrera', 'parcial', 'final']
nombre       str
carrera      str
parcial    int64
final      int64
dtype: object
```

`to_csv("salida.csv", index=False)` guarda la tabla. Sin `index=False`, también guarda el índice como una columna más.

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

**Practica también:** Reporte en un archivo, en la sección Ejercicios.

## 16.6 Filtros

### Filtrar: el mismo truco de las máscaras

Una comparación sobre una columna crea una Serie de `True` y `False`. Al usarla entre corchetes, se quedan las filas con `True`.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
filtro = df["final"] >= 7
print(filtro.tolist())
print(df[filtro]["nombre"].tolist())
print(df[(df["final"] >= 7) & (df["carrera"] == "Computacion")])
```

Salida:

```text
[True, False, False, True, True]
['Ana', 'Pedro', 'Marta']
  nombre      carrera  parcial  final
0    Ana  Computacion        8      9
```

**Los errores clásicos.** `and` y `or` no funcionan aquí, porque actúan sobre un solo valor: usa `&` y `|`. Los paréntesis son obligatorios, porque `&` se evalúa antes que `>=`.

**Para decidir qué columnas mostrar.** Filtra primero y luego selecciona: `df[filtro]["nombre"]`. Si necesitas ordenar por una columna que no se va a mostrar, ordena antes de seleccionar.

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

**Practica:** Filtrar con dos condiciones (intermedio), en la sección Ejercicios.

**Practica también:** Consultar una categoría, en la sección Ejercicios.

## 16.7 Reemplazar con mask

### Reemplazar con mask

`mask(condicion, valor)` devuelve una columna nueva donde, si la condición se cumple, pone ese valor; si no, conserva el original. Para clasificar en varias categorías, parte de un valor y aplica un `mask` por cada caso.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
df["estado"] = "Aprobado"
df["estado"] = df["estado"].mask(df["final"] < 6, "Reprobado")
df["final_ajustado"] = df["final"].mask(df["final"] > 8, 8)
print(df[["nombre", "final", "estado", "final_ajustado"]])
```

Salida:

```text
  nombre  final     estado  final_ajustado
0    Ana      9   Aprobado               8
1   Luis      6   Aprobado               6
2  Sofia      4  Reprobado               4
3  Pedro      8   Aprobado               8
4  Marta      7   Aprobado               7
```

Como con `if` y `elif`, el orden importa: si dos condiciones se pisan, gana el último `mask`.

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

**Practica:** Reemplazar valores (intermedio), en la sección Ejercicios.

## 16.8 Ordenar y contar

### Ordenar y contar

`sort_values` ordena por una o varias columnas, y devuelve otra tabla. Los índices originales quedan desordenados, lo que no es un error: para renumerar se usa `reset_index(drop=True)`.

`value_counts` hace en una línea lo que antes hacías con un diccionario de frecuencias, y ya viene ordenado de mayor a menor.

```python
import pandas as pd
df = pd.read_csv("notas.csv")
print(df["carrera"].value_counts())
print(df.sort_values(["carrera", "final"], ascending=[True, False])[["carrera", "nombre", "final"]])
```

Salida:

```text
carrera
Computacion    2
Electronica    2
Telematica     1
Name: count, dtype: int64
       carrera nombre  final
0  Computacion    Ana      9
2  Computacion  Sofia      4
4  Electronica  Marta      7
1  Electronica   Luis      6
3   Telematica  Pedro      8
```

### sort_values ordena; value_counts cuenta cada valor

**ventas.csv:** Es el archivo de los ejercicios «Agrupar por categoría» y «Ordenar y contar». `df["ciudad"].unique()` lista las ciudades distintas.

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

**Practica también:** Ordenar y contar, Índices: el mejor tras ordenar, en la sección Ejercicios.

## 16.9 Agrupar y repaso

### Agrupar: separar, aplicar, combinar

`groupby` hace tres pasos: **separa** las filas según una columna, **aplica** un cálculo a cada grupo y **combina** los resultados en una tabla. Es exactamente el patrón de diccionario con acumuladores, pero en una línea.

```python
import pandas as pd
df = pd.read_csv("ventas.csv")
print(df.groupby("ciudad")["ingresos"].sum())
print(df.groupby("ciudad")["ingresos"].agg(["count", "mean", "max"]))
print(df.groupby(["ciudad", "categoria"])["ventas"].sum())
```

Salida:

```text
ciudad
Cuenca       1700
Guayaquil    5400
Quito        3450
Name: ingresos, dtype: int64
           count    mean   max
ciudad                        
Cuenca         2   850.0   900
Guayaquil      2  2700.0  3000
Quito          2  1725.0  1800
ciudad     categoria
Cuenca     Hogar         40
           Ropa          60
Guayaquil  Hogar        120
           Ropa         200
Quito      Hogar         90
           Ropa         110
Name: ventas, dtype: int64
```

**Cómo escribir una consulta.** Lee la pregunta y tradúcela por partes: «por ciudad» es el `groupby`; «los ingresos» es la columna; «total» es la operación. Si agrega «solo de la categoría Ropa», filtra antes de agrupar. Si pide «las tres mayores», ordena después.

El resultado de un `groupby` tiene como índice las claves del grupo. Por eso se accede con `.loc["Quito"]`, y `reset_index()` lo devuelve a columnas normales.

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

**Practica:** Agrupar por categoría (intermedio), en la sección Ejercicios.

**Practica:** ¿Qué imprime? (intermedio), en la sección Ejercicios.

**Practica:** Corregir un programa (avanzado), en la sección Ejercicios.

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

**Practica también:** Resumen por carrera, en la sección Ejercicios.

## Resumen del tema

- Series y DataFrame
- read_csv y to_csv
- loc e iloc
- Filtros con &, |, ~
- Columnas calculadas
- mask
- head, describe
- sort_values y groupby
