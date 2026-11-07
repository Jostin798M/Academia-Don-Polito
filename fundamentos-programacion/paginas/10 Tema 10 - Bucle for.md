# Tema 10 · Bucle for

**Objetivo del tema:** recorrer cualquier colección.

**Dónde está:** Primer parcial · 4 h de clase.

**Al terminar, puedes:**

- Recorrer listas, cadenas y rangos
- Usar range y enumerate según lo que necesites
- Aplicar los patrones acumulador, contador y construir lista
- Resolver algoritmos clásicos: mayor, menor y sin repetidos

**Regla de este tema:** Inicializa los acumuladores antes del bucle. No uses break, continue ni pass. Usa solo listas de un nivel.

**Apartados:**

- 10.1 Cómo funciona for
- 10.2 range
- 10.3 Elemento, índice o ambos
- 10.4 Patrones y traza vuelta por vuelta
- 10.5 Anidar
- 10.6 Mayor y menor
- 10.7 Listas sin repetidos
- 10.8 List comprehension

## 10.1 Cómo funciona for

### Qué hace for por dentro

`for nota in notas` significa: toma el primer elemento, ponle el nombre `nota`, ejecuta el bloque; toma el siguiente, ponle el mismo nombre, y repite. La variable no es un índice: **es el elemento**. No necesitas declararla antes, y al terminar conserva el último valor.

**Asignar a la variable no cambia la lista.** En cada vuelta, el nombre `n` apunta a un elemento. Si haces `n = n * 2`, ese nombre pasa a otro valor, pero la lista sigue igual. Es una de las confusiones más comunes.

```python
notas = [1, 2, 3]
for n in notas:
    n = n * 2
print(notas, n)
```

Salida:

```text
[1, 2, 3] 6
```

**No modifiques una lista mientras la recorres.** Si quitas elementos, los demás se desplazan y el bucle se salta alguno. Es mejor crear otra lista con lo que quieres conservar.

### for repite un bloque una vez por cada elemento

**La variable toma cada valor:** En cada vuelta, `nota` vale el siguiente elemento de la lista.

**El bloque se repite:** Todo lo indentado bajo el `for` se ejecuta en cada vuelta.

**Termina solo:** Cuando no quedan elementos, el programa sigue después del bucle.

**Elige un buen nombre:** Lista en plural, variable en singular: `for nota in notas`.

```python
notas = [7, 9, 6]
for nota in notas:
    print("Vuelta con", nota)
    print("El doble es", nota * 2)
print("Fin del bucle")
```

Salida:

```text
Vuelta con 7
El doble es 14
Vuelta con 9
El doble es 18
Vuelta con 6
El doble es 12
Fin del bucle
```

### for recorre cualquier secuencia: listas, cadenas y tuplas

**Una lista:** Cada vuelta toma una letra. `end=" "` evita el salto de línea.

**Una cadena:** Igual que una lista.

**Una tupla:** Cada vuelta toma un elemento.

```python
colores = ["rojo", "azul"]
for color in colores:
    print(color)
```

Salida:

```text
rojo
azul
```

```python
for letra in "Hola":
    print(letra, end=" ")
```

Salida:

```text
H o l a
```

```python
for dato in ("Ana", 19):
    print(dato)
```

Salida:

```text
Ana
19
```

## 10.2 range

### range es una regla de medir

`range(inicio, fin, paso)` describe una secuencia de enteros sin crearlos todos. El **final nunca se incluye**, por la misma razón que en las rebanadas: `range(0, n)` da exactamente `n` números. Para contar hacia atrás, el paso es negativo y el final queda un número más allá del último que quieres.

```python
print(list(range(5)))
print(list(range(2, 11, 2)))
print(list(range(5, 0, -1)))
print(list(range(3, 1)))
```

Salida:

```text
[0, 1, 2, 3, 4]
[2, 4, 6, 8, 10]
[5, 4, 3, 2, 1]
[]
```

**Si no sale nada,** revisa si el inicio ya está más allá del final. `range` no da error: simplemente queda vacío.

### range genera números: inicio, fin y paso

