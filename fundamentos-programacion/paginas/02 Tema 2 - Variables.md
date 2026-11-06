# Tema 2 · Variables

**Objetivo del tema:** guardar datos con nombres claros.

**Dónde está:** Unidad 1 (Variables y Tipos de Datos) · Primer parcial · 2 h de clase.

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

**Practica:** Ficha de estudiante (fácil) está en la sección Ejercicios como U1-01.

## 2.2 Asignar y actualizar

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

**Practica también:** Actualizar un saldo (U1-23), Intercambiar en una línea (U1-24), en la sección Ejercicios.

## 2.3 Mostrar variables y errores típicos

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
