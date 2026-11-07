# Tema 15 · NumPy: vectores y matrices

**Objetivo del tema:** operar con vectores y matrices.

**Dónde está:** Segundo parcial · 3 h de clase.

**Al terminar, puedes:**

- Crear arreglos y explicar en qué se diferencian de una lista
- Operar y filtrar sin bucles
- Crear matrices y seleccionar filas, columnas y celdas
- Resumir una matriz por filas o por columnas con axis

**Regla de este tema:** Resuelve con operaciones de NumPy y sin bucles, salvo que el enunciado lo pida. import numpy as np al inicio.

**Apartados:**

- 15.1 Lista o arreglo
- 15.2 Operar y filtrar
- 15.3 Matrices
- 15.4 Resúmenes por eje
- 15.5 Operar y transformar matrices

## 15.1 Lista o arreglo

### Por qué existe NumPy

Una lista es flexible: cada elemento puede ser de cualquier tipo, y por eso cada uno se guarda aparte, con información adicional. Un arreglo de NumPy guarda **un solo tipo de dato** en un bloque continuo de memoria. Ocupa menos, y permite algo que cambia la forma de programar: **operar sobre todo el arreglo a la vez**.

```python
import numpy as np
lista = [1, 2, 3]
arreglo = np.array([1, 2, 3])
print(lista * 2)
print(arreglo * 2)
print(arreglo.dtype, arreglo.shape)
```

Salida:

```text
[1, 2, 3, 1, 2, 3]
[2 4 6]
int64 (3,)
```

La misma operación tiene otro significado: `* 2` en una lista la repite, y en un arreglo multiplica cada elemento. Si mezclas tipos, NumPy los convierte a uno común: `np.array([1, 2.5])` queda en `float`, y si hay un texto, todo pasa a texto.

### Una lista y un arreglo responden distinto

- **`x * 2`:** Con `lista = [1, 2, 3]`: `[1, 2, 3, 1, 2, 3]` · Con `arreglo = np.array([1, 2, 3])`: `array([2, 4, 6])`
- **`x + x`:** Con `lista = [1, 2, 3]`: `[1, 2, 3, 1, 2, 3]` · Con `arreglo = np.array([1, 2, 3])`: `array([2, 4, 6])`
- **`x + 1`:** Con `lista = [1, 2, 3]`: `TypeError` · Con `arreglo = np.array([1, 2, 3])`: `array([2, 3, 4])`
- **`x > 1`:** Con `lista = [1, 2, 3]`: `TypeError` · Con `arreglo = np.array([1, 2, 3])`: `array([False,  True,  True])`
- **`sum(x)`:** Con `lista = [1, 2, 3]`: `6` · Con `arreglo = np.array([1, 2, 3])`: `6`

Un arreglo opera elemento a elemento. Una lista repite, concatena o directamente da error.

### Un arreglo guarda elementos de un mismo tipo

**Piensa:** ¿`astype(int)` redondea?

```python
import numpy as np
notas = np.array([7.456, 8.123, 9.999])
print(notas, notas.dtype)
print(notas.round(1))
print(notas.astype(int))
mezcla = np.array([1, 2.5, 3])
print(mezcla, mezcla.dtype)
```

Salida:

```text
[7.456 8.123 9.999] float64
[ 7.5  8.1 10. ]
[7 8 9]
[1.  2.5 3. ] float64
```

### NumPy trae funciones para crear arreglos rápido

- **`np.array([3, 1, 2])`:** Crea: Desde una lista · Resultado real: `array([3, 1, 2])`
- **`np.arange(0, 10, 3)`:** Crea: Como `range` · Resultado real: `array([0, 3, 6, 9])`
- **`np.linspace(0, 1, 5)`:** Crea: 5 valores igualmente espaciados · Resultado real: `array([0.  , 0.25, 0.5 , 0.75, 1.  ])`
- **`np.zeros(3)`:** Crea: Ceros · Resultado real: `array([0., 0., 0.])`
- **`np.ones(3, dtype=int)`:** Crea: Unos enteros · Resultado real: `array([1, 1, 1])`
- **`np.full(3, 7)`:** Crea: Un mismo valor repetido · Resultado real: `array([7, 7, 7])`

### NumPy trae las estadísticas listas para usar

