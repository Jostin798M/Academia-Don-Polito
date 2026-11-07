# Tema 12 · Funciones

**Objetivo del tema:** escribir funciones reutilizables.

**Dónde está:** Primer parcial · 4 h de clase.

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

### Para qué existen las funciones

Una función es un programa pequeño con nombre, que recibe datos y entrega un resultado. Tiene tres ventajas: **evita repetir** (si hay un error se corrige en un sitio), **da nombre a una idea** (`es_primo(n)` se entiende sin leer su código) y **divide un problema** en partes que se pueden probar por separado.

**Definir no es ejecutar.** `def` solo guarda las instrucciones. El cuerpo se ejecuta cada vez que se llama, y el programa continúa después donde estaba.

```python
def saludar(nombre):
    print("Hola", nombre)

print("Inicio")
saludar("Ana")
saludar("Luis")
print("Fin")
```

Salida:

```text
Inicio
Hola Ana
Hola Luis
Fin
```

**Parámetro y argumento.** El parámetro es el nombre en la definición, y el argumento es el valor enviado en la llamada. Al llamar, sucede algo equivalente a `nombre = "Ana"`.

**Diseña antes de programar.** Responde tres preguntas: ¿qué necesita recibir?, ¿qué entrega?, ¿cómo se llamará? Escribe un ejemplo de llamada con su resultado esperado y después el cuerpo.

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

### print muestra, return entrega

Es la diferencia más importante del tema. `print` muestra algo a la persona, pero el programa no lo puede usar. `return` **entrega un valor a quien llamó** y termina la función de inmediato. Sin `return`, la función devuelve `None`.

```python
def doble_print(x):
    print(x * 2)

def doble_return(x):
    return x * 2

a = doble_print(5)
b = doble_return(5)
print(a, b)
print(doble_return(5) + 1)
```

Salida:

```text
10
None 10
11
```

**La regla.** Una función que calcula no imprime: devuelve el resultado, y quien la llama decide qué hacer con él (mostrarlo, sumarlo, guardarlo). Separa el cálculo de la presentación para reutilizarla.

**`return` termina la función.** Nada después de él se ejecuta. Se puede usar para salir apenas se conoce la respuesta, y así evitar un `if` anidado. Pero revisa que **todos los caminos** devuelvan algo: si uno no lo hace, devuelve `None` sin avisarte.

```python
def signo(n):
    if n > 0:
        return "positivo"
    if n < 0:
        return "negativo"

print(signo(3), signo(0))
```

Salida:

```text
positivo None
```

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

**Practica:** Saludar (fácil), en la sección Ejercicios.

**Practica:** ¿Qué imprime? (intermedio), en la sección Ejercicios.

**Practica también:** Área y perímetro, en la sección Ejercicios.

## 12.3 Parámetros y formas de llamar

### Formas de llamar

**Por posición:** el orden decide a qué parámetro va cada valor. **Por nombre:** se indica explícitamente, y el orden no importa. Es más claro cuando hay varios parámetros o cuando un valor por sí solo no explica nada, como `True`.

**Valores por defecto.** Un parámetro con valor por defecto se puede omitir. Estos parámetros van al final, porque si no Python no sabría a cuál corresponde cada valor.

```python
def precio_final(precio, descuento=0, iva=0.15):
    return round(precio * (1 - descuento) * (1 + iva), 2)

print(precio_final(100))
print(precio_final(100, 0.1))
print(precio_final(100, iva=0))
print(precio_final(iva=0, precio=50, descuento=0.5))
```

Salida:

```text
115.0
103.5
100
25.0
```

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

**Practica:** Precio con descuento (fácil), en la sección Ejercicios.

## 12.4 Varios valores y reutilizar

### Devolver varios valores y combinar funciones

`return a, b` devuelve **una** tupla, que se puede desempaquetar al recibirla. Conviene hacerlo si los valores se calculan juntos, pero si son más de tres, probablemente la función hace demasiado.

```python
def extremos(lista):
    return min(lista), max(lista)

menor, mayor = extremos([7, 3, 9])
print(menor, mayor)
```

Salida:

```text
3 9
```

**Componer.** El resultado de una función puede ser el argumento de otra. Se ejecuta desde adentro hacia afuera. Por eso importa que cada una haga una sola cosa: `dias_entre` no sabe de bisiestos, solo usa la función que sí sabe.

```python
def cuadrado(x):
    return x * x

def hipotenusa(a, b):
    return (cuadrado(a) + cuadrado(b)) ** 0.5

print(hipotenusa(3, 4))
```

