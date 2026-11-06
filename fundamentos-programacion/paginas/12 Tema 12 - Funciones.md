# Tema 12 · Funciones

**Objetivo del tema:** escribir funciones reutilizables.

**Dónde está:** Unidad 3 (Funciones) · Primer parcial · 4 h de clase.

**Al terminar, puedes:**

- Definir funciones con parámetros obligatorios y con valor por defecto
- Distinguir print de return y devolver uno o varios valores
- Explicar por qué una función no debe usar variables externas
- Revisar de forma crítica el código generado por una IA

**Regla de este tema:** Toda función recibe sus datos por parámetro y entrega su resultado con return. No uses variables externas, ni input ni print dentro de la función.

**Apartados:**

- 12.1 Anatomía de una función
- 12.2 print o return
- 12.3 Parámetros y formas de llamar
- 12.4 Varios valores y reutilizar
- 12.5 Variables locales
- 12.6 Funciones booleanas
- 12.7 Buenas prácticas e IA

## 12.1 Anatomía de una función

### Ya usas funciones y métodos desde el tema 4

- **Función de Python:** Cómo se escribe: `nombre(datos)` · Ejemplos que ya conoces: `print()`, `len()`, `type()`, `int()`, `round()`, `sorted()`
- **Método:** Cómo se escribe: `valor.nombre(datos)` · Ejemplos que ya conoces: `texto.upper()`, `lista.append(x)`, `texto.split(",")`
- **Función de un módulo:** Cómo se escribe: `modulo.nombre(datos)` · Ejemplos que ya conoces: `random.randint(1, 6)`, `random.choice(lista)`
- **Función propia:** Cómo se escribe: La defines con `def` · Ejemplos que ya conoces: `saludar("Ana")`, `aprobo(7.5)`: lo nuevo de este tema

Un método pertenece a un tipo de dato: `upper` es de las cadenas y `append` de las listas. Por eso `[1, 2].upper()` da error.

### def define la función; llamarla la ejecuta

**Anatomía:** `def` + nombre descriptivo + parámetros entre paréntesis + dos puntos. El cuerpo va indentado. `return` entrega el resultado. Definirla no la ejecuta: se ejecuta al llamarla.

```python
def saludar(nombre):
    return f"Hola, {nombre}"
mensaje = saludar("Ana")
print(mensaje)
print(saludar("Luis"))
```

Salida:

```text
Hola, Ana
Hola, Luis
```

### Al llamar, el argumento llega al parámetro

**Parámetro:** El nombre entre paréntesis en el `def`: `base`, `altura`.

**Argumento:** El valor que se pasa al llamar: `4` y `3`.

**La llamada salta al cuerpo:** Python ejecuta el cuerpo con `base = 4` y `altura = 3`.

**return vuelve con el resultado:** La llamada `area(4, 3)` se reemplaza por `12` y el programa sigue.

```python
def area(base, altura):
    print("Calculando con", base, altura)
    return base * altura
print("Antes de llamar")
resultado = area(4, 3)
print("Resultado:", resultado)
print("Otra vez:", area(2, 5))
```

Salida:

```text
Antes de llamar
Calculando con 4 3
Resultado: 12
Calculando con 2 5
Otra vez: 10
```

## 12.2 print o return

### print muestra en pantalla; return entrega un valor

Una función sin `return` devuelve `None`: el 5 aparece en pantalla, pero no queda guardado. Con `return`, el resultado se puede seguir usando.

**Solo imprime**

```python
def suma_con_print(a, b):
    print(a + b)
resultado = suma_con_print(2, 3)
print(resultado)
```

Salida:

```text
5
None
```

**Retorna**

```python
def suma_con_return(a, b):
    return a + b
resultado = suma_con_return(2, 3)
print(resultado * 10)
```

Salida:

```text
50
```

### Después de return, la función ya no sigue

**return sale de inmediato:** Las líneas que vienen después dentro de la función no se ejecutan.

**Sin return, devuelve None:** Toda función devuelve algo; si no lo dices, es `None`.

**Estilo del curso: un solo return al final:** Guarda el resultado en una variable y retórnala al terminar: se lee mejor.

```python
def doble(n):
    return n * 2
    print("Esto nunca se ve")
def sin_resultado(n):
    n * 2
print(doble(4))
print(sin_resultado(4))
```

Salida:

```text
8
None
```

**Practica:** Saludar (fácil) está en la sección Ejercicios como U3-01.

**Practica:** ¿Qué imprime? (intermedio) está en la sección Ejercicios como U3-07.

**Practica también:** Área y perímetro (U3-02), en la sección Ejercicios.

## 12.3 Parámetros y formas de llamar