- **`notas.sum()` / `notas.mean()`:** Qué calcula: Suma y promedio · Resultado real: `(31.0, 7.75)`
- **`notas.max()` / `notas.min()`:** Qué calcula: Mayor y menor · Resultado real: `(9.0, 6.0)`
- **`notas.argmax()`:** Qué calcula: Posición del mayor · Resultado real: `1`
- **`len(notas)`:** Qué calcula: Cantidad de elementos · Resultado real: `4`
- **`np.arange(0, 10, 2)`:** Qué calcula: Como `range`, pero da un arreglo · Resultado real: `array([0, 2, 4, 6, 8])`
- **`np.zeros(3)`:** Qué calcula: Arreglo de ceros · Resultado real: `array([0., 0., 0.])`

**Practica también:** Estadísticas de un arreglo, en la sección Ejercicios.

## 15.2 Operar y filtrar

### Vectorizar: pensar sin bucles

En vez de recorrer cada elemento, describes la operación para el arreglo completo. Internamente el bucle sigue existiendo, pero corre en un código muy rápido escrito en C.

**Filtrar con máscaras.** Una comparación produce un arreglo de `bool` del mismo tamaño, llamado máscara. Al usarlo como índice, se quedan los elementos con `True`.

```python
import numpy as np
notas = np.array([4, 8, 6, 9])
mascara = notas >= 7
print(mascara)
print(notas[mascara])
print(mascara.sum())
print(notas[(notas >= 5) & (notas < 9)])
```

Salida:

```text
[False  True False  True]
[8 9]
2
[8 6]
```

Fíjate en dos detalles. Contar es sumar la máscara, porque `True` vale 1. Y para combinar condiciones se usan `&` y `|`, cada condición entre paréntesis, porque `and` y `or` no trabajan elemento por elemento.

### Las operaciones se aplican elemento a elemento

Operar con un solo número lo aplica a todos (broadcasting). Dos vectores deben tener el mismo tamaño.

**Entre dos vectores y con un número**

```python
import numpy as np
precios = np.array([10, 20, 30])
cantidades = np.array([2, 1, 3])
print(precios * cantidades)
print(precios * 1.15)
print((precios * cantidades).sum())
```

Salida:

```text
[20 20 90]
[11.5 23.  34.5]
130
```

**Tamaños distintos**

```python
import numpy as np
a = np.array([1, 2, 3])
b = np.array([1, 2])
print(a + b)
```

Error que muestra Python:

```text
ValueError: operands could not be broadcast together with shapes (3,) (2,)
```

### Una condición sobre un arreglo sirve para filtrar

**Truco útil:** Al sumar un arreglo de `True` y `False`, cada `True` vale 1: así se cuenta cuántos cumplen la condición, sin bucle.

```python
import numpy as np
notas = np.array([7.5, 4, 9, 5.5, 8])
aprobadas = notas >= 6
print(aprobadas)
print(notas[aprobadas])
print(notas[notas < 6])
print((notas >= 6).sum())
```

Salida:

```text
[ True False  True False  True]
[7.5 9.  8. ]
[4.  5.5]
3
```

### Ejercicio: Precios con descuento

Con `precios = np.array([12.5, 8, 30, 4.75, 15])`, aplica un 20 % de descuento a todos y redondea a 2 decimales. Muestra los precios nuevos, cuántos quedaron por debajo de `10` y el total. Sin bucles.

**Salida esperada:**

```text
[10.   6.4 24.   3.8 12. ]
2
56.2
```

### Ejercicio: Índice de un equipo

Con `alturas = np.array([180, 215, 176, 200])` en centímetros y `pesos = np.array([69, 104, 70, 85])` en kilos, calcula el índice de cada jugador, sin bucles. Muestra el arreglo redondeado a un decimal y cuántos están sobre 25.

**Salida esperada:**

```text
[21.3 22.5 22.6 21.2]
0
```

**Practica también:** Filtrar temperaturas, en la sección Ejercicios.

## 15.3 Matrices

### Matrices

Una matriz es un arreglo de dos dimensiones, y se accede con `m[fila, columna]`. Cada rebanada indica qué parte de ese eje quieres; `:` significa «todo». `shape` da sus dimensiones, siempre con las filas primero.

```python
import numpy as np
m = np.array([[1, 2, 3], [4, 5, 6]])
print(m.shape)
print(m[1, 2])
print(m[0, :])
print(m[:, 1])
print(m[:, 1:])
```

Salida:

```text
(2, 3)
6
[1 2 3]
[2 5]
[[2 3]
 [5 6]]
```

