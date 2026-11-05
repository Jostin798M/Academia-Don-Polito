# Unidad 1 · Variables y Tipos de Datos

**Objetivo de la unidad:** guardar, convertir y mostrar datos, y trabajar con listas de un nivel.

**Al terminar, el estudiante puede:**

- Crear variables con nombres descriptivos y reconocer su tipo.
- Convertir entre texto y números.
- Manipular cadenas y listas con sus métodos más comunes.
- Generar valores aleatorios y mostrar resultados con f-strings.

**Nota de secuencia:** todavía no se han visto condicionales, bucles ni funciones, así que los ejemplos son lineales. Cada concepto se usa solo después de explicarlo.

---

## 1.1 Variables en Python

Una variable es un nombre que apunta a un valor. Python no pide declarar el tipo: lo deduce del valor asignado.

**Clasificación de los tipos de datos.** Estos son los tipos incluidos en Python que más se usan, agrupados por clase. Aquí solo hay que reconocerlos: cada uno se explica en su apartado.

- **Numéricos:** `int` para enteros, como `19`; `float` para decimales, como `8.75`; y `complex` para números complejos, como `2 + 3j`, que no se usan en este curso.
- **Booleanos:** `bool`, que solo puede ser `True` o `False`.
- **Texto:** `str`, como `"Ana"`. También es una secuencia: cada carácter tiene una posición.
- **Secuencias:** `list`, como `[7, 9, 6]`; `tuple`, como `(7, 9)`; y `range`, como `range(5)`. Guardan elementos en orden y se accede a ellos por índice.
- **Mapeos:** `dict`, como `{"nombre": "Ana"}`, que relaciona claves con valores.
- **Conjuntos:** `set`, como `{1, 2, 3}`, sin orden ni elementos repetidos.
- **Sin valor:** `None`, de tipo `NoneType`, que representa la ausencia de un valor.

En los ejemplos, `print()` muestra un valor en pantalla y `type()` indica de qué tipo es.

```python
nombre = "Ana"
edad = 19
promedio = 8.75
aprobado = True

print(nombre, type(nombre))
print(edad, type(edad))
print(promedio, type(promedio))
print(aprobado, type(aprobado))
```

Salida:

```text
Ana <class 'str'>
19 <class 'int'>
8.75 <class 'float'>
True <class 'bool'>
```

**Puntos clave (web del curso)**

- No necesitan declaración de tipo
- Nombres descriptivos
- Case sensitive

**Pregunta para la clase:** ¿`Nota` y `nota` son la misma variable?

**Respuesta esperada:** no. Python distingue mayúsculas de minúsculas (case sensitive).

## 1.2 Definir variables

Se asigna con `=`, que no significa «igual» sino «guarda a la derecha en el nombre de la izquierda». Por eso una variable puede usarse para calcular su propio valor nuevo.

```python
precio_unitario = 2.50
cantidad = 4
total = precio_unitario * cantidad
print(total)

total = total + 1
print(total)
```

Salida:

```text
10.0
11.0
```

Un nombre no puede empezar con un número ni contener espacios:

```python
2nota = 8
```

Error que muestra Python:

```text
SyntaxError: invalid decimal literal
```

**Puntos clave (web del curso)**

- Asignación con =
- Nombres descriptivos
- Case sensitive
- No requiere declarar tipo

**Error frecuente:** nombres como `x` o `dato1`. Comparar en clase `a = b * c` con `total = precio_unitario * cantidad`.

## 1.3 Convertir a otros tipos de datos

`input()` siempre devuelve texto, así que convertir tipos es de lo primero que hace falta.

```python
texto = "25"
print(texto + "5")
print(int(texto) + 5)

print(float("3.5"))
print(str(100) + " puntos")
print(int(7.9))
print(bool(0), bool(1), bool(""), bool("hola"))
```

Salida:

```text
255
30
3.5
100 puntos
7
False True False True
```

