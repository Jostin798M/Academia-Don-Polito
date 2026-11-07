# Tema 3 · Conversiones entre datos

**Objetivo del tema:** pasar un dato de un tipo a otro.

**Dónde está:** Primer parcial · 2 h de clase.

**Al terminar, puedes:**

- Distinguir conversión implícita y explícita
- Usar int(), float(), str() y bool()
- Predecir qué conversiones fallan y por qué
- Mostrar números con formato usando f-strings

**Regla de este tema:** Convierte explícitamente: Python solo convierte por su cuenta entre int y float. Para texto y números, siempre con int(), float() o str().

**Apartados:**

- 3.1 Conversión implícita y explícita
- 3.2 f-strings y formato

## 3.1 Conversión implícita y explícita

### Convertir no cambia el dato: crea otro

`int("25")` no transforma el texto. Lee el texto y **crea un número nuevo**; el original sigue igual. Si no guardas el resultado, se pierde. Es la misma regla de los métodos de texto y la causa de muchos errores.

```python
edad = "19"
int(edad)
print(type(edad))
edad = int(edad)
print(type(edad))
```

Salida:

```text
<class 'str'>
<class 'int'>
```

**Por qué Python no convierte solo entre texto y número.** Entre `int` y `float` no se pierde nada, y por eso lo hace sin pedirlo. Con texto hay dos respuestas posibles: `"5" + 3` podría ser 8 o `"53"`. El lenguaje se niega a adivinar y te obliga a decir qué quieres. Es una ventaja: un error visible hoy evita un resultado falso mañana.

**Qué textos se pueden convertir.** `int` acepta un entero escrito como texto, con espacios en los extremos. `float` acepta además punto decimal. Ninguno entiende coma decimal, signo de dólar ni palabras. Cuando un texto trae decimales y quieres un entero, hay que hacerlo en dos pasos.

```python
print(int(" 42 "))
print(int(float("3.75")))
```

Salida:

```text
42
3
```

**Recortar, redondear y bajar son tres cosas diferentes:**

- **`int(x)`:** elimina los decimales, acercándose al cero.
- **`x // 1`:** baja al entero inferior, y conserva `float`.
- **`round(x)`:** va al entero más cercano; en un empate exacto, al par.

```python
print(int(-2.7), -2.7 // 1, round(-2.7))
print(round(2.5), round(3.5))
```

Salida:

```text
-2 -3.0 -3
2 4
```

El empate al par no es un capricho: al sumar muchos números redondeados, repartir los empates hacia arriba y hacia abajo reduce el error acumulado.

### Python convierte solo entre números; lo demás lo haces tú

Entre texto y número nunca hay conversión automática: `"25" + 5` da `TypeError`.

**Implícita · python la hace solo**

```python
print(3 + 2.5)
print(type(3 + 2.5))
print(True + 1)
```

Salida:

```text
5.5
<class 'float'>
2
```

**Explícita · la pides tú**

```python
print(int("25") + 5)
print(str(100) + " puntos")
print(float("3.5") * 2)
```

Salida:

```text
30
100 puntos
7.0
```

### Cada función convierte hacia un tipo

- **`int()`:** Convierte a: Entero · Ejemplos: `int("42")`, `int(7.9)`, `int(True)` · Resultado real: `(42, 7, 1)`
- **`float()`:** Convierte a: Decimal · Ejemplos: `float("3.5")`, `float(4)` · Resultado real: `(3.5, 4.0)`
- **`str()`:** Convierte a: Texto · Ejemplos: `str(100)`, `str(3.0)`, `str(False)` · Resultado real: `('100', '3.0', 'False')`
- **`bool()`:** Convierte a: Verdadero o falso · Ejemplos: `bool(0)`, `bool("no")` · Resultado real: `(False, True)`

`int()` no redondea: recorta. Para redondear se usa `round()`.

### int() recorta los decimales; round() redondea

- **`int(7.9)`:** Resultado real: `7` · Por qué: Recorta: se queda con la parte entera
- **`int(-7.9)`:** Resultado real: `-7` · Por qué: Recorta hacia el cero, no hacia abajo
- **`round(7.9)`:** Resultado real: `8` · Por qué: Redondea al entero más cercano
- **`round(7.456, 2)`:** Resultado real: `7.46` · Por qué: Redondea a 2 decimales
- **`round(2.5)`:** Resultado real: `2` · Por qué: Caso especial: con .5 redondea al par más cercano
- **`round(3.5)`:** Resultado real: `4` · Por qué: 3.5 va a 4, que es par

### Una conversión solo funciona si el texto representa ese tipo

- **`int("42")`:** Resultado real: `42` · Por qué: El texto es un entero válido
- **`int("3.5")`:** Resultado real: `ValueError` · Por qué: `int` no acepta texto con punto decimal
- **`int(float("3.5"))`:** Resultado real: `3` · Por qué: Primero a `float`, después a `int`
- **`float("3,5")`:** Resultado real: `ValueError` · Por qué: Python usa punto, no coma, para decimales
- **`int("hola")`:** Resultado real: `ValueError` · Por qué: El texto no representa un número
- **`int(" 42 ")`:** Resultado real: `42` · Por qué: Los espacios de los extremos se ignoran
- **`str(3.0)`:** Resultado real: `'3.0'` · Por qué: Cualquier valor se puede pasar a texto