**Una rebanada es una vista, no una copia.** Si la modificas, cambias también el arreglo original. Es distinto de las listas, y lo hace rápido. Para trabajar aparte, usa `.copy()`.

### Una matriz es un arreglo con filas y columnas

**Se crea con una lista de listas:** Cada lista interna es una fila. Todas deben tener el mismo largo.

**`shape` da la forma:** Una tupla (filas, columnas): aquí `(3, 4)`.

**`ndim` y `size`:** Cantidad de dimensiones y total de elementos.

**Ejemplo: notas de 3 estudiantes en 4 evaluaciones:** Fila = estudiante; columna = evaluación.

```python
import numpy as np
notas = np.array([
    [8, 7, 9, 6],
    [5, 6, 7, 8],
    [9, 9, 8, 10],
])
print(notas)
print(notas.shape, notas.ndim, notas.size)
```

Salida:

```text
[[ 8  7  9  6]
 [ 5  6  7  8]
 [ 9  9  8 10]]
(3, 4) 2 12
```

### En una matriz se indica [fila, columna]

- **`notas[0, 2]`:** Selecciona: Fila 0, columna 2: una celda · Resultado real: `9`
- **`notas[1]`:** Selecciona: Toda la fila 1 · Resultado real: `array([5, 6, 7, 8])`
- **`notas[:, 0]`:** Selecciona: Toda la columna 0 · Resultado real: `array([8, 5, 9])`
- **`notas[-1, -1]`:** Selecciona: Última fila, última columna · Resultado real: `10`
- **`notas[0:2, 1:3]`:** Selecciona: Filas 0 y 1, columnas 1 y 2 · Resultado real: `array([[7, 9],`
- **`notas[3, 0]`:** Selecciona: Una fila que no existe · Resultado real: `[6, 7]])`

Los dos puntos solos (`:`) significan «todas»: `notas[:, 0]` es todas las filas de la columna 0.

## 15.4 Resúmenes por eje

### El eje indica lo que se colapsa

`axis` suele confundir, pero tiene una lectura simple: es la dimensión que **desaparece**. `axis=0` recorre de arriba abajo y da un resultado por columna; `axis=1` recorre de izquierda a derecha y da un resultado por fila.

```python
import numpy as np
notas = np.array([[7, 8, 9], [5, 6, 10]])
print(notas.sum(axis=0))
print(notas.mean(axis=1))
print(notas.max())
print(notas.argmax(axis=1))
```

Salida:

```text
[12 14 19]
[8. 7.]
10
[2 2]
```

Si las filas son estudiantes y las columnas exámenes, `axis=1` da el promedio de cada estudiante y `axis=0` el de cada examen. `argmax` da la **posición** del mayor, equivalente al patrón que aprendiste con bucles.

### axis=0 resume cada columna; axis=1, cada fila

**Matriz (3 × 4)**

**axis=0 · BAJA POR COLUMNAS**

**axis=1 · CRUZA POR FILAS**

```python
axis=0
```

```text
o axis=1
```

```text
[[8 7 9  6]
 [5 6 7  8]
 [9 9 8 10]]
```

```text
sum → 4 valores
uno por evaluación
```

```text
sum → 3 valores
uno por estudiante
```

```python
import numpy as np
notas = np.array([[8, 7, 9, 6], [5, 6, 7, 8], [9, 9, 8, 10]])
print(notas.sum())
print(notas.sum(axis=0))
print(notas.mean(axis=1))
```

Salida:

```text
92
[22 22 24 24]
[7.5 6.5 9. ]
```

### Cada pregunta sobre la matriz es un resumen con axis

- **Promedio de cada estudiante:** Código: `notas.mean(axis=1)` · Resultado real: `array([7.5, 6.5, 9. ])`
- **Mejor nota de cada evaluación:** Código: `notas.max(axis=0)` · Resultado real: `array([ 9,  9,  9, 10])`
- **¿Qué estudiante tiene mejor promedio?:** Código: `notas.mean(axis=1).argmax()` · Resultado real: `2`
- **Nota más baja de toda la matriz:** Código: `notas.min()` · Resultado real: `5`
- **Cuántas notas son menores que 7:** Código: `(notas < 7).sum()` · Resultado real: `3`
- **Aprobadas por estudiante (≥ 7):** Código: `(notas >= 7).sum(axis=1)` · Resultado real: `array([3, 2, 4])`