Salida:

```text
5.0
```

**Función que llama a función.** Cuando una función llama a otra, la primera queda en espera y continúa al recibir el resultado. Para la traza, sigue las llamadas como si fueran capas.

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

**Practica:** Resumen de notas (intermedio), en la sección Ejercicios.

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

**Practica también:** Separar un registro, Separar una fecha, Factura en partes, Generar un usuario, Índices: primero y último, Índices: buscar una posición, Índices: mayor y menor con posición, Índices: rotar a la derecha, en la sección Ejercicios.

## 12.5 Variables locales

### Lo que pasa dentro se queda dentro

Las variables creadas en una función son **locales**: aparecen al llamarla y desaparecen al terminar. Por eso dos funciones pueden usar `total` sin interferir entre ellas, y es lo que permite entender cada función por separado.

```python
def calcular():
    resultado = 10
    return resultado

resultado = 1
calcular()
print(resultado)
```

Salida:

```text
1
```

**No uses variables de afuera.** Una función puede leer una variable global, pero así depende de algo oculto: no se entiende ni se prueba sola, y su resultado cambia si alguien toca esa variable. Pasa todo por parámetro. Es regla del curso.

**El caso de las listas.** Si recibes un número y lo cambias, afuera no se nota. Si recibes una lista y usas `append`, sí, porque ambos nombres apuntan a la misma lista. Pero si reasignas el parámetro (`lista = [...]`), solo cambias el nombre local.

```python
def agregar(lista):
    lista.append(1)

def reemplazar(lista):
    lista = [99]

datos = []
agregar(datos)
reemplazar(datos)
print(datos)
```

Salida:

```text
[1]
```

Modificar lo que recibiste puede sorprender a quien llama. Salvo que ese sea el objetivo, crea y devuelve una lista nueva.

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

**Practica:** Quitar una variable externa (intermedio), en la sección Ejercicios.

## 12.6 Funciones booleanas

### Funciones booleanas

Una función que responde sí o no se nombra como una pregunta (`es_primo`, `tiene_digito`) y se usa directamente en un `if`, que queda casi como una frase. Puedes devolver la comparación misma, sin escribir un `if`.

```python
def es_par(n):
    return n % 2 == 0

print(es_par(4))
if es_par(7):
    print("par")
else:
    print("impar")
```

Salida:

```text
True
impar
```

**Buscar con salida temprana.** Si encuentras la respuesta dentro de un bucle, un `return` termina la función enseguida. Sin `break` se resuelve de forma muy limpia, pero el `return False` va **después** del bucle: solo se sabe que no está cuando se ha revisado todo.

```python
def tiene_negativo(numeros):
    for n in numeros:
        if n < 0:
            return True
    return False

print(tiene_negativo([3, -1]), tiene_negativo([3, 1]))
```

Salida:

```text
True False
```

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

**Practica:** Función booleana (fácil), en la sección Ejercicios.

### Ejercicio: Número perfecto

Escribe `es_perfecto(n)`, para un entero mayor que 1: es verdadero si la suma de sus divisores propios es igual a `n`. Luego `perfectos(limite)`, que devuelve los perfectos hasta ese número. Prueba con: `print(es_perfecto(6), es_perfecto(8)) ; print(perfectos(500))`

**Salida esperada:**

```text
True False
[6, 28, 496]
```

## 12.7 Buenas prácticas e IA

### Escribir funciones que se puedan mantener

- **Una función, una tarea.** Si para describirla necesitas usar «y», probablemente son dos.
- **Pruébala por separado.** Antes de usarla, llámala con casos normales y extremos: lista vacía, cero, valor repetido.
- **Pocas líneas.** Si no cabe en una pantalla, divídela.
- **Sin efectos ocultos.** No imprimas ni pidas datos dentro de una función de cálculo.

**Trabajar con IA.** Una IA puede escribir código que parece correcto y no lo es, o que usa cosas que no conoces. Úsala para preguntar o revisar, y no para evitar pensar. Antes de aceptar código, hazte tres preguntas: ¿puedo explicar cada línea?, ¿funciona con los casos extremos?, ¿respeta lo que pide el ejercicio? En un examen, sin ayuda, solo tendrás lo que hayas aprendido.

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

**Practica:** Revisar código de una IA (intermedio), en la sección Ejercicios.

**Practica:** Corregir un programa (avanzado), en la sección Ejercicios.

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