### Un parámetro con valor por defecto se puede omitir

**Orden incorrecto:** Los obligatorios van primero.

```python
def calcular_precio(valor, iva=0.15, descuento=0):
    return round(valor * (1 - descuento) * (1 + iva), 2)
print(calcular_precio(100))
print(calcular_precio(100, 0.12))
print(calcular_precio(100, descuento=0.10))
```

Salida:

```text
115.0
112.0
103.5
```

```text
def mal(iva=0.15, valor):
    return valor * iva
```

```text
SyntaxError: parameter without a default follows parameter with a default
```

### Una función se puede llamar por posición o por nombre

- **`precio(100)`:** Cómo se reparten los datos: `valor = 100`, `iva` toma su valor por defecto · Resultado real: `115.0`
- **`precio(100, 0.12)`:** Cómo se reparten los datos: Por posición: el segundo va a `iva` · Resultado real: `112.0`
- **`precio(iva=0, valor=100)`:** Cómo se reparten los datos: Por nombre: el orden no importa · Resultado real: `100`
- **`precio(100, iva=0.12)`:** Cómo se reparten los datos: Mezcla: primero los posicionales · Resultado real: `112.0`
- **`precio()`:** Cómo se reparten los datos: Falta un obligatorio · Resultado real: `TypeError`
- **`precio(100, 0.12, 5)`:** Cómo se reparten los datos: Sobra un argumento · Resultado real: `TypeError`

**Practica:** Precio con descuento (fácil) está en la sección Ejercicios como U3-03.

## 12.4 Varios valores y reutilizar

### Una función puede devolver varios valores en una tupla

```python
def minimo_y_maximo(numeros):
    return min(numeros), max(numeros)
resultado = minimo_y_maximo([4, 9, 1])
print(resultado, type(resultado))
menor, mayor = minimo_y_maximo([4, 9, 1])
print(f"Menor: {menor}, mayor: {mayor}")
```

Salida:

```text
(1, 9) <class 'tuple'>
Menor: 1, mayor: 9
```

**Error frecuente:** desempaquetar en otro número de variables.

```python
def dos_valores():
    return 1, 2
a, b, c = dos_valores()
```

Error que muestra Python:

```text
ValueError: not enough values to unpack (expected 3, got 2)
```

**Practica:** Resumen de notas (intermedio) está en la sección Ejercicios como U3-05.

### Una función puede usar otras funciones

**Divide el problema:** Cada función hace una sola tarea pequeña y fácil de probar.

**Combínalas:** `total` llama a `subtotal` y a `con_iva` en vez de repetir sus cálculos.

**Si algo cambia, se arregla en un lugar:** Cambiar el cálculo del IVA solo exige tocar `con_iva`.

```python
def subtotal(precio, cantidad):
    return precio * cantidad
def con_iva(valor, tasa=0.15):
    return round(valor * (1 + tasa), 2)
def total(precio, cantidad):
    return con_iva(subtotal(precio, cantidad))
print(subtotal(2.5, 4))
print(total(2.5, 4))
```

Salida:

```text
10.0
11.5
```

### Una función puede recorrer una lista que recibe

**Todo junto:** Parámetro con la lista, un parámetro por defecto, un bucle con `if` y un solo `return` al final. Es la forma de casi todos los ejercicios del curso.

```python
def contar_aprobados(notas, minima=6):
    cantidad = 0
    for nota in notas:
        if nota >= minima:
            cantidad += 1
    return cantidad
print(contar_aprobados([7, 4, 9, 6]))
print(contar_aprobados([7, 4, 9, 6], 7))
```

Salida:

```text
3
2
```

**Practica también:** Separar un registro (U3-06), Separar una fecha (U3-10), Factura en partes (U3-11), Generar un usuario (U3-12), Índices: primero y último (U3-14), Índices: buscar una posición (U3-15), Índices: mayor y menor con posición (U3-16), Índices: rotar a la derecha (U3-17), en la sección Ejercicios.

## 12.5 Variables locales

### Lo que se crea dentro de una función no existe fuera

**Variable local:** Se crea dentro de la función y desaparece al terminar la llamada.

**Los parámetros también son locales:** `valor` solo existe mientras se ejecuta la función.

**Para sacar un dato, usa return:** Intentar leer una variable local desde fuera da `NameError`.

```python
def calcular(valor):
    interno = valor * 10
    return interno
resultado = calcular(3)
print(resultado)
print(interno)
```

Error que muestra Python:

```text
NameError: name 'interno' is not defined
```

### Todo dato que la función necesita entra por parámetro

