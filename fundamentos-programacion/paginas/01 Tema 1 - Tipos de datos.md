# Tema 1 · Tipos de datos

**Objetivo del tema:** reconocer y usar los tipos básicos.

**Dónde está:** Primer parcial · 2 h de clase.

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

### La idea de fondo: un dato no es solo su valor

Cuando escribes `19` y `"19"` ves casi lo mismo, pero para Python son cosas muy distintas. El primero es una cantidad: se puede sumar, multiplicar o comparar. El segundo es una secuencia de dos caracteres, el `1` y el `9`, que no representa ninguna cantidad. Esa diferencia se llama **tipo**, y decide tres cosas: cómo se guarda el dato en la memoria, qué operaciones admite y qué significa cada operación.

Por eso el mismo signo `*` hace trabajos distintos: con números multiplica y con texto repite. Python no adivina tu intención: mira el tipo y aplica su regla.

```python
print(19 * 2)
print("19" * 2)
print(type(19), type("19"))
```

Salida:

```text
38
1919
<class 'int'> <class 'str'>
```

Cuando un programa se comporta raro, la primera pregunta de un buen programador es: ¿de qué tipo es este dato en este momento? `type()` responde exactamente eso y es tu primera herramienta de diagnóstico.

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

**Practica también:** Reconocer tipos con type, en la sección Ejercicios.

## 1.2 Números y operadores

### Cómo calcula Python

**Las dos divisiones.** `/` responde «¿cuánto da exactamente?» y siempre entrega `float`, aunque el resultado sea exacto. `//` responde «¿cuántas veces completas cabe?» y `%` responde «¿cuánto sobra?». Están conectadas por una igualdad que siempre se cumple: `a == (a // b) * b + a % b`.

```python
print(17 / 5)
print(17 // 5)
print(17 % 5)
print((17 // 5) * 5 + 17 % 5)
```

Salida:

```text
3.4
3
2
17
```

**Para qué sirve el resto.** `%` parece poco útil hasta que resuelves problemas reales: `n % 2` dice si un número es par, `n % 10` da su última cifra, y `(hora + 5) % 24` da la vuelta al reloj. Repartir, agrupar y dar la vuelta se resuelven con `//` y `%`.

```python
print(4827 % 10)
print(4827 // 10)
print((22 + 5) % 24)
```

Salida:

```text
7
482
3
```

**Por qué `-7 // 2` da `-4`.** `//` redondea siempre hacia abajo en la recta numérica, no hacia el cero. −3.5 hacia abajo es −4. Y el resto se ajusta para que la igualdad de arriba siga siendo cierta: `-7 % 2` da `1`, porque (−4 · 2) + 1 = −7.

**El orden de las operaciones.** Primero paréntesis, luego potencia, después `*`, `/`, `//` y `%` de izquierda a derecha, y al final `+` y `-`. La potencia es la excepción: se agrupa de derecha a izquierda, así que `2 ** 3 ** 2` es 2 elevado a 9. Cuando dudes, usa paréntesis: un paréntesis de más nunca es un error y hace la fórmula más clara.

**Por qué `0.1 + 0.2` no da `0.3`.** Un `float` se guarda en binario, y 0.1 en binario tiene infinitos decimales, igual que 1/3 en decimal. Python guarda una aproximación muy buena, pero no exacta. No es un error de Python, sucede en casi todos los lenguajes. La consecuencia práctica: nunca esperes exactitud total con decimales.

```python
print(0.1 + 0.2)
print(round(0.1 + 0.2, 2))
```

Salida:

```text
0.30000000000000004
0.3
```

### Con números, la división siempre devuelve float

**`/` división normal:** Siempre da `float`, aunque sea exacta: `10 / 2` da `5.0`.

**`//` división entera y `%` residuo:** `17 // 5` da 3 y `17 % 5` da 2. El residuo sirve para saber si un número es par.