- **`range(5)`:** Se lee como: De 0 hasta antes de 5 · Números que genera (real): `[0, 1, 2, 3, 4]`
- **`range(2, 6)`:** Se lee como: De 2 hasta antes de 6 · Números que genera (real): `[2, 3, 4, 5]`
- **`range(0, 10, 3)`:** Se lee como: De 0 a 10, de 3 en 3 · Números que genera (real): `[0, 3, 6, 9]`
- **`range(10, 0, -2)`:** Se lee como: Hacia atrás, de 2 en 2 · Números que genera (real): `[10, 8, 6, 4, 2]`
- **`range(1, 1)`:** Se lee como: Inicio igual al fin · Números que genera (real): `[]`
- **`range(len(notas))`:** Se lee como: Las posiciones de una lista de 3 · Números que genera (real): `[0, 1, 2]`

El fin nunca se incluye, igual que en las rebanadas. Piensa: ¿cuántas vueltas da `for i in range(1, 11)`?

### range sirve para tablas, cuentas regresivas y saltos

**Piensa:** ¿Qué `range` usarías para los números pares del 2 al 20, incluido el 20?

```python
for i in range(1, 6):
    print(f"7 x {i} = {7 * i}")
for i in range(5, 0, -1):
    print(i, end=" ")
print("¡Despegue!")
```

Salida:

```text
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
7 x 4 = 28
7 x 5 = 35
5 4 3 2 1 ¡Despegue!
```

**Practica también:** Múltiplos, Índices: recorrer con range(len()), en la sección Ejercicios.

## 10.3 Elemento, índice o ambos

### Elemento, índice o ambos

Elige según lo que necesites saber en cada vuelta.

- **Solo el valor:** `for x in lista`. Es la forma más clara; úsala si puedes.
- **Solo la posición:** `for i in range(len(lista))`. Necesaria cuando se compara con el vecino o se recorren dos listas a la vez.
- **Los dos:** `for i, x in enumerate(lista)`. Evita escribir `lista[i]` todo el tiempo.

```python
letras = ["a", "b", "c"]
for i, x in enumerate(letras, 1):
    print(i, x)
```

Salida:

```text
1 a
2 b
3 c
```

**Comparar con el vecino.** Si usas `lista[i + 1]`, el recorrido debe terminar antes: `range(len(lista) - 1)`. Para cambiar valores dentro de la lista también necesitas el índice, porque `lista[i] = ...` sí la modifica.

```python
ventas = [5, 9, 7, 12]
for i in range(len(ventas) - 1):
    print(ventas[i + 1] - ventas[i])
for i in range(len(ventas)):
    ventas[i] = ventas[i] * 2
print(ventas)
```

Salida:

```text
4
-2
5
[10, 18, 14, 24]
```

### Recorre por elemento, salvo que necesites la posición

Solo el elemento: `for nombre in nombres`. Elemento y posición: `enumerate`. Índice solo cuando debes comparar con el vecino (`lista[i + 1]`) o recorrer dos listas a la vez.

**Por índice con range(len())**

```python
nombres = ["Ana", "Luis"]
for i in range(len(nombres)):
    print(i, nombres[i])
```

Salida:

```text
0 Ana
1 Luis
```

**Posición y elemento con enumerate**

```python
nombres = ["Ana", "Luis"]
for i, nombre in enumerate(nombres):
    print(i, nombre)
```

Salida:

```text
0 Ana
1 Luis
```

**Practica también:** Índices: listas paralelas, Índices: todas las posiciones de un valor, en la sección Ejercicios.

## 10.4 Patrones y traza vuelta por vuelta

### Los patrones que resuelven casi todo

La mayoría de ejercicios son combinaciones de estos patrones. Cuando leas un problema, intenta reconocerlos antes de programar.

- **Acumular:** sumar, multiplicar o unir. Inicia fuera, actualiza dentro.
- **Contar con condición:** un contador con un `if` dentro.
- **Filtrar:** crear una lista vacía y agregar solo lo que cumple.
- **Transformar:** crear otra lista con cada elemento modificado.
- **Buscar:** ver si algo aparece o dónde; muchas veces con `while`.

```python
notas = [4, 8, 6, 9]
suma = 0
aprobadas = []
for n in notas:
    suma += n
    if n >= 7:
        aprobadas.append(n)
print(suma, len(aprobadas), aprobadas)
```

Salida:

```text
27 2 [8, 9]
```

**Traza vuelta por vuelta.** Para el ejemplo anterior, la tabla sería:

- Vuelta 1: `n` = 4, `suma` = 4, `aprobadas` = []
- Vuelta 2: `n` = 8, `suma` = 12, `aprobadas` = [8]
- Vuelta 3: `n` = 6, `suma` = 18, `aprobadas` = [8]
- Vuelta 4: `n` = 9, `suma` = 27, `aprobadas` = [8, 9]

