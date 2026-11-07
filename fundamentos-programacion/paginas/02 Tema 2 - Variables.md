# Tema 2 · Variables

**Objetivo del tema:** guardar datos con nombres claros.

**Dónde está:** Primer parcial · 2 h de clase.

**Al terminar, puedes:**

- Crear variables y reconocer el tipo de su valor
- Elegir nombres válidos y descriptivos
- Reasignar variables y usar +=, -= y similares
- Mostrar varias variables con print

**Regla de este tema:** Un nombre por dato, descriptivo y en minúsculas con guion bajo. Todavía no hay if, bucles ni funciones propias.

**Apartados:**

- 2.1 Qué es una variable y cómo nombrarla
- 2.2 Asignar y actualizar
- 2.3 Mostrar variables y errores típicos

## 2.1 Qué es una variable y cómo nombrarla

### Una variable es un nombre, no una caja

Es común imaginar una variable como una caja que guarda un valor, pero es más exacto pensar en una **etiqueta pegada a un valor**. Al escribir `nota = 8`, Python crea el valor 8 en la memoria y pega encima el nombre `nota`. El signo `=` no significa «es igual a» como en matemáticas: significa «guarda en este nombre lo que resulte de la derecha». Por eso `x = x + 1`, que sería absurdo en matemáticas, es perfectamente válido.

**Un buen nombre explica el programa.** Compara estas dos versiones. Hacen lo mismo, pero solo una se entiende sin pensar:

```python
a = 12.5
b = 40
c = a * b
print(c)

pago_por_hora = 12.5
horas = 40
salario = pago_por_hora * horas
print(salario)
```

Salida:

```text
500.0
500.0
```

Las reglas son de Python: no empezar con número, no usar espacios ni guiones, no usar palabras reservadas como `class`. Las buenas prácticas son tuyas: nombres en minúsculas, palabras separadas por `_`, que digan qué guardan. Python distingue mayúsculas: `nota` y `Nota` son dos variables que no se relacionan.

### Una variable es un nombre que apunta a un valor

**Piensa:** ¿`Nota` y `nota` son la misma variable?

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

### Una variable es una etiqueta pegada a un valor

**Se crea al asignar:** No hay que declararla antes: `edad = 19` la crea.

**Python deduce el tipo:** El tipo es del valor, no de la variable.

**Debe existir antes de usarse:** Usar un nombre que nunca se asignó da `NameError`.

```python
edad = 19
print(edad, type(edad))
edad = "diecinueve"
print(edad, type(edad))
print(promedio)
```

Error que muestra Python:

```text
NameError: name 'promedio' is not defined
```

### Un buen nombre dice qué guarda la variable

- **`precio_unitario`:** ¿Es válido?: Sí, recomendado · Por qué: Descriptivo, en minúsculas y con guion bajo (estilo snake_case)
- **`totalVentas`:** ¿Es válido?: Sí · Por qué: Funciona, pero en Python se prefiere `total_ventas`
- **`x`, `dato1`:** ¿Es válido?: Sí, pero evítalo · Por qué: No dice qué guarda: el código se vuelve difícil de leer
- **`2nota`:** ¿Es válido?: No · Por qué: No puede empezar con un número
- **`nota final`:** ¿Es válido?: No · Por qué: No puede tener espacios
- **`for`, `if`, `True`:** ¿Es válido?: No · Por qué: Son palabras reservadas de Python
- **`año`:** ¿Es válido?: Sí, pero evítalo · Por qué: Python acepta tildes y ñ, aunque es mejor `anio` para evitar problemas

**Practica:** Ficha de estudiante (fácil), en la sección Ejercicios.

## 2.2 Asignar y actualizar

### Lo que pasa al asignar

**El orden es de derecha a izquierda.** Primero se calcula todo el lado derecho, con los valores que existen en ese momento; recién después se guarda en el nombre. Así se entiende `saldo = saldo + 50`: se lee el saldo actual, se suma, y el nombre pasa a apuntar al resultado.

**Una asignación no crea un vínculo.** `b = a` no significa que `b` seguirá a `a` para siempre. Cada variable apunta a un valor; si luego `a` apunta a otro, `b` sigue donde estaba.

```python
a = 5
b = a
a = a + 1
print(a, b)
```

Salida:

```text
6 5
```

**Intercambiar.** Si escribes `a = b` y luego `b = a`, pierdes un valor: en la segunda línea `a` ya cambió. Se necesita guardar uno antes, o usar la asignación múltiple, que calcula toda la derecha antes de guardar nada.

```python
a = 1
b = 2
a, b = b, a
print(a, b)
```

Salida:

```text
2 1
```

**Traza: tu mejor herramienta.** Para seguir un programa, escribe una tabla con una columna por variable y una fila por línea ejecutada. Es lo que hace Python, y es la manera de encontrar errores sin adivinar.

- `x = 3`: x vale 3
- `y = x * 2`: y vale 6, x sigue en 3
- `x = y - 1`: x vale 5, y sigue en 6
- `y += x`: y vale 11, x sigue en 5

### El signo = guarda un valor; no compara

**Cómo se lee:** `total = total + 1` se lee de derecha a izquierda: toma el valor actual de `total`, súmale 1 y guarda el resultado en `total`.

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

