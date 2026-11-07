# Tema 8 · Listas y tuplas

**Objetivo del tema:** guardar y manipular varios datos.

**Dónde está:** Primer parcial · 3 h de clase.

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

### Una lista cambia, y eso lo cambia todo

Hasta ahora ningún dato cambiaba: los números y los textos solo se reemplazan. La lista es el primer tipo **mutable**: el mismo objeto puede modificarse. Eso la hace útil y también crea el error más famoso de este tema.

**Dos nombres, una sola lista.** `b = a` no copia nada. Crea otra etiqueta para la misma lista: lo que hagas por un nombre se ve por el otro. Para tener una copia independiente se necesita pedirla.

```python
a = [1, 2]
b = a
c = a[:]
b.append(3)
print(a, b, c)
print(a is b, a is c)
```

Salida:

```text
[1, 2, 3] [1, 2, 3] [1, 2]
True False
```

**Lo que modifica y lo que devuelve.** Esta es la pregunta que debes hacerte con cada método. `append`, `insert`, `remove`, `sort` y `reverse` cambian la lista y devuelven `None`. `sorted`, en cambio, crea una lista nueva y deja la original. Por eso `lista = lista.sort()` es un error clásico: pierdes tu lista y te queda `None`.

```python
notas = [7, 3, 9]
print(sorted(notas), notas)
resultado = notas.sort()
print(resultado, notas)
```

Salida:

```text
[3, 7, 9] [7, 3, 9]
None [3, 7, 9]
```

**`pop` hace las dos cosas:** quita y además devuelve lo que quitó, para poder usarlo. `remove` busca un valor y quita el primero que encuentra; falla si no existe.

**Posiciones que se mueven.** Al insertar o quitar, todo lo que está a la derecha cambia de posición. Si guardaste un índice antes, puede que ya no señale al mismo elemento.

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

**Practica:** Lista de notas (fácil), en la sección Ejercicios.

**Practica también:** Índices: leer y cambiar una lista, Mover elementos al inicio, en la sección Ejercicios.

## 8.2 split, join y buscar

### De texto a lista y de vuelta

Muchos programas siguen el mismo recorrido: reciben una línea de texto, la convierten en lista con `split`, trabajan con la lista y arman un texto con `join`. `join` se escribe al revés de lo que uno esperaría: el método es del **separador**, y recibe una lista de textos.

```python
texto = "marta,luis,ana"
nombres = texto.split(",")
nombres.sort()
print(" - ".join(nombres))
```

Salida:

```text
ana - luis - marta
```

Si la lista tiene números, `join` da error: solo une textos.

**Tres preguntas distintas.** `x in lista` pregunta si está; `lista.index(x)` pregunta dónde está, y falla si no está; `lista.count(x)` pregunta cuántas veces. Antes de usar `index`, asegúrate de que el dato existe.

```python
dias = ["lun", "mar", "lun"]
print("mar" in dias, "dom" in dias)
print(dias.index("lun"), dias.count("lun"))
print(dias.index("lun", 1))
```

Salida:

```text
True False
0 2
2
```

**Lo que se comparte con el texto.** `len`, índices, rebanadas e `in` funcionan igual en listas y en cadenas: ambas son secuencias. Lo que aprendiste en cadenas ya lo sabes aquí. La diferencia es que `lista[0] = x` funciona, pero `texto[0] = x` no.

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

**Practica:** Contar una palabra exacta (intermedio), en la sección Ejercicios.

### Ejercicio: ¿Son familia?

Con `personas = ["Xiomara Vera", "carlos leon", "ANA VERA", "Luis Ponce"]`, pide dos posiciones. Son familia si comparten apellido, sin distinguir mayúsculas. Muestra los dos nombres en forma de título y `Familia` o `Sin relación`.

**Salida esperada:**

```text
Primera: 0
Segunda: 2
Xiomara Vera
Ana Vera
Familia
```

**Practica también:** Índices: rebanadas con salto, Índices: ¿qué imprime?, Renovar un código de producto, Índices: intercambiar posiciones, en la sección Ejercicios.

## 8.3 Tuplas

### Tuplas: datos que van juntos

Una tupla parece una lista que no se puede modificar, pero la diferencia más útil es de intención. Una lista guarda **muchos datos del mismo tipo**, como las notas de un paralelo. Una tupla agrupa **varios datos sobre una misma cosa**, como un punto `(x, y)` o una fecha `(6, 11, 2026)`. Su inmutabilidad garantiza que nada la altere por accidente.

**Desempaquetar.** Es la forma natural de usarla, y es lo que sucede en un intercambio `a, b = b, a`.

```python
punto = (3, 4)
x, y = punto
print(x, y)
print((x ** 2 + y ** 2) ** 0.5)
```

Salida:

```text
3 4
5.0
```

**La coma es la que crea la tupla, no los paréntesis.** `(5)` es solo el número 5, y `(5,)` es una tupla con un elemento.

```python
print(type((5)), type((5,)))
```

Salida:

```text
<class 'int'> <class 'tuple'>
```

**Comparar tuplas.** Se comparan elemento por elemento, y el primero que difiere decide. Eso permite ordenar por varios criterios poniendo primero el más importante.

```python
print((8, "Ana") > (7, "Zoe"))
print((8, "Ana") < (8, "Zoe"))
```

Salida:

```text
True
True
```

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

### El azar de una computadora

Los números de `random` no son realmente azarosos: salen de una fórmula que, partiendo de un valor inicial llamado **semilla**, produce una secuencia que parece aleatoria. Si fijas la semilla, obtienes siempre la misma secuencia. Esto es muy útil para probar: un programa con azar se puede repetir.

```python
import random
random.seed(7)
print(random.randint(1, 6), random.randint(1, 6))
random.seed(7)
print(random.randint(1, 6), random.randint(1, 6))
```

Salida:

```text
3 2
3 2
```

**Qué función usar.** `randint(a, b)` incluye ambos extremos, a diferencia de `range`. `choice` elige uno de una lista, sin cambiarla. `shuffle` desordena la lista original y devuelve `None`. `sample` elige varios sin repetir y devuelve una lista nueva.

**`import`** trae herramientas que no se cargan siempre, para que los programas no usen memoria en lo que no necesitan. Se escribe una vez al inicio, y luego se usa `random.nombre`.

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

**Practica:** Sorteo de exposiciones (intermedio), en la sección Ejercicios.

## 8.5 Repaso con traza y depuración

### Cómo depurar con listas

Cuando un programa con listas falla, casi siempre ocurre alguno de estos tres errores:

- **`IndexError`:** el último índice válido es `len(lista) - 1`. Una lista de 5 no tiene posición 5.
- **`None` donde esperabas una lista:** guardaste el resultado de un método que modifica, como `sort` o `append`.
- **Una lista cambió sola:** en realidad dos nombres apuntan a ella.

**Para hacer la traza,** dibuja la lista con sus índices y actualízala con cada línea. Cuando algo se inserta o se quita, escribe de nuevo las posiciones.

```python
pila = [10, 20, 30]
pila.insert(1, 15)
print(pila)
quitado = pila.pop(0)
print(quitado, pila)
print(pila[len(pila) // 2])
```

Salida:

```text
[10, 15, 20, 30]
10 [15, 20, 30]
20
```

**Practica:** ¿Qué imprime? (intermedio), en la sección Ejercicios.

**Practica:** Corregir un programa (avanzado), en la sección Ejercicios.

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
