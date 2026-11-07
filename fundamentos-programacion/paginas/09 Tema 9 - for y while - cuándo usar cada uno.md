# Tema 9 · for y while: cuándo usar cada uno

**Objetivo del tema:** elegir el bucle adecuado.

**Dónde está:** Primer parcial · 1 h de clase.

**Al terminar, puedes:**

- Explicar por qué un programa necesita repetir
- Reconocer la estructura de for y de while
- Resolver el mismo problema con los dos bucles
- Decidir qué bucle usar en cada escenario

**Regla de este tema:** Si sabes qué recorrer o cuántas veces repetir, usa for. Si repites hasta que algo pase, usa while. Sin break, continue ni pass.

**Apartados:**

- 9.1 Por qué repetir
- 9.2 El mismo problema con cada bucle
- 9.3 Cómo elegir el bucle

## 9.1 Por qué repetir

### Repetir sin copiar

Si un programa debe sumar tres notas, se pueden escribir tres líneas. ¿Y si son 500? ¿Y si no sabes cuántas son? Un bucle describe el trabajo **una vez**, y dice cuándo repetirlo. Sin bucles, el tamaño del programa crecería con el de los datos.

Todo problema de repetición tiene las mismas preguntas: ¿qué se repite?, ¿qué cambia de una vuelta a otra?, ¿cuándo termina?

**`for` recorre algo que ya existe.** Por cada elemento, ejecuta el bloque. Termina solo cuando se acaban los elementos.

**`while` repite mientras una condición sea verdadera.** Es más general, pero tú eres responsable de que la condición llegue a ser falsa.

```python
for i in range(3):
    print("for, vuelta", i)

i = 0
while i < 3:
    print("while, vuelta", i)
    i += 1
```

Salida:

```text
for, vuelta 0
for, vuelta 1
for, vuelta 2
while, vuelta 0
while, vuelta 1
while, vuelta 2
```

### Un bucle evita escribir la misma línea muchas veces

Sin bucle, si la lista tuviera 500 notas habría que escribir 500 líneas. Con bucle, las mismas tres líneas sirven para cualquier tamaño.

**Sin bucle**

```python
notas = [7, 9, 6, 8]
print(notas[0] * 10)
print(notas[1] * 10)
print(notas[2] * 10)
print(notas[3] * 10)
```

Salida:

```text
70
90
60
80
```

**Con bucle**

```python
notas = [7, 9, 6, 8]
for nota in notas:
    print(nota * 10)
```

Salida:

```text
70
90
60
80
```

### for recorre; while repite mientras se cumpla algo

**`for`: recorre:** La variable toma cada elemento. Termina sola al acabar la colección.

**`while`: repite mientras:** Revisa la condición antes de cada vuelta. Tú debes cambiar algo para que termine.

```python
for nota in [7, 9, 6]:
    print(nota)
```

Salida:

```text
7
9
6
```

```python
contador = 3
while contador > 0:
    print(contador)
    contador -= 1
```

Salida:

```text
3
2
1
```

### for cuando sabes qué recorrer; while cuando esperas algo

- **Repite…:** `for`: Una vez por cada elemento · `while`: Mientras la condición sea `True`
- **Sabes cuántas vueltas:** `for`: Sí, de antemano · `while`: No necesariamente
- **Termina:** `for`: Solo, al acabar los elementos · `while`: Cuando la condición se vuelve `False`
- **Riesgo:** `for`: Casi ninguno · `while`: Bucle infinito si nada cambia la condición
- **Ejemplos:** `for`: Sumar notas, recorrer un texto · `while`: Validar una entrada, menú, buscar y parar

## 9.2 El mismo problema con cada bucle

### Mismo problema, dos soluciones

Comparar los dos bucles enseña qué hace cada uno. `for` esconde tres cosas que `while` obliga a escribir: el valor inicial, la condición y el avance. Cada una es una oportunidad de equivocarse.

```python
total = 0
for n in range(1, 6):
    total += n
print(total)

total = 0
n = 1
while n <= 5:
    total += n
    n += 1
print(total)
```

Salida:

```text
15
15
```

**Acumulador: el patrón que más usarás.** Una variable antes del bucle guarda el resultado parcial, y en cada vuelta se actualiza. El valor inicial importa: 0 para sumar, 1 para multiplicar, `""` para unir texto y `[]` para reunir elementos. Si lo pones dentro del bucle, se reinicia en cada vuelta y el resultado será incorrecto.

**Contador.** Es un acumulador que suma 1 cada vez. Sirve para saber cuántas vueltas hubo o cuántas veces se cumplió algo.

### Contar es más natural con for

Con `while` hay que crear el contador, revisarlo y actualizarlo a mano: tres lugares donde equivocarse. `for` con `range` lo hace solo.

**Con for**

```python
for i in range(1, 6):
    print(i, end=" ")
```

Salida:

```text
1 2 3 4 5
```

**Con while**

```python
i = 1
while i <= 5:
    print(i, end=" ")
    i += 1
```

Salida:

```text
1 2 3 4 5
```

### Repetir hasta que el usuario diga basta es trabajo de while

Patrón de `while` con entrada: se pide un dato antes del bucle y otro al final de cada vuelta.

**Con while**

```python
total = 0
dato = input("Número: ")
while dato != "FIN":
    total += float(dato)
    dato = input("Número: ")
print("Suma:", total)
```

**¿y con for?**

```text
No hay una colección que recorrer:
no sabemos cuántos números
escribirá el usuario.
for no es la herramienta adecuada.
```

