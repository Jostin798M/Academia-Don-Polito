# Tema 8 · Listas y tuplas

**Objetivo del tema:** guardar y manipular varios datos.

**Dónde está:** Unidad 1 (Variables y Tipos de Datos) · Primer parcial · 3 h de clase.

**Al terminar, puedes:**

- Crear listas, acceder por posición y modificarlas
- Usar los métodos de listas y saber cuáles cambian la lista
- Distinguir listas, tuplas y cadenas
- Generar valores aleatorios con random

**Regla de este tema:** Solo listas de un nivel: sin listas dentro de listas. Todavía sin bucles: se ven a partir del tema 9.

**Apartados:**

- 8.1 Definir y modificar listas
- 8.2 split, join y buscar
- 8.3 Tuplas
- 8.4 Valores aleatorios
- 8.5 Repaso con traza y depuración

## 8.1 Definir y modificar listas

**Trabajar con índices.** Cada elemento tiene dos posiciones: desde el inicio, empezando en `0`, y desde el final, empezando en `-1`.

```text
valor:              "Ana"  "Luis"  "Marta"  "Pedro"
índice positivo:      0      1       2        3
índice negativo:     -4     -3      -2       -1
```

Con un índice también se puede cambiar un elemento. `.pop(i)` quita y devuelve el de esa posición, e `.insert(i, x)` coloca uno nuevo antes de ella. En ambos casos, los elementos siguientes cambian de posición.

```python
nombres = ["Ana", "Luis", "Marta", "Pedro"]
nombres[1] = "Lucas"
print(nombres)

quitado = nombres.pop(2)
print(quitado, nombres)

nombres.insert(0, "Sofia")
print(nombres)
```

Salida:

```text
['Ana', 'Lucas', 'Marta', 'Pedro']
Marta ['Ana', 'Lucas', 'Pedro']
['Sofia', 'Ana', 'Lucas', 'Pedro']
```

Para intercambiar dos elementos se necesita una variable auxiliar: si no, uno de los dos valores se pierde. Y como un índice debe ser entero, para hallar la posición del centro se usa `//`, la división que descarta los decimales.

```python
letras = ["a", "b", "c", "d", "e"]
guardado = letras[0]
letras[0] = letras[-1]
letras[-1] = guardado
print(letras)
print(letras[len(letras) // 2])
print(letras[::2])
```

Salida:

```text
['e', 'b', 'c', 'd', 'a']
c
['e', 'c', 'a']
```

### Una lista guarda valores en orden y se puede modificar

**Se crea con corchetes:** `[7, 9, 6]`. La lista vacía es `[]`.

**Mismos índices que las cadenas:** `notas[0]` es el primero y `notas[-1]` el último.

**Es mutable:** A diferencia de una cadena, se puede cambiar un elemento: `notas[1] = 10`.

**Puede mezclar tipos:** `["Ana", 19, True]` es válida. En el curso, solo listas de un nivel.

```python
notas = [7, 9, 6]
print(notas[0], notas[-1], len(notas))
notas[1] = 10
print(notas)
ficha = ["Ana", 19, True]
print(ficha, type(ficha))
print(notas[3])
```

Error que muestra Python:

```text
IndexError: list index out of range
```

### Algunos métodos cambian la lista; otros solo informan

- **`notas.append(10)`:** Qué hace: Agrega al final · ¿Cambia la lista?: Sí · notas después (empieza en [7, 9, 6]): `[7, 9, 6, 10]`
- **`notas.insert(0, 5)`:** Qué hace: Inserta en una posición · ¿Cambia la lista?: Sí · notas después (empieza en [7, 9, 6]): `[5, 7, 9, 6, 10]`
- **`notas.remove(9)`:** Qué hace: Quita la primera aparición de un valor · ¿Cambia la lista?: Sí · notas después (empieza en [7, 9, 6]): `[5, 7, 6, 10]`
- **`notas.pop()`:** Qué hace: Saca y devuelve el último · ¿Cambia la lista?: Sí · notas después (empieza en [7, 9, 6]): `[5, 7, 6]`
- **`notas.pop(0)`:** Qué hace: Saca y devuelve el de esa posición · ¿Cambia la lista?: Sí · notas después (empieza en [7, 9, 6]): `[7, 6]`
- **`len(notas)`, `sum(notas)`:** Qué hace: Cantidad y suma · ¿Cambia la lista?: No · notas después (empieza en [7, 9, 6]): `(2, 13)`
- **`max(notas)`, `min(notas)`:** Qué hace: Mayor y menor · ¿Cambia la lista?: No · notas después (empieza en [7, 9, 6]): `(7, 6)`