Ambos dan lo mismo, pero el de la izquierda depende de algo que no se ve en la llamada: si `tasa` cambia en otra parte, el resultado cambia sin aviso.

**No recomendado · variable externa**

```python
tasa = 0.15
def calcular_iva(valor):
    return valor * tasa
print(calcular_iva(100))
```

Salida:

```text
15.0
```

**Versión del curso**

```python
def calcular_iva(valor, tasa):
    return valor * tasa
print(calcular_iva(100, 0.15))
```

Salida:

```text
15.0
```

**Practica:** Quitar una variable externa (intermedio) está en la sección Ejercicios como U3-08.

## 12.6 Funciones booleanas

### Una función booleana responde una pregunta

**Error frecuente:** Escribir `if condicion: return True else: return False` cuando basta con `return condicion`.

```python
def es_par(numero):
    return numero % 2 == 0
def aprobo(nota, minima=6):
    return nota >= minima
print(es_par(10), es_par(7))
print(aprobo(7.5), aprobo(5), aprobo(5, 5))
```

Salida:

```text
True False
True False True
```

### Con nombre, una condición larga se lee sola

**Antes y ahora:** Es el programa de edad del tema 11. La condición larga del `while` ahora tiene nombre, y el bucle se lee como una frase.

```python
def es_edad_valida(texto):
    return texto.isdigit() and 0 < int(texto) < 120
intentos = ["abc", "-3", "25"]
i = 0
while not es_edad_valida(intentos[i]):
    i = i + 1
print(f"Edad aceptada: {intentos[i]}")
```

Salida:

```text
Edad aceptada: 25
```

### Una función puede decidir y devolver un solo resultado

**Un solo return:** Cada rama guarda su resultado en `categoria`, y un único `return` al final lo entrega. Es más fácil de seguir que un `return` en cada rama.

```python
def clasificar(nota):
    if nota >= 9:
        categoria = "Excelente"
    elif nota >= 6:
        categoria = "Aprobado"
    else:
        categoria = "Reprobado"
    return categoria
print(clasificar(9.5), clasificar(7), clasificar(4))
```

Salida:

```text
Excelente Aprobado Reprobado
```

**Practica:** Función booleana (fácil) está en la sección Ejercicios como U3-04.

## 12.7 Buenas prácticas e IA

### Una buena función se entiende sin leer su cuerpo

- **Nombre con verbo o pregunta:** Ejemplo: `calcular_total`, `es_valido` · Por qué: Dice qué hace sin leer el código
- **Una sola tarea:** Ejemplo: `subtotal` no imprime ni pide datos · Por qué: Es fácil de probar y reutilizar
- **Datos por parámetro:** Ejemplo: `calcular_iva(valor, tasa)` · Por qué: No depende de variables externas
- **Resultado con `return`:** Ejemplo: `return total` · Por qué: Quien llama decide qué hacer con él
- **`input` y `print` fuera:** Ejemplo: Pedir y mostrar en el programa principal · Por qué: La función sirve con cualquier dato

### La IA ayuda, pero no reemplaza entender el código

**Regla práctica:** Si no puedes explicar línea por línea lo que entregas, todavía no terminaste.

```python
def promedio(notas):
    return sum(notas) / len(notas)
print(promedio([8, 9, 7]))
print(promedio([]))
```

Error que muestra Python:

```text
ZeroDivisionError: division by zero
```

### Un buen prompt da contexto y restricciones

Actividad: pidan la misma función con los dos prompts, comparen los resultados y busquen un caso en el que falle.

**Prompt vago**

```text
hazme una funcion de notas
```

**Prompt claro**

```text
Estoy en un curso inicial de Python.
Escribe una función llamada aprobo
que reciba una nota y una nota mínima
con valor por defecto 6, y devuelva
True o False. No uses variables
globales. Explica cada línea y dame
dos ejemplos de llamada.
```

**Practica:** Revisar código de una IA (intermedio) está en la sección Ejercicios como U3-09.

**Practica:** Corregir un programa (avanzado) está en la sección Ejercicios como U3-13.

### Ejercicio: Estadísticas de una lista

Implementa `estadisticas(numeros)` que recibe una lista y retorna el mayor, el menor y el promedio redondeado a 2 decimales, sin usar `max`, `min` ni `sum`. Llámala con `[7, 3.5, 9, 6]` y desempaqueta el resultado.

**Salida esperada:**

```text
9 3.5 6.38
```

## Resumen del tema

- Funciones que ya usabas
- Varios valores de retorno
- def y llamada
- Variables locales
- print o return
- Funciones booleanas
- Parámetros por defecto
- Programar con IA

**Próximo tema:** Tema 13 · Diccionarios: datos con nombre en lugar de posición.
