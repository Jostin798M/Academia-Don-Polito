# Tema 4 · Strings y su manejo

**Objetivo del tema:** limpiar, buscar y cortar texto.

**Dónde está:** Unidad 1 (Variables y Tipos de Datos) · Primer parcial · 3 h de clase.

**Al terminar, puedes:**

- Distinguir la sintaxis de una función y de un método
- Usar los métodos de texto más comunes
- Acceder a caracteres por posición
- Cortar partes de un texto con rebanadas

**Regla de este tema:** Los métodos de texto devuelven una cadena nueva: guarda el resultado en una variable si lo vas a usar.

**Apartados:**

- 4.1 Función o método
- 4.2 Métodos de texto
- 4.3 Posiciones y rebanadas
- 4.4 Caracteres especiales y práctica

## 4.1 Función o método

### Una función recibe el dato; un método va pegado al dato

FUNCIÓN · nombre(dato)

MÉTODO · dato.nombre()

Una función sirve para muchos tipos (`len` mide textos y listas). Un método pertenece a un tipo: `upper` solo existe para las cadenas.

```python
texto = "Hola Mundo"
print(len(texto))
print(type(texto))
print(str(25))
```

Salida:

```text
10
<class 'str'>
25
```

```python
texto = "Hola Mundo"
print(texto.upper())
print(texto.count("o"))
print(texto.replace("Mundo", "Ana"))
```

Salida:

```text
HOLA MUNDO
2
Hola Ana
```

### Mira dónde está el dato para saber si es función o método

- **`len(texto)`:** ¿Función o método?: Función: el dato va dentro · Resultado real: `6`
- **`texto.upper()`:** ¿Función o método?: Método: el dato va antes del punto · Resultado real: `'BANANA'`
- **`texto.count("a")`:** ¿Función o método?: Método con un argumento · Resultado real: `3`
- **`print(texto)`:** ¿Función o método?: Función · Resultado real: Muestra `banana`
- **`str(5).zfill(3)`:** ¿Función o método?: Función y luego método · Resultado real: `'005'`
- **`texto.upper` (sin paréntesis):** ¿Función o método?: No se ejecuta: falta `()` · Resultado real: `'builtin_function_or_method'`
- **`(5).upper()`:** ¿Función o método?: El método no existe para `int` · Resultado real: `AttributeError`

## 4.2 Métodos de texto

### Los métodos de texto crean una cadena nueva

**Error frecuente:** Escribir `correo.lower()` sin guardar el resultado y esperar que `correo` cambie. Fíjate en la última línea: el original sigue igual.

```python
correo = "  Ana.Perez@ESPOL.edu.ec  "
limpio = correo.strip().lower()
print(limpio)
print(limpio.upper())
print(limpio.replace("espol.edu.ec", "fiec"))
print(correo)
```

Salida:

```text
ana.perez@espol.edu.ec
ANA.PEREZ@ESPOL.EDU.EC
ana.perez@fiec
  Ana.Perez@ESPOL.edu.ec
```

### Cada método responde una necesidad distinta

- **`.strip()`:** Qué hace: Quita espacios de los extremos · Ejemplo: `t.strip()` · Resultado real: `'hola Mundo'`
- **`.lower()` / `.upper()`:** Qué hace: Todo en minúsculas / mayúsculas · Ejemplo: `s.upper()` · Resultado real: `'BANANA'`
- **`.capitalize()`:** Qué hace: Primera letra en mayúscula · Ejemplo: `s.capitalize()` · Resultado real: `'Banana'`
- **`.title()`:** Qué hace: Mayúscula en cada palabra · Ejemplo: `"ana perez".title()` · Resultado real: `'Ana Perez'`
- **`.replace(a, b)`:** Qué hace: Cambia todas las `a` por `b` · Ejemplo: `s.replace("a", "4")` · Resultado real: `'b4n4n4'`
- **`.count(x)`:** Qué hace: Cuántas veces aparece · Ejemplo: `s.count("an")` · Resultado real: `2`
- **`.find(x)`:** Qué hace: Posición de la primera aparición; −1 si no está · Ejemplo: `s.find("n")` · Resultado real: `2`
- **`.isdigit()`:** Qué hace: ¿Solo tiene dígitos? · Ejemplo: `"2026".isdigit()` · Resultado real: `True`
- **`.startswith(x)`:** Qué hace: ¿Empieza con x? · Ejemplo: `s.startswith("ba")` · Resultado real: `True`

### Los métodos is… responden True o False

- **`.isdigit()`:** Pregunta: ¿Solo dígitos? · Ejemplo: `"2026".isdigit()` · Resultado real: `True`
- **`.isalpha()`:** Pregunta: ¿Solo letras? · Ejemplo: `"Ana P".isalpha()` · Resultado real: `False`
- **`.isupper()`:** Pregunta: ¿Todo en mayúsculas? · Ejemplo: `"GYE".isupper()` · Resultado real: `True`
- **`.islower()`:** Pregunta: ¿Todo en minúsculas? · Ejemplo: `"gye".islower()` · Resultado real: `True`
- **`.isspace()`:** Pregunta: ¿Solo espacios? · Ejemplo: `"   ".isspace()` · Resultado real: `True`
- **`in`:** Pregunta: ¿Contiene este texto? · Ejemplo: `"ana" in "banana"` · Resultado real: `True`
- **`.endswith()`:** Pregunta: ¿Termina con…? · Ejemplo: `"foto.png".endswith(".png")` · Resultado real: `True`