**Practica también:** Convertir antes de operar, Recortar o redondear, en la sección Ejercicios.

## 3.2 f-strings y formato

### f-strings: separar el dato de su presentación

Una f-string es un texto con huecos. Lo que está entre llaves se calcula y se convierte a texto en ese momento. Puede ser una variable, pero también cualquier expresión.

```python
nombre = "Ana"
nota = 8.6666
print(f"{nombre} sacó {nota:.2f}, el doble es {nota * 2:.1f}")
```

Salida:

```text
Ana sacó 8.67, el doble es 17.3
```

**El formato tiene una gramática.** Después de los dos puntos se escribe, en orden: alineación y ancho, separador de miles, decimales y tipo. Se puede leer `{total:>12,.2f}` así: alineado a la derecha, en 12 espacios, con coma de miles, con 2 decimales.

```python
total = 1234567.891
print(f"[{total:>16,.2f}]")
print(f"[{'Ana':<8}]")
print(f"[{'Ana':^8}]")
print(f"{0.256:.1%}")
```

Salida:

```text
[    1,234,567.89]
[Ana     ]
[  Ana   ]
25.6%
```

**Lo importante:** dar formato no cambia el dato. `f"{nota:.2f}"` crea un texto para mostrarlo, mientras que `nota` sigue valiendo 8.6666. Por eso se recomienda calcular siempre con el valor completo y dar formato solo al final. Redondear antes de calcular acumula errores.

**Para alinear una tabla,** define los anchos y úsalos en todas las filas. Si los anchos no suman lo mismo, las columnas se tuercen.

```python
print(f"{'Producto':<10}{'Total':>8}")
print(f"{'Pan':<10}{1.5:>8.2f}")
print(f"{'Cuaderno':<10}{12.75:>8.2f}")
```

Salida:

```text
Producto     Total
Pan           1.50
Cuaderno     12.75
```

### Las f-strings meten valores dentro del texto

**Error frecuente:** Olvidar la `f` delante de las comillas: se imprime literalmente `Hola {nombre}`.

```python
nombre = "Ana"
nota = 8.6666
print(f"Hola {nombre}")
print(f"Nota: {nota:.2f}")
print(f"El doble es {nota * 2:.1f}")
print("Hola {}, nota {:.1f}".format(nombre, nota))
```

Salida:

```text
Hola Ana
Nota: 8.67
El doble es 17.3
Hola Ana, nota 8.7
```

### Una f-string evita convertir con str() a mano

Sin `str()`, la versión con `+` daría `TypeError`. La f-string convierte cada valor por ti.

**Con str() y +**

```python
nombre = "Ana"
nota = 8.5
print("Hola " + nombre + ", tu nota es " + str(nota))
```

Salida:

```text
Hola Ana, tu nota es 8.5
```

**Con f-string**

```python
nombre = "Ana"
nota = 8.5
print(f"Hola {nombre}, tu nota es {nota}")
```

Salida:

```text
Hola Ana, tu nota es 8.5
```

### Después de los dos puntos va el formato

- **`f"{nota:.2f}"`:** Qué hace: Dos decimales, redondeando · Resultado real: `'8.67'`
- **`f"{nota:.0f}"`:** Qué hace: Sin decimales · Resultado real: `'9'`
- **`f"{total:,.2f}"`:** Qué hace: Separador de miles · Resultado real: `'1,234,567.89'`
- **`f"{parte:.1%}"`:** Qué hace: Como porcentaje · Resultado real: `'25.6%'`
- **`f"{nombre:>8}"`:** Qué hace: Alinear a la derecha en 8 espacios · Resultado real: `'     Ana'`
- **`f"{nombre:<8}|"`:** Qué hace: Alinear a la izquierda · Resultado real: `'Ana     |'`
- **`f"{nombre:^8}"`:** Qué hace: Centrar · Resultado real: `'  Ana   '`

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo.

```python
print(int("8") + int(8.9))
print(str(5) * 2, str(5 * 2))
print(round(9.75, 1), int(9.75))
print(float("2") / 4)
print(f"{7 / 3:.2f}")
```

### Ejercicio: Recibo en texto

Tienes `cantidad = "3"` y `precio = "2.75"`, ambos como texto. Calcula el total como número y muestra `Total: $8.25`, con dos decimales. Después muestra el total sin decimales con `int()` y redondeado con `round()`.

**Salida esperada:**

```text
Total: $8.25
8 8
```

### Ejercicio: Etiqueta de bodega

Los datos llegan como texto: `codigo = "A17"`, `peso = "12.456"`, `unidades = "8"`. Muestra una etiqueta con el código, el peso con un decimal, y el peso total con dos decimales y separador de miles si hiciera falta.

**Salida esperada:**

```text
Código: A17
Peso: 12.5 kg
Total: 99.65 kg
```

**Practica también:** Etiqueta de precio, en la sección Ejercicios.

## Resumen del tema

- Conversión implícita
- Conversiones que fallan
- Conversión explícita
- str() para unir texto
- int() recorta
- f-strings
- round() redondea
- Formatos de número

**Próximo tema:** Tema 4 · Strings: funciones, métodos, índices y rebanadas.