Lectura desde teclado, para mostrar en vivo:

```python
edad = int(input("¿Cuántos años tienes? "))
print("El próximo año tendrás", edad + 1)
```

**Puntos clave (web del curso)**

- int() para enteros
- float() para decimales
- str() para texto
- bool() para booleanos

**Error frecuente:** convertir un texto que no representa un número.

```python
print(int("hola"))
```

Error que muestra Python:

```text
ValueError: invalid literal for int() with base 10: 'hola'
```

**Pregunta para la clase:** ¿qué devuelve `int(7.9)`, 7 u 8?

**Respuesta esperada:** 7. `int()` recorta los decimales, no redondea.

## 1.4 f-strings y formato

Las f-strings insertan valores dentro de un texto. Son la forma recomendada en el curso.

```python
nombre = "Ana"
nota = 8.6666
print(f"Hola {nombre}")
print(f"Nota: {nota:.2f}")
print(f"El doble es {nota * 2:.1f}")
print(f"{nombre:>8}|{nota:8.1f}|")
print("Hola {}, tu nota es {:.1f}".format(nombre, nota))
```

Salida:

```text
Hola Ana
Nota: 8.67
El doble es 17.3
     Ana|     8.7|
Hola Ana, tu nota es 8.7
```

**Puntos clave (web del curso)**

- f"Hola {nombre}"
- Formateo de números
- Expresiones dentro de {}
- Alternativa: .format()

**Error frecuente:** olvidar la `f` delante de las comillas. Se imprime literalmente `Hola {nombre}`.

## 1.5 Manipulaciones de strings

Los métodos de texto devuelven una cadena nueva: la original no cambia.

```python
correo = "  Ana.Perez@ESPOL.edu.ec  "

limpio = correo.strip().lower()
print(limpio)
print(correo)
print(limpio.upper())
print(limpio.replace("espol.edu.ec", "fiec"))
```

Salida:

```text
ana.perez@espol.edu.ec
  Ana.Perez@ESPOL.edu.ec  
ANA.PEREZ@ESPOL.EDU.EC
ana.perez@fiec
```

`len()` dice cuántos caracteres tiene un texto y `.count()` cuántas veces aparece algo. `.capitalize()` deja la primera letra en mayúscula, e `.isdigit()` responde si el texto tiene solo dígitos.

```python
palabra = "banana"
print(len(palabra))
print(palabra.count("a"))
print(palabra.capitalize())
print("2026".isdigit(), "20a6".isdigit())
```

Salida:

```text
6
3
Banana
True False
```

También se puede acceder a partes del texto por posición (slicing). Las posiciones empiezan en 0.

```python
materia = "Programacion"
print(materia[0], materia[-1])
print(materia[0:4])
print(materia[::-1])
```

Salida:

```text
P n
Prog
noicamargorP
```

**Puntos clave (web del curso)**

- .upper() y .lower()
- .replace()
- .strip()

**Error frecuente:** escribir `correo.lower()` sin guardar el resultado y esperar que `correo` cambie.

**Actividad integradora:** a partir de `"  juan perez  "`, generar el correo `juan.perez@espol.edu.ec` y mostrarlo en una frase con f-string.

```python
nombre = "  juan perez  "
correo = nombre.strip().replace(" ", ".") + "@espol.edu.ec"
print(f"Correo asignado: {correo}")
```

Salida:

```text
Correo asignado: juan.perez@espol.edu.ec
```

## 1.6 Definir una lista

Una lista es una colección ordenada y modificable. En este curso solo se ven listas de un nivel, es decir, sin listas dentro de listas.

```python
notas = [7, 9, 6]
print(notas[0], notas[-1])
print(len(notas))

notas.append(10)
print(notas)

notas.remove(6)
print(notas)

ultima = notas.pop()
print(ultima, notas)
```

Salida:

```text
7 6
3
[7, 9, 6, 10]
[7, 9, 10]
10 [7, 9]
```