### Recorrer todo es for; parar al encontrar es while

En el curso no se usa `break`: si necesitas detenerte antes del final, la condición del `while` debe decirlo.

**For · revisa todos**

```python
numeros = [4, 7, -2, 9]
negativos = 0
for n in numeros:
    if n < 0:
        negativos += 1
print(negativos)
```

Salida:

```text
1
```

**While · se detiene en el primero**

```python
numeros = [4, 7, -2, 9]
i = 0
while i < len(numeros) and numeros[i] >= 0:
    i += 1
print(i)
```

Salida:

```text
2
```

### Ejercicio: Dígitos de un entero

Pide un entero positivo y cuenta sus dígitos con `while`, sin convertirlo a texto.

**Salida esperada:**

```text
n: 90210
5
```

**Practica también:** Contar con los dos bucles, en la sección Ejercicios.

## 9.3 Cómo elegir el bucle

### Cómo elegir el bucle

La regla es simple: **¿sabes de antemano qué vas a recorrer?**

- **Sí: usa `for`.** Los elementos de una lista, los números del 1 al 100, las letras de un texto. Aunque no sepas la cantidad exacta, la tiene el dato.
- **No, depende de lo que pase: usa `while`.** Pedir una clave hasta que sea correcta, dividir hasta llegar a cero, jugar hasta que alguien gane.

**Por qué este curso no usa `break`.** Con `break`, el bucle tiene salidas escondidas a mitad del cuerpo y hay que leerlo entero para saber cuándo termina. Si en su lugar pones todas las condiciones de salida en el `while`, una sola línea explica el comportamiento. Es una disciplina que obliga a pensar mejor el problema.

```python
notas = [8, 7, 3, 9]
i = 0
while i < len(notas) and notas[i] >= 5:
    i += 1
print(i)
```

Salida:

```text
2
```

Aquí se detiene en la primera nota menor que 5, y `i < len(notas)` va primero para no salirse de la lista. Al terminar, si `i` es igual a la longitud, sabes que no encontró ninguna.

### Cada escenario tiene su bucle natural

- **Sumar las notas de una lista:** Bucle: `for` · Por qué: Hay una colección para recorrer
- **Contar las vocales de un texto:** Bucle: `for` · Por qué: Un texto se recorre letra por letra
- **Mostrar la tabla del 7:** Bucle: `for` · Por qué: Se sabe cuántas vueltas: `range(1, 11)`
- **Pedir la edad hasta que sea válida:** Bucle: `while` · Por qué: No se sabe cuántos intentos hará falta
- **Menú que se repite hasta elegir «Salir»:** Bucle: `while` · Por qué: Termina cuando el usuario decide
- **Encontrar la posición del primer negativo:** Bucle: `while` · Por qué: Hay que detenerse antes del final
- **Duplicar un capital hasta pasar $1000:** Bucle: `while` · Por qué: Se repite hasta cumplir una meta

### Tres preguntas para elegir el bucle

Hazte estas preguntas en orden:

- **¿Hay una colección?** Si tienes una lista, un texto o un rango, usa `for`.
- **¿Sabes cuántas vueltas son?** Si lo sabes, usa `for` con `range`.
- **¿Repites hasta que pase algo?** Si es así, usa `while` con una condición clara.

```python
capital = 100
anios = 0
while capital <= 1000:
    capital *= 1.5
    anios += 1
print(anios, round(capital, 2))
```

Salida:

```text
6 1139.06
```

### Cada bucle tiene su error típico

- **`while`:** Error típico: Olvidar actualizar la variable · Qué pasa: Bucle infinito · Cómo evitarlo: Revisar que algo cambie en cada vuelta
- **`while`:** Error típico: Condición que nunca es falsa · Qué pasa: Bucle infinito · Cómo evitarlo: Probar el caso que debe terminarlo
- **`while`:** Error típico: Usar `<=` en vez de `<` con índices · Qué pasa: `IndexError` · Cómo evitarlo: `i < len(lista)`
- **`for`:** Error típico: Recorrer un número: `for i in 5` · Qué pasa: `TypeError` · Cómo evitarlo: `for i in range(5)`
- **`for`:** Error típico: Modificar la lista mientras se recorre · Qué pasa: Se saltan elementos · Cómo evitarlo: Construir una lista nueva
- **Ambos:** Error típico: Línea en la indentación equivocada · Qué pasa: Resultado incorrecto · Cómo evitarlo: Revisar qué va dentro del bucle

Un bucle infinito se detiene con Ctrl+C en la consola.

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo.

```python
for i in range(3):
    print("for", i)
j = 3
while j > 0:
    print("while", j)
    j -= 2
print("fin", j)
```

### Ejercicio: Elige el bucle

Resuelve los dos casos y explica qué bucle usaste. A: muestra los múltiplos de 5 entre 5 y 30. B: a partir de `10`, ve dividiendo entre 2 (división entera) hasta que el número sea `0`, mostrando cada valor.

**Salida esperada:**

```text
5 10 15 20 25 30
10 5 2 1
```

**Practica también:** Años hasta duplicar, en la sección Ejercicios.

## Resumen del tema

- Por qué repetir
- Mismo problema, dos bucles
- Anatomía de for
- Escenarios típicos
- Anatomía de while
- Preguntas para decidir
- Tabla comparativa
- Riesgos de cada uno

**Próximo tema:** Tema 10 · Bucle for: recorrer, range y patrones.
