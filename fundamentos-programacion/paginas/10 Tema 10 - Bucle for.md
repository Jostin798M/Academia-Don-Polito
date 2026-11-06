# Tema 10 · Bucle for

**Objetivo del tema:** recorrer cualquier colección.

**Dónde está:** Unidad 2 (Estructuras de Control) · Primer parcial · 4 h de clase.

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

**Practica también:** Múltiplos (U2-03), Índices: recorrer con range(len()) (U2-15), en la sección Ejercicios.

## 10.3 Elemento, índice o ambos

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

**Practica también:** Índices: listas paralelas (U2-16), Índices: todas las posiciones de un valor (U2-17), en la sección Ejercicios.

## 10.4 Patrones y traza vuelta por vuelta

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

**Practica:** Contar pares (fácil) está en la sección Ejercicios como U2-02.

**Practica:** Contar vocales (intermedio) está en la sección Ejercicios como U2-07.

**Practica:** Múltiplos (fácil) está en la sección Ejercicios como U2-03.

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

## 10.5 Anidar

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

**Practica también:** Índices: comparar con el vecino (U2-18), Índices: mejor par de días (U2-20), Índices: ¿qué imprime? (U2-21), en la sección Ejercicios.

## 10.6 Mayor y menor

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

**Practica:** Mayor y su posición (intermedio) está en la sección Ejercicios como U2-05.

**Practica también:** Mayor racha de calor (U2-11), en la sección Ejercicios.

## 10.7 Listas sin repetidos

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

**Practica también:** Palabras sin repetir (U2-06), en la sección Ejercicios.

## 10.8 List comprehension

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

**Practica:** De for a comprehension (intermedio) está en la sección Ejercicios como U2-09.

**Practica:** Mayor racha de calor (avanzado) está en la sección Ejercicios como U2-11.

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
