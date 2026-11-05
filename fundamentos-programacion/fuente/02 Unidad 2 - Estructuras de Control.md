# Unidad 2 · Estructuras de Control

**Objetivo de la unidad:** tomar decisiones y repetir acciones con código claro, siguiendo las reglas de estilo del curso.

**Al terminar, el estudiante puede:**

- Usar `if`, `elif` y `else`, y combinar condiciones.
- Recorrer colecciones con `for` y repetir con `while`.
- Buscar el mayor y el menor valor sin funciones ya hechas.
- Escribir bucles que terminan por su condición, sin `break` ni banderas.

---

## 2.1 Condicionales if

Una condición es una pregunta que responde `True` o `False`. Se escribe comparando valores: `==` igual, `!=` distinto, `>`, `<`, `>=` y `<=`. Ojo: `=` guarda un valor, `==` compara.

```python
nota = 7
print(nota >= 6)
print(nota == 10)
print(nota != 10)
```

`if` ejecuta un bloque si la condición es verdadera. `elif` añade más casos y `else` cubre el resto. Solo se ejecuta un bloque.

```python
nota = 9.5
if nota >= 9:
    categoria = "Excelente"
elif nota >= 7:
    categoria = "Bueno"
elif nota >= 6:
    categoria = "Aprobado"
else:
    categoria = "Reprobado"
print(categoria)
```

Ahora sí se puede evitar el error de `.index()` que vimos en la Unidad 1:

```python
colores = ["rojo", "azul"]
buscado = "negro"
if buscado in colores:
    print(colores.index(buscado))
else:
    print("No está en la lista")
```

Las condiciones se combinan con `and`, `or` y `not`:

```python
edad = 20
tiene_matricula = True
print(edad >= 18 and tiene_matricula)
print(edad < 18 or not tiene_matricula)
```

**Puntos clave (web del curso)**

- if condicion:
- else:
- elif para múltiples casos
- Indentación correcta

**Error frecuente:** el orden de los `elif`. Si se empieza por `nota >= 6`, una nota de 9.5 se clasifica como «Aprobado».

**Otro error frecuente:** olvidar la indentación del bloque.

```python error
nota = 8
if nota > 6:
print("Aprobado")
```

## 2.2 Bucle for

`for` recorre una secuencia. Hay tres formas que se usan en el curso.

```python
for i in range(3):
    print("Vuelta", i)

for i in range(2, 10, 3):
    print("Rango con inicio, fin y paso:", i)

for nombre in ["Ana", "Luis"]:
    print("Hola", nombre)

for i, nombre in enumerate(["Ana", "Luis"]):
    print(i, nombre)
```

**Puntos clave (web del curso)**

- for i in range(n)
- for item in lista
- for i, item in enumerate()
- Rango con inicio y fin

**Pregunta para la clase:** ¿`range(3)` incluye el 3?

**Respuesta esperada:** no. Produce 0, 1 y 2.

## 2.3 Anidar estructuras

Las estructuras se pueden combinar. Cada nivel añade indentación, así que más de dos o tres niveles es señal de que hay que simplificar. En la Unidad 3 las funciones ayudarán a separarlo.

```python
notas = [9, 5, 7, 4]
aprobados = 0
for nota in notas:
    if nota >= 6:
        aprobados = aprobados + 1
print(f"Aprobados: {aprobados}")

for fila in range(1, 4):
    for columna in range(1, 4):
        print(fila * columna, end=" ")
    print()
```

**Puntos clave (web del curso)**

- if dentro de for
- for dentro de for
- Mantener indentación
- Evitar demasiados niveles

**Error frecuente:** poner una línea en un nivel de indentación equivocado, por ejemplo `aprobados = aprobados + 1` fuera del `if`. Python no da error, pero el resultado es incorrecto.

## 2.4 Buscar mayor y menor valor

Algoritmo clásico: se toma el primer elemento como referencia y se compara con el resto. Se empieza con el primero, y no con 0, porque con números negativos 0 daría un resultado falso.

```python
datos = [-3, -8, -1]
mayor = datos[0]
for numero in datos:
    if numero > mayor:
        mayor = numero
print(mayor, max(datos), min(datos))
```

