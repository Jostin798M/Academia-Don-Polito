# Tema 1 · Tipos de datos

**Objetivo del tema:** reconocer y usar los tipos básicos.

**Dónde está:** Unidad 1 (Variables y Tipos de Datos) · Primer parcial · 2 h de clase.

**Al terminar, puedes:**

- Reconocer int, float, str y bool a simple vista
- Comprobar el tipo de un valor con type()
- Usar los operadores de cada tipo y predecir su resultado
- Explicar qué pasa al mezclar tipos distintos

**Regla de este tema:** Todavía no usamos variables: miramos valores directos con print() y type(). Las variables llegan en el tema 2.

**Apartados:**

- 1.1 Clasificación y tipos básicos
- 1.2 Números y operadores
- 1.3 Texto y valores booleanos
- 1.4 Mezclar tipos y reto de traza

## 1.1 Clasificación y tipos básicos

**Clasificación de los tipos de datos.** Estos son los tipos incluidos en Python que más se usan, agrupados por clase. Aquí solo hay que reconocerlos: cada uno se explica en su tema.

- **Numéricos:** `int` para enteros, como `19`; `float` para decimales, como `8.75`; y `complex` para números complejos, como `2 + 3j`, que no se usan en este curso.
- **Booleanos:** `bool`, que solo puede ser `True` o `False`.
- **Texto:** `str`, como `"Ana"`. También es una secuencia: cada carácter tiene una posición.
- **Secuencias:** `list`, como `[7, 9, 6]`; `tuple`, como `(7, 9)`; y `range`, como `range(5)`. Guardan elementos en orden y se accede a ellos por índice.
- **Mapeos:** `dict`, como `{"nombre": "Ana"}`, que relaciona claves con valores.
- **Conjuntos:** `set`, como `{1, 2, 3}`, sin orden ni elementos repetidos.
- **Sin valor:** `None`, de tipo `NoneType`, que representa la ausencia de un valor.

### Cada valor tiene un tipo, y type() lo revela

**Piensa:** ¿Por qué `"19"` es `str` y `3.0` es `float`, si parecen un entero?

```python
print(type(19))
print(type(8.75))
print(type("Ana"))
print(type(True))
print(type("19"))
print(type(3.0))
```

Salida:

```text
<class 'int'>
<class 'float'>
<class 'str'>
<class 'bool'>
<class 'str'>
<class 'float'>
```

### Cuatro tipos básicos, cuatro clases de dato

- **`int`:** Qué guarda: Números enteros, sin decimales · Ejemplos: `19`, `-3`, `0` · Se usa para: Contar: edades, cantidades, posiciones
- **`float`:** Qué guarda: Números con parte decimal · Ejemplos: `8.75`, `-0.5`, `3.0` · Se usa para: Medir: promedios, precios, notas
- **`str`:** Qué guarda: Texto, entre comillas · Ejemplos: `"Ana"`, `'25'`, `""` · Se usa para: Nombres, correos, mensajes
- **`bool`:** Qué guarda: Solo dos valores: verdadero o falso · Ejemplos: `True`, `False` · Se usa para: Responder preguntas: ¿aprobó?, ¿existe?

Ojo: `"25"` es texto, no número. Y `3.0` es `float` aunque no tenga decimales visibles.

**Practica también:** Reconocer tipos con type (U1-21), en la sección Ejercicios.

## 1.2 Números y operadores

### Con números, la división siempre devuelve float

**`/` división normal:** Siempre da `float`, aunque sea exacta: `10 / 2` da `5.0`.

**`//` división entera y `%` residuo:** `17 // 5` da 3 y `17 % 5` da 2. El residuo sirve para saber si un número es par.

**`` potencia:** `2 ** 3` da 8.

**Mezclar `int` y `float` da `float`:** `4 + 0.5` da `4.5`.

**Los `float` no son exactos:** `0.1 + 0.2` no da exactamente `0.3`. Para mostrar, se redondea con `round()` o con formato.

```python
print(10 / 2)
print(17 // 5, 17 % 5)
print(2 ** 3)
print(4 + 0.5, type(4 + 0.5))
print(0.1 + 0.2)
print(round(0.1 + 0.2, 2))
```

Salida:

```text
5.0
3 2
8
4.5 <class 'float'>
0.30000000000000004
0.3
```

### Siete operadores para trabajar con números

- **`+` y `-`:** Significa: Suma y resta · Ejemplo: `7 + 2`, `7 - 2` · Resultado real: `(9, 5)`
- **`*`:** Significa: Multiplicación · Ejemplo: `7 * 2` · Resultado real: `14`
- **`/`:** Significa: División: siempre da `float` · Ejemplo: `7 / 2` · Resultado real: `3.5`
- **`//`:** Significa: División entera: redondea hacia abajo · Ejemplo: `7 // 2` · Resultado real: `3`
- **`%`:** Significa: Residuo de la división · Ejemplo: `7 % 2` · Resultado real: `1`
- **``:** Significa: Potencia · Ejemplo: `7  2` · Resultado real: `49`
- **Caso especial:** Significa: `//` con negativos redondea hacia abajo · Ejemplo: `-7 // 2` · Resultado real: `-4`
- **Caso especial:** Significa: Dividir entre cero · Ejemplo: `7 / 0` · Resultado real: `ZeroDivisionError`