Caso especial: `"-3".isdigit()` y `"3.5".isdigit()` dan `False`, porque `-` y `.` no son dígitos. Y `"Ana P"` tiene un espacio, que no es letra.

### Los métodos se encadenan de izquierda a derecha

**Cómo se lee:** `strip()` quita los espacios, sobre ese resultado `lower()` pasa a minúsculas, y sobre eso `title()` pone mayúscula inicial. Cada método trabaja con lo que devolvió el anterior.

```python
nombre = "   mARIA fernanda  "
limpio = nombre.strip().lower().title()
print(limpio)
print(limpio.replace(" ", ".") + "@espol.edu.ec")
print(len(nombre), len(limpio))
```

Salida:

```text
Maria Fernanda
Maria.Fernanda@espol.edu.ec
19 14
```

**Practica:** Limpiar un texto (fácil) está en la sección Ejercicios como U1-03.

## 4.3 Posiciones y rebanadas

### Las posiciones de un texto empiezan en 0

Cada carácter de `materia = "Programacion"` tiene dos posiciones: una desde el inicio y otra, negativa, desde el final.

```text
letra:            P    r    o    g    r    a    m    a    c    i    o    n
índice positivo:  0    1    2    3    4    5    6    7    8    9   10   11
índice negativo: -12  -11  -10  -9   -8   -7   -6   -5   -4   -3   -2   -1
```

- `materia[0]` da `'P'`: la primera letra está en la posición 0.
- `materia[-1]` da `'n'`: los negativos cuentan desde el final.
- `materia[0:4]` da `'Prog'`: la rebanada incluye el inicio y excluye el fin.
- `materia[::-1]` da `'noicamargorP'`: con paso -1, el texto queda al revés.

```python
materia = "Programacion"
print(materia[0])
print(materia[-1])
print(materia[0:4])
print(materia[::-1])
```

Salida:

```text
P
n
Prog
noicamargorP
```

### Una rebanada tiene inicio, fin y paso

- **`materia[3:7]`:** Se lee como: De la posición 3 hasta antes de la 7 · Resultado real: `'gram'`
- **`materia[:4]`:** Se lee como: Desde el inicio hasta antes de la 4 · Resultado real: `'Prog'`
- **`materia[4:]`:** Se lee como: Desde la 4 hasta el final · Resultado real: `'ramacion'`
- **`materia[-3:]`:** Se lee como: Los últimos tres caracteres · Resultado real: `'ion'`
- **`materia[::2]`:** Se lee como: Todo, saltando de 2 en 2 · Resultado real: `'Pormco'`
- **`materia[20]`:** Se lee como: Una posición que no existe · Resultado real: `IndexError`
- **`materia[5:20]`:** Se lee como: Rebanada que se pasa del final · Resultado real: `'amacion'`

**Practica también:** Partes de una palabra (U1-28), Preguntar sobre un código (U1-29), en la sección Ejercicios.

## 4.4 Caracteres especiales y práctica

### Algunos caracteres se escriben con barra invertida

- **`\n`:** Significa: Salto de línea · Ejemplo: `"Hola\nAna"` · len() real: `8`
- **`\t`:** Significa: Tabulación · Ejemplo: `"a\tb"` · len() real: `3`
- **`\"`:** Significa: Comillas dentro de comillas · Ejemplo: `"Dijo \"hola\""` · len() real: `11`
- **`\\`:** Significa: Una barra invertida · Ejemplo: `"C:\\datos"` · len() real: `8`
- **`'..."...'`:** Significa: Alternar tipos de comillas · Ejemplo: `'Dijo "hola"'` · len() real: `11`

Cada secuencia como `\n` cuenta como un solo carácter.

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo.

```python
materia = "Programacion"
print(materia[3], materia[-2])
print(materia[:3].upper() + materia[-3:])
print(materia.count("o"), materia.find("z"))
print(materia.lower().replace("a", "4")[::2])
```

### Ejercicio: Iniciales y correo

A partir de `nombre = "  luis ANDRADE  "`, limpia el texto y muéstralo con mayúscula inicial en cada palabra. Muestra sus iniciales en mayúscula usando índices y `find`, y un correo con el formato `luis.andrade@espol.edu.ec`.

**Salida esperada:**

```text
Luis Andrade
LA
luis.andrade@espol.edu.ec
```

## Resumen del tema

- Función: len(texto)
- Buscar dentro de un texto
- Método: texto.upper()
- Índices
- Encadenar métodos
- Rebanadas
- Métodos más usados
- Caracteres especiales

**Próximo tema:** Tema 5 · input: pedir datos y usar funciones y métodos con ellos.