Hacer esta tabla con papel y lápiz es la forma más segura de resolver exámenes y encontrar errores.

### Tres patrones resuelven la mayoría de ejercicios

**Acumulador:** Empieza vacía y agrega con `append`.

**Contador:** Empieza en 0 y va sumando. Para multiplicar, empieza en 1.

**Construir una lista:** Suma 1 solo cuando se cumple una condición. `+= 1` es lo mismo que `= x + 1`.

```python
notas = [7, 9, 6]
suma = 0
for nota in notas:
    suma = suma + nota
print(suma)
```

Salida:

```text
22
```

```python
notas = [7, 4, 6]
aprobados = 0
for nota in notas:
    if nota >= 6:
        aprobados += 1
print(aprobados)
```

Salida:

```text
2
```

```python
notas = [7, 4, 6]
bajas = []
for nota in notas:
    if nota < 6:
        bajas.append(nota)
print(bajas)
```

Salida:

```text
[4]
```

**Practica:** Contar pares (fácil), en la sección Ejercicios.

**Practica:** Contar vocales (intermedio), en la sección Ejercicios.

**Practica:** Múltiplos (fácil), en la sección Ejercicios.

### Seguir las variables vuelta por vuelta evita errores

- **`antes`:** nota: `—` · suma: `0` · aprobados: `0`
- **`1`:** nota: `7` · suma: `7` · aprobados: `1`
- **`2`:** nota: `4` · suma: `11` · aprobados: `1`
- **`3`:** nota: `9` · suma: `20` · aprobados: `2`

```python
notas = [7, 4, 9]
suma = 0
aprobados = 0
for nota in notas:
    suma += nota
    if nota >= 6:
        aprobados += 1
print(suma, aprobados)
```

Salida:

```text
20 2
```

### Ejercicio: Racha de unos

Pide una secuencia de ceros y unos, separados por espacios. Recorriéndola una vez, muestra la mayor cantidad de unos seguidos.

**Salida esperada:**

```text
Secuencia: 0 1 1 0 1 1 1 0 0 1
3
```

## 10.5 Anidar

### Bucles anidados

Por cada vuelta del externo, el interno hace **todas** las suyas. Es como un reloj: el minutero da una vuelta completa por cada paso de la hora. El total de ejecuciones es el producto de ambos, y por eso los bucles anidados se vuelven lentos con muchos datos.

```python
for fila in range(1, 3):
    for columna in range(1, 4):
        print(fila, columna, end=" | ")
    print()
```

Salida:

```text
1 1 | 1 2 | 1 3 | 
2 1 | 2 2 | 2 3 |
```

**Dónde poner cada línea.** Lo que debe pasar una vez por fila, como el salto de línea o reiniciar un acumulador, va en el bucle externo. Lo que pasa por cada elemento va en el interno. La indentación decide esto, y un nivel mal puesto cambia por completo el resultado.

### Cada nivel anidado suma una indentación

**Error frecuente:** Una línea en el nivel equivocado: Python no da error, pero el resultado cambia. Más de dos o tres niveles es señal de que hay que simplificar.

```python
for fila in range(1, 4):
    for columna in range(1, 4):
        print(fila * columna, end=" ")
    print()
```

Salida:

```text
1 2 3 
2 4 6 
3 6 9
```

**Practica también:** Índices: comparar con el vecino, Índices: mejor par de días, Índices: ¿qué imprime?, en la sección Ejercicios.

## 10.6 Mayor y menor

### Hallar el mayor y el menor

`max` y `min` existen, pero conocer el algoritmo importa porque muchas veces necesitas algo más: la posición, un segundo dato asociado o el mayor de los que cumplen algo.

**La idea:** supón que el primero es el mejor, recorre el resto y reemplázalo cada vez que aparezca otro mejor. Nunca inicies en 0: si todos son negativos, el resultado sería incorrecto.

```python
nombres = ["Ana", "Luis", "Eva"]
notas = [7, 10, 9]
posicion = 0
for i in range(1, len(notas)):
    if notas[i] > notas[posicion]:
        posicion = i
print(nombres[posicion], notas[posicion])
```

Salida:

```text
Luis 10
```

Guardar la **posición** es más potente que guardar el valor: con ella puedes saber el valor y también cualquier otro dato en esa fila. Si usas `>`, ante un empate gana el primero; con `>=`, gana el último.