**Practica también:** Resumen por filas y columnas, en la sección Ejercicios.

## 15.5 Operar y transformar matrices

### Operar entre matrices

`*` multiplica elemento por elemento, mientras que `@` hace el producto matricial del álgebra lineal, que combina filas con columnas. Para el segundo, el número de columnas de la primera debe coincidir con el número de filas de la segunda.

**Difusión.** NumPy puede operar con formas diferentes extendiendo la pequeña cuando es compatible: es lo que permite sumar un número a una matriz, o una fila a cada fila.

```python
import numpy as np
m = np.array([[1, 2], [3, 4]])
print(m * m)
print(m @ m)
print(m + 10)
print(m + np.array([10, 20]))
print(m.T)
print(m.reshape(4))
```

Salida:

```text
[[ 1  4]
 [ 9 16]]
[[ 7 10]
 [15 22]]
[[11 12]
 [13 14]]
[[11 22]
 [13 24]]
[[1 3]
 [2 4]]
[1 2 3 4]
```

`reshape` cambia la forma sin cambiar los datos, por lo que el total de elementos debe mantenerse.

### Las operaciones también se aplican celda por celda

**Broadcasting:** `pesos` tiene 4 valores, uno por columna: NumPy lo aplica a cada fila. Así se calcula una nota final ponderada sin bucles.

```python
import numpy as np
notas = np.array([[8, 7, 9, 6], [5, 6, 7, 8], [9, 9, 8, 10]])
pesos = np.array([0.2, 0.2, 0.3, 0.3])
print(notas + 1)
print(notas * pesos)
print((notas * pesos).sum(axis=1))
```

Salida:

```text
[[ 9  8 10  7]
 [ 6  7  8  9]
 [10 10  9 11]]
[[1.6 1.4 2.7 1.8]
 [1.  1.2 2.1 2.4]
 [1.8 1.8 2.4 3. ]]
[7.5 6.7 9. ]
```

### Una matriz se puede transponer, reorganizar o multiplicar

- **`m.T`:** Qué hace: Transpuesta: filas a columnas · Resultado real: `[[1, 3], [2, 4]]`
- **`v.reshape(2, 3)`:** Qué hace: Reorganiza 6 valores en 2 × 3 · Resultado real: `[[0, 1, 2], [3, 4, 5]]`
- **`m * m`:** Qué hace: Multiplica celda por celda · Resultado real: `[[1, 4], [9, 16]]`
- **`m @ m`:** Qué hace: Producto de matrices · Resultado real: `[[7, 10], [15, 22]]`
- **`v.reshape(4, 2)`:** Qué hace: 4 × 2 = 8: no alcanzan 6 valores · Resultado real: `ValueError`

Con `m = [[1, 2], [3, 4]]` y `v = np.arange(6)`. No confundir `*` (celda por celda) con `@` (producto matricial).

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo.

```python
import numpy as np
m = np.array([[2, 4, 6], [1, 3, 5]])
print(m.shape)
print(m[1, 2], m[0, -1])
print(m.sum(axis=0))
print(m.max(axis=1))
print(m[m > 3])
```

### Ejercicio: Ventas semanales

Una tienda registra ventas de 3 productos (filas) durante 5 días (columnas): `[[5, 8, 6, 7, 9], [2, 3, 4, 2, 1], [10, 12, 9, 11, 13]]`. Muestra el total por producto, el total por día, el día con más ventas (como posición) y cuántas celdas superan 8.

**Salida esperada:**

```text
[35 12 55]
[17 23 19 20 23]
1
6
```

### Ejercicio: Nota final ponderada

Con la matriz de notas `[[8, 7, 9, 6], [5, 6, 7, 8], [9, 9, 8, 10]]` y los pesos `[0.2, 0.2, 0.3, 0.3]`, calcula la nota final de cada estudiante (redondeada a 2 decimales), cuántos aprobaron con 7 o más y la posición del mejor. Sin bucles.

**Salida esperada:**

```text
[7.5 6.7 9. ]
2
2
```

## Resumen del tema

- Lista o arreglo
- Matrices: forma y shape
- Crear arreglos
- Índices [fila, columna]
- Operaciones elemento a elemento
- axis=0 y axis=1
- Filtrar con condiciones
- Producto con @

**Próximo tema:** Tema 16 · Pandas: tablas, archivos CSV, filtros y grupos.