Las filas se ejecutan en orden, una tras otra, sobre la misma lista.

### sort() cambia la lista; sorted() crea una nueva

Error frecuente: `lista = lista.sort()` deja la lista en `None`. Y ojo: las mayúsculas se ordenan antes que las minúsculas.

**Lista.sort() · cambia la original**

```python
notas = [7, 10, 6, 9]
notas.sort()
print(notas)
notas.sort(reverse=True)
print(notas)
resultado = notas.sort()
print(resultado)
```

Salida:

```text
[6, 7, 9, 10]
[10, 9, 7, 6]
None
```

**Sorted(lista) · devuelve una nueva**

```python
notas = [7, 10, 6, 9]
ordenadas = sorted(notas)
print(ordenadas)
print(notas)
nombres = ["luis", "Ana", "bea"]
print(sorted(nombres))
```

Salida:

```text
[6, 7, 9, 10]
[7, 10, 6, 9]
['Ana', 'bea', 'luis']
```

### copia = lista no copia: crea otro nombre

Con `=` las dos variables apuntan a la misma lista. Para una copia: `.copy()` o la rebanada completa `[:]`.

**Mismo objeto · cambian los dos**

```python
a = [1, 2, 3]
b = a
b.append(4)
print(a)
print(b)
```

Salida:

```text
[1, 2, 3, 4]
[1, 2, 3, 4]
```

**Copia real · independientes**

```python
a = [1, 2, 3]
b = a.copy()
c = a[:]
b.append(4)
print(a)
print(b, c)
```

Salida:

```text
[1, 2, 3]
[1, 2, 3, 4] [1, 2, 3]
```

### Varias operaciones de texto también sirven con listas

- **`a + b`:** Qué hace: Une dos listas en una nueva · Resultado real: `[1, 2, 3, 4]`
- **`a * 3`:** Qué hace: Repite la lista · Resultado real: `[1, 2, 1, 2, 1, 2]`
- **`n[1:3]`:** Qué hace: Rebanada, igual que en texto · Resultado real: `[8, 2]`
- **`n[::-1]`:** Qué hace: La lista al revés · Resultado real: `[9, 2, 8, 5]`
- **`n[-2:]`:** Qué hace: Los dos últimos · Resultado real: `[2, 9]`
- **`sum(n) / len(n)`:** Qué hace: Promedio · Resultado real: `6.0`
- **`list("hola")`:** Qué hace: Una lista con cada letra · Resultado real: `['h', 'o', 'l', 'a']`

Con `a = [1, 2]`, `b = [3, 4]` y `n = [5, 8, 2, 9]`.

**Practica:** Lista de notas (fácil) está en la sección Ejercicios como U1-04.

**Practica también:** Índices: leer y cambiar una lista (U1-15), Mover elementos al inicio (U1-12), en la sección Ejercicios.

## 8.2 split, join y buscar

### split convierte texto en lista y join hace lo contrario

`split` pasa de texto a lista y `join` hace el camino inverso: `"ana.perez@espol.edu.ec"` con `.split("@")` da `['ana.perez', 'espol.edu.ec']`, y `" | ".join(...)` da `"ana.perez | espol.edu.ec"`.

```python
correo = "ana.perez@espol.edu.ec"
partes = correo.split("@")
print(partes)
print(" | ".join(partes))
print("uno dos  tres".split())
```

Salida:

```text
['ana.perez', 'espol.edu.ec']
ana.perez | espol.edu.ec
['uno', 'dos', 'tres']
```

### in, index y count responden preguntas distintas

- **`"azul" in colores`:** Pregunta que responde: ¿Existe? · Resultado real: `True`
- **`"negro" not in colores`:** Pregunta que responde: ¿No existe? · Resultado real: `True`
- **`colores.index("azul")`:** Pregunta que responde: ¿Dónde está la primera aparición? · Resultado real: `1`
- **`colores.count("azul")`:** Pregunta que responde: ¿Cuántas veces se repite? · Resultado real: `2`
- **`colores.index("negro")`:** Pregunta que responde: Si no existe… · Resultado real: `ValueError`

Lista de ejemplo: `colores = ["rojo", "azul", "verde", "azul"]`. Para evitar el error, pregunta antes con `in` y decide con `if`, como en el tema 7.