### El mayor se busca empezando por el primer elemento

**Piensa:** ¿Qué pasaría si empezáramos con `mayor = 0`?

```python
datos = [-3, -8, -1]
mayor = datos[0]
for numero in datos:
    if numero > mayor:
        mayor = numero
print(mayor, max(datos), min(datos))
```

Salida:

```text
-1 -1 -8
```

**Practica:** Mayor y su posición (intermedio), en la sección Ejercicios.

**Practica también:** Mayor racha de calor, en la sección Ejercicios.

## 10.7 Listas sin repetidos

### Quitar repetidos conservando el orden

Crea una lista nueva y agrega cada elemento solo si no está todavía. La lista nueva funciona como memoria de lo que ya viste.

```python
datos = [3, 1, 3, 2, 1]
unicos = []
for d in datos:
    if d not in unicos:
        unicos.append(d)
print(unicos)
```

Salida:

```text
[3, 1, 2]
```

`set` también quita repetidos, pero no garantiza el orden. `in` recorre la lista en cada vuelta: con pocos datos no se nota, pero con muchos sí. Más adelante verás que los diccionarios resuelven esto de manera más rápida.

### Revisar antes de agregar conserva el orden

**Conjuntos:** Un `set` guarda valores sin repetir y sin orden garantizado. Es breve, pero si el orden importa, usa el `for` con `not in`.

```python
datos = [3, 1, 3, 2, 1]
resultado = []
for elemento in datos:
    if elemento not in resultado:
        resultado.append(elemento)
print(resultado)
print(set(datos))
print(sorted(list(set(datos))))
```

Salida:

```text
[3, 1, 2]
{1, 2, 3}
[1, 2, 3]
```

**Practica también:** Palabras sin repetir, en la sección Ejercicios.

## 10.8 List comprehension

### List comprehension: una lista en una línea

Una comprensión es otra forma de escribir un patrón que ya conoces: filtrar o transformar. Se lee desde la expresión del inicio: «dame `x * 2` por cada `x` en `datos`, si `x` es par».

```python
datos = [1, 2, 3, 4]
dobles = []
for x in datos:
    if x % 2 == 0:
        dobles.append(x * 2)
print(dobles)
print([x * 2 for x in datos if x % 2 == 0])
```

Salida:

```text
[4, 8]
[4, 8]
```

**Dónde va el `if`.** Al final **filtra**, porque decide qué elementos entran. Al inicio, con `else`, **transforma**, porque decide qué valor toma cada elemento.

```python
datos = [1, 2, 3, 4]
print(["par" if x % 2 == 0 else "impar" for x in datos])
```

Salida:

```text
['impar', 'par', 'impar', 'par']
```

**Cuándo no usarla.** Si necesita varias condiciones o bucles, o si tienes que pensar para leerla, escribe el `for`. Sirve para crear listas, y no para ejecutar acciones como `print`.

### Una comprehension es un for escrito en una línea

Se lee: «n, para cada n en notas, si n >= 6». Regla del curso: solo se acepta si sabes reescribirla como un `for` normal.

**Con for**

```python
notas = [9, 5, 7, 4]
aprobadas = []
for nota in notas:
    if nota >= 6:
        aprobadas.append(nota)
print(aprobadas)
```

Salida:

```text
[9, 7]
```

**Con comprehension**

```python
notas = [9, 5, 7, 4]
aprobadas = [n for n in notas if n >= 6]
print(aprobadas)
dobles = [n * 2 for n in notas]
print(dobles)
```

Salida:

```text
[9, 7]
[18, 10, 14, 8]
```

**Practica:** De for a comprehension (intermedio), en la sección Ejercicios.

**Practica:** Mayor racha de calor (avanzado), en la sección Ejercicios.

### Ejercicio: Resumen de notas

A partir de `notas = [7.5, 4, 9, 6, 5.5, 10]`, muestra en una línea la suma, el promedio con un decimal, cuántas son aprobadas (6 o más) y la menor nota, sin usar `sum`, `min` ni `len`.

**Salida esperada:**

```text
42.0 7.0 4 4
```

## Resumen del tema

- Cómo funciona for
- Acumulador y contador
- Qué se puede recorrer
- Mayor y menor
- range
- Sin repetidos
- Elemento, índice o ambos
- Comprehension

**Próximo tema:** Tema 11 · Bucle while: repetir mientras se cumpla una condición.