Con empates, se guardan todas las posiciones del mayor:

```python
numeros = [5, 9, 2, 9]
mayor = numeros[0]
posiciones = []
for i, numero in enumerate(numeros):
    if numero > mayor:
        mayor = numero
        posiciones = [i]
    elif numero == mayor:
        posiciones.append(i)
print(posiciones)
```

**Puntos clave (web del curso)**

- Inicializar con primer elemento
- Comparar en bucle
- Manejar empates
- max() y min() built-in

## 2.5 Listas sin repetidos

Hay tres formas. La primera es la mejor para aprender y conserva el orden. `set` es breve, pero no garantiza el orden.

```python
datos = [3, 1, 3, 2, 1]
resultado = []
for elemento in datos:
    if elemento not in resultado:
        resultado.append(elemento)
print(resultado)
print(sorted(list(set(datos))))
print(list(dict.fromkeys(datos)))
```

**Puntos clave (web del curso)**

- Verificar antes de agregar
- Usar set() para eliminar
- list(set(lista))
- Mantener orden con dict

**Nota:** `dict.fromkeys` conserva el orden porque los diccionarios mantienen el orden de inserción. Los diccionarios se ven en la Unidad 4.

## 2.6 List comprehension

**Regla del curso:** se acepta solo si el estudiante entiende cómo funciona. Es una forma compacta de construir una lista a partir de otra.

```python
notas = [9, 5, 7, 4]

dobles = [nota * 2 for nota in notas]
aprobadas = [nota for nota in notas if nota >= 6]
print(dobles)
print(aprobadas)

aprobadas_con_for = []
for nota in notas:
    if nota >= 6:
        aprobadas_con_for.append(nota)
print(aprobadas_con_for)
```

**Puntos clave (web del curso)**

- [x for x in lista]
- Con condición: if
- Más compacto
- No abusar de complejidad

**Forma de comprobarlo en una evaluación:** pedir que reescriba su comprehension como un `for` normal. Si no puede, aún no la entiende.

## 2.7 Bucle while

`while` repite mientras la condición sea verdadera. **Regla del curso:** evitar banderas: la condición del bucle debe decir cuándo termina. En la Unidad 3 esa condición se escribirá con funciones booleanas.

```python
intentos = ["abc", "-3", "25"]
i = 0
while not (intentos[i].isdigit() and 0 < int(intentos[i]) < 120):
    print(f"Dato inválido: {intentos[i]}")
    i = i + 1
print(f"Edad aceptada: {intentos[i]}")
```

En clase, el mismo programa con el teclado:

```python norun
entrada = input("Edad: ")
while not (entrada.isdigit() and 0 < int(entrada) < 120):
    entrada = input("Dato inválido. Edad: ")
print(f"Edad aceptada: {entrada}")
```

**Puntos clave (web del curso)**

- while condicion:
- Evitar banderas
- Usar funciones booleanas
- Cuidado con bucles infinitos

**Error frecuente:** olvidar actualizar la variable de la condición (`i = i + 1`), lo que produce un bucle infinito. Se detiene con Ctrl+C.

## 2.8 Buenas prácticas en control de flujo

**Regla del curso:** no usar `break`, `pass` ni `continue`, porque dificultan seguir el flujo del código. La condición del bucle debe decir cuándo termina.

Versión no recomendada:

```python antipatron
numeros = [4, 7, -2, 9]
posicion = -1
for i in range(len(numeros)):
    if numeros[i] < 0:
        posicion = i
        break
print(posicion)
```

Versión del curso: la condición del `while` explica cuándo se detiene.

```python
numeros = [4, 7, -2, 9]
i = 0
while i < len(numeros) and numeros[i] >= 0:
    i = i + 1
print(i)
```

**Puntos clave (web del curso)**

- Evitar break
- Evitar continue
- Evitar pass
- Usar condiciones claras

**Pregunta para la clase:** en el ejemplo, ¿por qué `i < len(numeros)` va antes del `and`?

**Respuesta esperada:** porque `and` deja de evaluar si la primera parte es falsa. En el otro orden, `numeros[i]` daría `IndexError` al llegar al final.

---

## Ejercicios

{{EJERCICIOS 2}}
