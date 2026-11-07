# Tema 4 · Strings y su manejo

**Objetivo del tema:** limpiar, buscar y cortar texto.

**Dónde está:** Primer parcial · 3 h de clase.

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

### Función o método: quién hace el trabajo

Una **función** es una herramienta general, y el dato va dentro de los paréntesis: `len(texto)`. Un **método** pertenece a un tipo de dato, y se escribe después de él con un punto: `texto.upper()`. No es un detalle de escritura: `len` sirve para textos, listas y más, mientras que `upper` solo existe en las cadenas.

```python
texto = "Hola"
print(len(texto))
print(texto.upper())
print(len(texto.upper()))
```

Salida:

```text
4
HOLA
4
```

**La regla más importante del tema.** Una cadena nunca cambia. Todo método de texto **devuelve una cadena nueva** y deja la original intacta. Si no guardas ese resultado, es como si no hubieras hecho nada, y Python no te avisará.

```python
nombre = "  ANA "
nombre.strip()
print("[" + nombre + "]")
nombre = nombre.strip()
print("[" + nombre + "]")
```

Salida:

```text
[  ANA ]
[ANA]
```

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

### Métodos que se usan de verdad

Piensa los métodos en tres grupos según lo que devuelven:

- **Transforman y devuelven texto:** `upper`, `lower`, `title`, `capitalize`, `strip`, `replace`.
- **Responden con un número:** `count` dice cuántas veces aparece algo; `find` dice dónde está, o `-1` si no está.
- **Responden sí o no:** `startswith`, `endswith`, `isdigit`, `isalpha`.

**Encadenar.** Como un método de texto devuelve texto, se puede aplicar otro sobre el resultado. Se lee de izquierda a derecha, como una fila de pasos.

```python
codigo = "  fp-2026 "
print(codigo.strip().upper().replace("-", "_"))
```

Salida:

```text
FP_2026
```

**Normaliza antes de comparar o contar.** Quien escribe puede usar mayúsculas, minúsculas o espacios, y para Python `"Ana"`, `"ANA"` y `" ana"` son textos distintos. La costumbre profesional es convertir todo a una misma forma al inicio.

```python
frase = "La Casa de la Abuela"
print(frase.count("la"))
print(frase.lower().count("la"))
```

Salida:

```text
2
3
```

**`find` frente a `in`.** Si solo te interesa saber si algo está, `"x" in texto` se lee mejor. Si necesitas su posición, usa `find`. Y cuidado: `-1` no es un error, es la manera de `find` de decir que no encontró nada, y usado como índice te daría el último carácter.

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

**Practica:** Limpiar un texto (fácil), en la sección Ejercicios.

## 4.3 Posiciones y rebanadas

### Índices y rebanadas sin confusión

Imagina que los índices no señalan a las letras, sino a **las divisiones entre letras**. Así se entiende de golpe por qué `s[0:3]` toma exactamente 3 caracteres y por qué el final no se incluye.

```text
  P   y   t   h   o   n
0   1   2   3   4   5   6
-6  -5  -4  -3  -2  -1
```

`s[a:b]` significa «desde la división `a` hasta la división `b`». Eso da tres propiedades muy cómodas: su longitud es `b - a`, y `s[:k] + s[k:]` siempre devuelve el texto completo.

```python
s = "Python"
print(s[0:3], s[3:])
print(s[:3] + s[3:])
print(s[-2:], s[:-2])
print(s[::2], s[::-1])
```

Salida:

```text
Pyt hon
Python
on Pyth
Pto nohtyP
```

**Índice y rebanada se comportan diferente fuera de rango.** `s[100]` da `IndexError`, porque pide algo que no existe. `s[2:100]` da lo que haya: una rebanada nunca falla. Esto evita errores, pero también puede esconder uno.

**El truco de combinar.** Lo que hace poderosas a las rebanadas es calcular la posición en vez de escribirla a mano. Así el programa funciona con cualquier dato.

```python
correo = "ana.perez@espol.edu.ec"
arroba = correo.find("@")
print(correo[:arroba])
print(correo[arroba + 1:])
```

Salida:

```text
ana.perez
espol.edu.ec
```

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

### Ejercicio: Serial de un equipo

Con `serial = "EQ-2026-00731-X"`, muestra por líneas el prefijo, el año, el número sin los ceros de la izquierda y la letra final. Usa rebanadas, y `lstrip("0")` para los ceros.

**Salida esperada:**

```text
EQ
2026
731
X
```

**Practica también:** Partes de una palabra, Preguntar sobre un código, en la sección Ejercicios.

## 4.4 Caracteres especiales y práctica

### Lo que no se ve también es un carácter

Un salto de línea o un tabulador son caracteres como cualquier otro, y se escriben con una barra invertida: `\n` y `\t`. Aunque ocupen dos símbolos en el código, cuentan como **uno solo**. La barra invertida avisa a Python de que lo siguiente tiene un significado especial; para mostrar una barra real se escribe doble.

```python
print("Línea 1\nLínea 2")
print("Nombre\tNota")
print(len("a\nb"))
print("C:\\temas\\nuevo")
```

Salida:

```text
Línea 1
Línea 2
Nombre	Nota
3
C:\temas\nuevo
```

**Por qué importa.** Al leer un archivo, cada línea trae un `\n` al final, invisible hasta que te falla una comparación. `strip()` lo elimina junto con los espacios. Recuerda este dato: lo usarás cuando trabajes con archivos.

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