### += y sus parientes actualizan una variable en una línea

- **`x += 3`:** Equivale a: `x = x + 3` · Con `x = 10`, x queda en (real): `13`
- **`x -= 3`:** Equivale a: `x = x - 3` · Con `x = 10`, x queda en (real): `7`
- **`x *= 3`:** Equivale a: `x = x * 3` · Con `x = 10`, x queda en (real): `30`
- **`x /= 4`:** Equivale a: `x = x / 4` · Con `x = 10`, x queda en (real): `2.5`
- **`x //= 4`:** Equivale a: `x = x // 4` · Con `x = 10`, x queda en (real): `2`
- **`x %= 4`:** Equivale a: `x = x % 4` · Con `x = 10`, x queda en (real): `2`
- **`nombre += "!"`:** Equivale a: También sirve con texto · Con `x = 10`, x queda en (real): `'Ana!'`

### Se pueden asignar e intercambiar varias variables a la vez

En otros lenguajes, intercambiar necesita una variable auxiliar. En Python, `a, b = b, a` lo hace directo.

**Varias en una línea**

```python
nombre, edad = "Ana", 19
print(nombre, edad)
a = b = 0
print(a, b)
```

Salida:

```text
Ana 19
0 0
```

**Intercambiar dos valores**

```python
a = 5
b = 8
a, b = b, a
print(a, b)
```

Salida:

```text
8 5
```

### Ejercicio: Propina compartida

Una cuenta de 48.60 se paga entre 4 personas con 10 % de propina. Con variables de buen nombre, muestra la propina, el total y lo que paga cada una, redondeado a dos decimales con `round`.

**Salida esperada:**

```text
4.86
53.46
13.37
```

**Practica también:** Actualizar un saldo, Intercambiar en una línea, en la sección Ejercicios.

## 2.3 Mostrar variables y errores típicos

### Mostrar datos y entender los errores

`print` recibe varios valores separados por comas y los muestra separados por un espacio, sin importar su tipo. `sep` cambia ese separador y `end` cambia lo que se escribe al final, que normalmente es un salto de línea.

```python
print("Total", 15, True)
print(6, 11, 2026, sep="/")
print("Cargando", end="... ")
print("listo")
```

Salida:

```text
Total 15 True
6/11/2026
Cargando... listo
```

**Cómo leer un error.** Un mensaje de Python tiene una estructura: la línea donde pasó y, al final, el tipo de error con su explicación. Empieza siempre por la última línea.

- **`NameError`:** usaste un nombre que no existe todavía. Revisa el orden de las líneas y las mayúsculas.
- **`SyntaxError`:** Python no entiende cómo está escrito, y no llega a ejecutar nada. Suele faltar una comilla o un paréntesis.
- **`TypeError`:** la operación no admite esos tipos. Revisa de qué tipo es cada dato.

```python
precio = 10
print(Precio * 2)
```

Error que muestra Python:

```text
NameError: name 'Precio' is not defined. Did you mean: 'precio'?
```

**Un error más traicionero: el que no da error.** `promedio = 7 + 8 / 2` se ejecuta sin quejarse y da `11.0`, no `7.5`. Python hizo lo que escribiste, no lo que querías. Por eso conviene probar siempre con un caso cuyo resultado conoces de antemano.

### print muestra varias variables y se puede ajustar

**sep y end:** `sep` cambia lo que va entre los valores (por defecto, un espacio). `end` cambia lo que va al final (por defecto, un salto de línea).

```python
nombre = "Ana"
edad = 19
print(nombre, edad)
print(nombre, edad, sep=" | ")
print("Hola", end=" ")
print(nombre)
print("Total:", 2.5 * 4)
```

Salida:

```text
Ana 19
Ana | 19
Hola Ana
Total: 10.0
```

### Cuatro errores típicos con variables

- **`print(Nota)` cuando se creó `nota`:** Qué pasa: `NameError`: son nombres distintos · Cómo arreglarlo: Usar exactamente el mismo nombre
- **`2nota = 8`:** Qué pasa: `SyntaxError`: empieza con número · Cómo arreglarlo: `nota2 = 8`
- **`total = precio * cantidad` antes de crear `precio`:** Qué pasa: `NameError` · Cómo arreglarlo: Crear las variables antes de usarlas
- **`8 = nota`:** Qué pasa: `SyntaxError`: al revés · Cómo arreglarlo: El nombre va a la izquierda del `=`

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo.

```python
a = 3
b = a
a = a + 2
print(a, b)
x = 10
x += 5
x //= 4
print(x)
p, q = "uno", "dos"
p, q = q, p
print(p, q)
```

### Ejercicio: Promedio de tres notas

Crea tres variables con las notas `7.5`, `9` y `8`. Calcula el promedio en otra variable y muéstralo. Después súmale `0.5` puntos de bonificación con `+=` y muéstralo otra vez.

**Salida esperada:**

```text
8.166666666666666
8.666666666666666
```

## Resumen del tema

- Una variable apunta a un valor
- Asignación múltiple
- Reglas para nombrar
- Intercambiar valores
- = guarda, no compara
- print con sep y end
- Reasignar y +=
- Errores con variables

**Próximo tema:** Tema 3 · Conversiones entre datos: pasar de un tipo a otro.