### Python respeta el orden de las operaciones matemáticas

- **`2 + 3 * 4`:** Se calcula como: Primero `*`, después `+` · Resultado real: `14`
- **`(2 + 3) * 4`:** Se calcula como: Los paréntesis van primero · Resultado real: `20`
- **`2  3  2`:** Se calcula como: La potencia se agrupa de derecha a izquierda · Resultado real: `512`
- **`10 - 4 - 3`:** Se calcula como: Restas de izquierda a derecha · Resultado real: `3`
- **`8 / 2 * 4`:** Se calcula como: `/` y `*` de izquierda a derecha · Resultado real: `16.0`
- **`-3  2`:** Se calcula como: La potencia va antes que el signo · Resultado real: `-9`

Ante la duda, usa paréntesis: hacen el código más claro y evitan errores.

**Practica también:** Operaciones sin variables (U1-20), en la sección Ejercicios.

## 1.3 Texto y valores booleanos

### Una cadena es texto, y el texto no se puede modificar

**Comillas simples o dobles:** `'Ana'` y `"Ana"` son lo mismo. Las triples permiten varias líneas.

**`+` une y `*` repite:** `"ab" + "cd"` da `"abcd"`; `"ab" * 3` da `"ababab"`.

**`len()` cuenta caracteres:** Los espacios también cuentan.

**Las cadenas son inmutables:** No se puede cambiar una letra en su lugar: hay que crear una cadena nueva.

```python
saludo = "Hola"
nombre = 'Ana'
print(saludo + " " + nombre)
print("ja" * 3)
print(len("Hola Ana"))
saludo[0] = "h"
```

Error que muestra Python:

```text
TypeError: 'str' object does not support item assignment
```

### Un bool responde una pregunta con True o False

**Solo dos valores:** `True` y `False`, con mayúscula inicial. `true` da error.

**Las comparaciones producen bool:** `8 > 6` da `True`. Las veremos a fondo con `if` en el tema 6.

**Valores «vacíos» equivalen a False:** `0`, `0.0`, `""` y `[]` se convierten en `False`; casi todo lo demás, en `True`.

```python
aprobado = True
print(aprobado, type(aprobado))
print(8 > 6, 8 == 6)
print(bool(0), bool(0.0), bool(""), bool([]))
print(bool(5), bool("hola"), bool(" "))
```

Salida:

```text
True <class 'bool'>
True False
False False False False
True True True
```

## 1.4 Mezclar tipos y reto de traza

### No todos los tipos se pueden combinar

- **`5 + 2.5`:** Resultado real en Python: `7.5` · Qué pasó: `int` con `float` da `float`
- **`"5" + "2"`:** Resultado real en Python: `'52'` · Qué pasó: Dos textos se unen, no se suman
- **`"ja" * 3`:** Resultado real en Python: `'jajaja'` · Qué pasó: Texto por entero repite el texto
- **`"5" + 2`:** Resultado real en Python: `TypeError` · Qué pasó: Texto con número no se puede sumar
- **`int("5") + 2`:** Resultado real en Python: `7` · Qué pasó: Convertir primero lo arregla
- **`True + True`:** Resultado real en Python: `2` · Qué pasó: `True` vale 1 y `False` vale 0

### Más adelante conocerás otros tipos

- **Nada:** Ejemplo: `None` · `type()` real: `'NoneType'` · Lo vemos en: Tema 12, Funciones
- **Lista:** Ejemplo: `[7, 9, 6]` · `type()` real: `'list'` · Lo vemos en: Tema 8
- **Tupla:** Ejemplo: `("Quito", 2026)` · `type()` real: `'tuple'` · Lo vemos en: Tema 8
- **Diccionario:** Ejemplo: `{"ana": 8}` · `type()` real: `'dict'` · Lo vemos en: Tema 13
- **Arreglo de NumPy:** Ejemplo: `np.array([1, 2])` · `type()` real: `ndarray` · Lo vemos en: Tema 15

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime cada línea. Fíjate en el tipo de cada resultado.

```python
print(type(7 / 7))
print(7 // 2, 7 % 2)
print("3" * 2, 3 * 2)
print(bool("False"), bool(0))
print(type(2 + 3.0))
```

**Practica también:** ¿Qué tipo resulta? (U1-22), en la sección Ejercicios.

## Resumen del tema

- int, float, str y bool
- Texto inmutable
- type() revela el tipo
- Valores que equivalen a False
- Operadores aritméticos
- Mezclar tipos
- División, // y %
- Otros tipos que vienen

**Próximo tema:** Tema 2 · Variables: ponerle nombre a cada dato.