**Practica:** Contar una palabra exacta (intermedio) está en la sección Ejercicios como U1-07.

**Practica también:** Índices: rebanadas con salto (U1-18), Índices: ¿qué imprime? (U1-19), Renovar un código de producto (U1-11), Índices: intercambiar posiciones (U1-16), en la sección Ejercicios.

## 8.3 Tuplas

### Una tupla es como una lista que no se puede modificar

**Se crea con paréntesis:** `("Guayaquil", 2026)`. Con un solo elemento lleva coma: `(5,)`.

**Se lee igual que una lista:** Índices, rebanadas, `len`, `in`, `count` e `index` funcionan igual.

**Es inmutable:** No tiene `append` ni `remove`, y no se puede asignar a una posición.

**Se puede desempaquetar:** `ciudad, anio = lugar` reparte los valores en variables.

```python
lugar = ("Guayaquil", 2026)
print(lugar[0], len(lugar), type(lugar))
ciudad, anio = lugar
print(ciudad, anio)
print(type((5)), type((5,)))
lugar[1] = 2027
```

Error que muestra Python:

```text
TypeError: 'tuple' object does not support item assignment
```

### Cadena, lista y tupla: parecidas, pero no iguales

- **Se escribe:** Cadena `str`: `"abc"` · Lista `list`: `[1, 2, 3]` · Tupla `tuple`: `(1, 2, 3)`
- **Contiene:** Cadena `str`: Solo caracteres · Lista `list`: Cualquier valor · Tupla `tuple`: Cualquier valor
- **¿Se puede modificar?:** Cadena `str`: No · Lista `list`: Sí · Tupla `tuple`: No
- **Índices y rebanadas:** Cadena `str`: Sí · Lista `list`: Sí · Tupla `tuple`: Sí
- **`len`, `in`, `count`, `index`:** Cadena `str`: Sí · Lista `list`: Sí · Tupla `tuple`: Sí
- **`append`, `remove`, `sort`:** Cadena `str`: No · Lista `list`: Sí · Tupla `tuple`: No
- **Úsala para:** Cadena `str`: Texto · Lista `list`: Datos que crecen o cambian · Tupla `tuple`: Datos fijos que van juntos

## 8.4 Valores aleatorios

### import trae herramientas que no vienen cargadas

**Qué es seed:** `random.seed(7)` fija la secuencia: el mismo programa da siempre el mismo resultado. Por eso la plataforma puede corregir ejercicios con azar.

```python
import random
random.seed(7)
nombres = ["Ana", "Luis", "Marta", "Pedro", "Sofía"]
print(random.randint(1, 6))
print(random.choice(nombres))
print(random.choices(nombres, k=3))
print(random.sample(nombres, 3))
random.shuffle(nombres)
print(nombres)
```

Salida:

```text
3
Luis
['Luis', 'Ana', 'Sofía']
['Ana', 'Marta', 'Pedro']
['Pedro', 'Marta', 'Sofía', 'Luis', 'Ana']
```

### Cada función de random resuelve algo distinto

- **`randint(1, 6)`:** Qué hace: Entero al azar entre dos límites · Lo que suelen preguntar: Incluye el 1 y el 6
- **`choice(lista)`:** Qué hace: Un elemento al azar · Lo que suelen preguntar: Devuelve un solo valor
- **`choices(lista, k=3)`:** Qué hace: Varios elementos · Lo que suelen preguntar: Puede repetir; hay que escribir `k=`
- **`sample(lista, 3)`:** Qué hace: Varios elementos · Lo que suelen preguntar: No repite
- **`shuffle(lista)`:** Qué hace: Desordena la propia lista · Lo que suelen preguntar: Devuelve `None`: no guardes su resultado
- **`random()`:** Qué hace: Decimal entre 0 y 1 · Lo que suelen preguntar: Nunca llega a 1

**Practica:** Sorteo de exposiciones (intermedio) está en la sección Ejercicios como U1-09.

## 8.5 Repaso con traza y depuración

**Practica:** ¿Qué imprime? (intermedio) está en la sección Ejercicios como U1-08.

**Practica:** Corregir un programa (avanzado) está en la sección Ejercicios como U1-13.

## Resumen del tema

- Crear y modificar listas
- split y join
- Métodos de listas
- Buscar: in, index, count
- Ordenar: sort y sorted
- Tuplas
- Copiar una lista
- Valores aleatorios

**Próximo tema:** Tema 9 · for y while: cuándo usar cada bucle.