Con listas de números, `sum()` calcula la suma, y `max()` y `min()` encuentran el mayor y el menor.

```python
notas = [7, 9, 6, 10]
print(sum(notas), max(notas), min(notas))
print(sum(notas) / len(notas))
```

Salida:

```text
32 10 6
8.0
```

Dividir un texto produce una lista, y unir una lista produce un texto. Por eso `.split()` y `.join()` se ven aquí.

```python
correo = "ana.perez@espol.edu.ec"
partes = correo.split("@")
print(partes)
print(partes[0])
print(" | ".join(partes))
```

Salida:

```text
['ana.perez', 'espol.edu.ec']
ana.perez
ana.perez | espol.edu.ec
```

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

**Puntos clave (web del curso)**

- .split() y .join()
- Crear con []
- Acceso por índice
- Métodos: append, remove, pop
- len() para longitud

**Pregunta para la clase:** en una lista de 3 elementos, ¿qué pasa con `notas[3]`?

**Respuesta esperada:** da `IndexError`. Los índices van de 0 a 2.

```python
notas = [7, 9, 6]
print(notas[3])
```

Error que muestra Python:

```text
IndexError: list index out of range
```

## 1.7 Buscar elemento en una lista

`in` responde si existe, `.index()` dice dónde está la primera aparición y `.count()` cuántas veces se repite.

```python
colores = ["rojo", "azul", "verde", "azul"]
print("azul" in colores)
print("negro" in colores)
print(colores.index("azul"))
print(colores.count("azul"))
```

Salida:

```text
True
False
1
2
```

Con repetidos, `.index()` solo encuentra el primero. Y si el elemento no existe, da error:

```python
colores = ["rojo", "azul"]
print(colores.index("negro"))
```

Error que muestra Python:

```text
ValueError: list.index(x): x not in list
```

**Puntos clave (web del curso)**

- Operador in
- .index() para posición
- .count() para repetidos
- Manejo de errores

**Cómo evitar el error:** comprobar antes con `in`, y actuar según la respuesta. Tomar esa decisión requiere `if`, que es lo primero de la Unidad 2.

## 1.8 Valores aleatorios

El módulo `random` genera valores al azar. `seed` fija la secuencia para que un ejemplo dé siempre lo mismo, útil para corregir ejercicios.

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

**Puntos clave (web del curso)**

- randint(a, b)
- choice(lista)
- choices(lista, k)
- sample(lista, k)
- shuffle(lista)

**Diferencias que suelen preguntar:**

- `randint(1, 6)` incluye el 1 y el 6.
- `choices` puede repetir elementos y necesita escribir `k=3`. `sample` no repite.
- `shuffle` cambia la propia lista y devuelve `None`: `lista = random.shuffle(lista)` deja la lista en `None`.

---

## Ejercicios

### Ejercicio Basico - Variables y Tipos de Datos

**Dificultad:** Fácil

Ejercicio introductorio sobre declaracion de variables, tipos de datos basicos (int, float, str, bool) y operaciones simples.

[Abrir en Colab](https://colab.research.google.com/drive/1Im_in899j7PS8_gLldZs9k8ELvYnRj_o?usp=sharing)



### Ejercicio Intermedio - Variables y Tipos de Datos

**Dificultad:** Intermedio

Ejercicio sobre conversion de tipos, operaciones con strings, formateo de texto y manipulacion de variables.

[Abrir en Colab](https://colab.research.google.com/drive/1Im_in899j7PS8_gLldZs9k8ELvYnRj_o?usp=sharing)



### Ejercicio Avanzado - Variables y Tipos de Datos

**Dificultad:** Avanzado

Ejercicio avanzado sobre tipos de datos complejos, slicing de strings, expresiones compuestas y buenas practicas.

[Abrir en Colab](https://colab.research.google.com/drive/1Im_in899j7PS8_gLldZs9k8ELvYnRj_o?usp=sharing)
