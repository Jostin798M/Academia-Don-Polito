# Unidad 3 · Funciones

**Objetivo de la unidad:** escribir funciones reutilizables que reciban sus datos por parámetro y devuelvan resultados, y usar la IA con criterio.

**Al terminar, el estudiante puede:**

- Definir funciones con parámetros obligatorios y con valor por defecto.
- Devolver uno o varios valores.
- Explicar por qué una función no debe usar variables externas.
- Revisar de forma crítica el código generado por una IA.

**Nota de secuencia:** ya se conocen las condicionales y los bucles de la Unidad 2, así que las funciones pueden usarlos. Una función da nombre a lo que antes eran varias líneas sueltas.

---

## 3.1 Crear una función

Una función es un bloque de código con nombre que se puede reutilizar. Se define con `def` y no se ejecuta hasta que se la llama.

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

**Puntos clave (web del curso)**

- Palabra clave def
- Nombre descriptivo
- Paréntesis para parámetros
- Dos puntos e indentación

**Diferencia clave, `print` y `return`:** `print` muestra algo en pantalla; `return` entrega un valor a quien llamó la función. Una función sin `return` devuelve `None`.

```python
def suma_con_print(a, b):
    print(a + b)

def suma_con_return(a, b):
    return a + b

resultado1 = suma_con_print(2, 3)
resultado2 = suma_con_return(2, 3)
print(resultado1, resultado2)
```

Salida:

```text
5
None 5
```

**Prompt de la web para este momento:** «Explica la diferencia entre print() y return en Python».

## 3.2 Parámetros y valores por defecto

Un parámetro con valor por defecto se puede omitir al llamar a la función. Los obligatorios van primero.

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

Poner uno con valor por defecto antes de uno obligatorio es un error:

```python
def mal(iva=0.15, valor):
    return valor * iva
```

Error que muestra Python:

```text
SyntaxError: parameter without a default follows parameter with a default
```

**Puntos clave (web del curso)**

- Parámetros posicionales
- Parámetros con default
- Orden: obligatorios primero
- Llamada con nombre

**Nota:** el valor de `iva` del ejemplo es solo ilustrativo. Conviene ajustarlo a la tasa vigente si se usa con datos reales.

## 3.3 Retornar múltiples valores

Python permite devolver varios valores separados por comas. En realidad devuelve una tupla, que se puede desempaquetar.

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

**Puntos clave (web del curso)**

- return valor1, valor2
- Desempaquetado: a, b = funcion()
- Tuplas implícitas

**Error frecuente:** desempaquetar en un número distinto de variables.

```python
def dos_valores():
    return 1, 2

a, b, c = dos_valores()
```

Error que muestra Python:

```text
ValueError: not enough values to unpack (expected 3, got 2)
```

## 3.4 Scope de variables

**Regla del curso:** no usar variables externas dentro de las funciones. Todo dato que la función necesite debe llegar como parámetro.

Esto funciona, pero el resultado depende de algo que no se ve en la llamada:

```python
tasa = 0.15

def calcular_iva_no_recomendado(valor):
    return valor * tasa

print(calcular_iva_no_recomendado(100))
```

Salida:

```text
15.0
```

Así queda explícito y se puede probar por separado:

```python
def calcular_iva(valor, tasa):
    return valor * tasa

print(calcular_iva(100, 0.15))
```

Salida:

```text
15.0
```

Las variables creadas dentro de una función son locales: no existen fuera.

```python
def calcular():
    interno = 10
    return interno

calcular()
print(interno)
```

Error que muestra Python:

```text
NameError: name 'interno' is not defined
```

**Puntos clave (web del curso)**

- Variables locales
- Evitar variables globales
- Pasar datos como parámetros
- Código más limpio

## 3.5 Funciones booleanas

Devuelven `True` o `False`. Se nombran como una pregunta, por ejemplo `is_valid` o `has_value` (en español, `es_par` o `tiene_valor`). No hace falta un `if` para devolver una comparación.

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

Su uso natural es en una condición, como las de la Unidad 2:

```python
def aprobo(nota, minima=6):
    return nota >= minima

if aprobo(7.5):
    print("Aprobado")
```

Salida:

```text
Aprobado
```

**Puntos clave (web del curso)**

- Retornan True/False
- Nombres: is_valid, has_value
- Uso en condiciones if

**Error frecuente:** escribir `if condicion: return True else: return False` cuando basta `return condicion`.

Una condición larga queda mejor con nombre. Es el programa de edad de la Unidad 2, ahora con una función booleana:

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

Y un `if` dentro de una función, para reutilizar la clasificación:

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

## 3.6 Uso de IAs en programación

La IA es útil como asistente, pero no reemplaza entender el código. Este ejemplo parece correcto y funciona con datos normales:

```python
def promedio(notas):
    return sum(notas) / len(notas)

print(promedio([8, 9, 7]))
```

Salida:

```text
8.0
```

Sin embargo, falla con un caso que nadie pidió probar:

```python
def promedio(notas):
    return sum(notas) / len(notas)

print(promedio([]))
```

Error que muestra Python:

```text
ZeroDivisionError: division by zero
```

**Puntos clave (web del curso)**

- Ayuda a aprender
- No reemplaza entender
- Verificar respuestas
- Mejora productividad

**Pros:** explica errores, da ejemplos alternativos y acelera tareas repetitivas.

**Contras:** puede equivocarse con total seguridad, usar temas que aún no se han visto y hacer que el estudiante crea que entendió sin haberlo hecho.

**Regla práctica para el aula:** si no puedes explicar línea por línea lo que entregas, todavía no terminaste.

## 3.7 Vibe coding

El resultado de una IA depende de la calidad del prompt. La expresión «vibe coding», popularizada por Andrej Karpathy en 2025, describe programar pidiéndole todo a la IA casi sin leer el código. Para un curso inicial, lo importante es lo contrario: usar la IA y entender lo que devuelve.

Prompt vago:

```text
hazme una funcion de notas
```

Prompt claro, con contexto y restricciones:

```text
Estoy en un curso inicial de Python. Escribe una función llamada aprobo
que reciba una nota y una nota mínima con valor por defecto 6, y devuelva
True o False. No uses variables globales. Explica cada línea y dame dos
ejemplos de llamada.
```

**Puntos clave (web del curso)**

- Prompts claros y específicos
- Dar contexto
- Iterar sobre respuestas
- Entender el código generado

**Actividad:** los estudiantes piden la misma función con el prompt vago y con el claro, comparan los resultados y buscan un caso en el que falle.

---

## Ejercicios

### Ejercicio Basico - Funciones

**Dificultad:** Fácil

Ejercicio introductorio sobre definicion de funciones, parametros y valores de retorno.

[Abrir en Colab](https://colab.research.google.com/drive/1Im_in899j7PS8_gLldZs9k8ELvYnRj_o?usp=sharing)



### Ejercicio Intermedio - Funciones

**Dificultad:** Intermedio

Ejercicio sobre funciones con multiples parametros, valores por defecto y retorno de multiples valores.

[Abrir en Colab](https://colab.research.google.com/drive/1Im_in899j7PS8_gLldZs9k8ELvYnRj_o?usp=sharing)



### Ejercicio Avanzado - Funciones

**Dificultad:** Avanzado

Ejercicio avanzado sobre funciones recursivas, funciones lambda y funciones de orden superior.

[Abrir en Colab](https://colab.research.google.com/drive/1Im_in899j7PS8_gLldZs9k8ELvYnRj_o?usp=sharing)