**`**` potencia:** `2 ** 3` da 8.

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
- **`**`:** Significa: Potencia · Ejemplo: `7 ** 2` · Resultado real: `49`
- **Caso especial:** Significa: `//` con negativos redondea hacia abajo · Ejemplo: `-7 // 2` · Resultado real: `-4`
- **Caso especial:** Significa: Dividir entre cero · Ejemplo: `7 / 0` · Resultado real: `ZeroDivisionError`

### Python respeta el orden de las operaciones matemáticas

- **`2 + 3 * 4`:** Se calcula como: Primero `*`, después `+` · Resultado real: `14`
- **`(2 + 3) * 4`:** Se calcula como: Los paréntesis van primero · Resultado real: `20`
- **`2 ** 3 ** 2`:** Se calcula como: La potencia se agrupa de derecha a izquierda · Resultado real: `512`
- **`10 - 4 - 3`:** Se calcula como: Restas de izquierda a derecha · Resultado real: `3`
- **`8 / 2 * 4`:** Se calcula como: `/` y `*` de izquierda a derecha · Resultado real: `16.0`
- **`-3 ** 2`:** Se calcula como: La potencia va antes que el signo · Resultado real: `-9`

Ante la duda, usa paréntesis: hacen el código más claro y evitan errores.

### Ejercicio: Reparto de buses

Un colegio lleva 437 personas en buses de 42 asientos. Sin crear variables, muestra por líneas cuántos buses se llenan, cuántas personas quedan sin asiento y cuántos buses hacen falta en total.

**Salida esperada:**

```text
10
17
11
```

**Practica también:** Operaciones sin variables, en la sección Ejercicios.

## 1.3 Texto y valores booleanos

### Texto y verdad

**Texto.** Una cadena es una secuencia de caracteres en orden. Los espacios también cuentan, por eso `len("a b")` es 3. Es inmutable: ninguna operación cambia la cadena original, todas crean otra. Las comillas no forman parte del texto, solo marcan dónde empieza y termina. Las simples y las dobles son equivalentes, y usar unas permite incluir las otras dentro.

```python
print(len("a b"))
print('Dijo "hola"')
print("=" * 10)
```

Salida:

```text
3
Dijo "hola"
==========
```

**Booleanos.** Un `bool` solo puede ser `True` o `False`. Aunque ahora parezca poca cosa, cada decisión que tome un programa terminará siendo una pregunta con esta respuesta. Por dentro, `True` vale 1 y `False` vale 0, y por eso se pueden sumar para contar cuántas cosas se cumplen.

**Qué se considera falso.** `bool()` responde si un valor «tiene algo». El cero y lo vacío son falsos; todo lo demás es verdadero. Por eso `bool("False")` es `True`: es un texto con contenido. Python no lee lo que dice, solo mira que no esté vacío.

```python
print(bool(0), bool(""), bool(None))
print(bool(5), bool("False"), bool(" "))
print(True + True + False)
```

Salida:

```text
False False False
True True True
2
```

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

### Qué pasa cuando se mezclan tipos

Python solo combina tipos cuando el resultado no tiene ambigüedad. Entre números no la hay: `2 + 1.5` puede expresarse sin perder información, así que el entero se trata como `float`. Entre texto y número sí la hay: ¿`"5" + 3` debería dar `8` o `"53"`? Antes de adivinar, Python prefiere detenerse con un error.

```python
print("Nota: " + 8)
```

Error que muestra Python:

```text
TypeError: can only concatenate str (not "int") to str
```

Lee un `TypeError` como una frase: te dice qué tipos no se pudieron combinar y con qué operación. No es un castigo, es Python explicando dónde está el problema.

**Cómo resolver un reto de traza.** Predecir la salida sin ejecutar es la mejor forma de comprobar que entiendes. Hazlo así: toma la línea, resuelve primero lo que hay entre paréntesis, aplica las operaciones en su orden y fíjate en el tipo de cada resultado intermedio. Escríbelo, y solo entonces ejecútalo. Si fallas, la diferencia te muestra qué idea corregir: es lo más valioso del ejercicio.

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

**Practica también:** ¿Qué tipo resulta?, en la sección Ejercicios.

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
