# Tema 6 · Estructuras condicionales

**Objetivo del tema:** hacer que el programa decida.

**Dónde está:** Primer parcial · 2 h de clase.

**Al terminar, puedes:**

- Escribir condiciones con operadores de comparación
- Combinar condiciones con and, or y not
- Elegir entre if, if/else e if/elif/else
- Ordenar las condiciones para obtener el resultado correcto

**Regla de este tema:** Cada bloque termina la línea con dos puntos y se indenta con 4 espacios. Ordena los elif de la condición más exigente a la menos exigente.

**Apartados:**

- 6.1 Comparar y combinar condiciones
- 6.2 if, elif y else
- 6.3 El orden importa

## 6.1 Comparar y combinar condiciones

### Una condición es una pregunta

Una comparación produce un valor como cualquier cálculo: `edad >= 18` da `True` o `False`, y se puede guardar en una variable o imprimir. Eso significa que un `if` no tiene nada de mágico: solo mira si lo que recibe es verdadero.

```python
edad = 20
es_adulto = edad >= 18
print(es_adulto)
print(type(es_adulto))
```

Salida:

```text
True
<class 'bool'>
```

**`=` frente a `==`.** Uno guarda y el otro pregunta. `x = 5` pone un valor en `x`, y `x == 5` pregunta si ya lo tiene.

**Comparar textos.** Python compara carácter por carácter según su código, y las mayúsculas van antes que las minúsculas. Por eso `"Zeta" < "ana"` es verdadero, y `"10" < "9"` también: compara el `1` con el `9` sin ver números. Normaliza con `lower()`, y convierte a número si vas a comparar cantidades.

```python
print("Zeta" < "ana")
print("10" < "9", 10 < 9)
print("ana" == "Ana", "ana" == "Ana".lower())
```

Salida:

```text
True
True False
False True
```

**`and`, `or` y `not`.** `and` solo es verdadero si ambas lo son; `or` si al menos una lo es; `not` invierte. Se resuelve primero `not`, luego `and` y después `or`. Cuando combines `and` y `or`, usa paréntesis: te ahorrarás errores.

**Se detienen en cuanto saben la respuesta.** Si la izquierda de un `and` es falsa, la derecha ni se evalúa. Esto se puede aprovechar para proteger una operación peligrosa.

```python
divisor = 0
print(divisor != 0 and 10 / divisor > 2)
```

Salida:

```text
False
```

**El error clásico del `or`.** `dia == "sab" or "dom"` siempre se considera verdadero, porque `"dom"` no está vacío. Cada lado debe ser una pregunta completa: `dia == "sab" or dia == "dom"`.

### Una condición es una pregunta que responde True o False

- **`==`:** Significa: Igual a · Ejemplo con `nota = 7`: `nota == 7` · Resultado real: `True`
- **`!=`:** Significa: Distinto de · Ejemplo con `nota = 7`: `nota != 10` · Resultado real: `True`
- **`>` y `<`:** Significa: Mayor que, menor que · Ejemplo con `nota = 7`: `nota > 9` · Resultado real: `False`
- **`>=` y `<=`:** Significa: Mayor o igual, menor o igual · Ejemplo con `nota = 7`: `nota >= 7` · Resultado real: `True`
- **Encadenada:** Significa: Entre dos valores · Ejemplo con `nota = 7`: `6 <= nota <= 10` · Resultado real: `True`
- **`in`:** Significa: ¿Está dentro? · Ejemplo con `nota = 7`: `"a" in "hola"` · Resultado real: `True`
- **Con texto:** Significa: Orden alfabético; mayúsculas primero · Ejemplo con `nota = 7`: `"Ana" < "ana"` · Resultado real: `True`

No confundir: `=` guarda un valor y `==` compara dos valores.

### and, or y not combinan condiciones

- **`and`:** Es True cuando…: Se cumplen las dos · Ejemplo (`edad = 20`, `matricula = False`): `edad >= 18 and matricula` · Resultado real: `False`
- **`or`:** Es True cuando…: Se cumple al menos una · Ejemplo (`edad = 20`, `matricula = False`): `edad >= 18 or matricula` · Resultado real: `True`
- **`not`:** Es True cuando…: La condición es falsa · Ejemplo (`edad = 20`, `matricula = False`): `not matricula` · Resultado real: `True`
- **Combinados:** Es True cuando…: `not` se evalúa primero, luego `and`, luego `or` · Ejemplo (`edad = 20`, `matricula = False`): `not matricula and edad > 30` · Resultado real: `False`
- **Con paréntesis:** Es True cuando…: Los paréntesis deciden el orden · Ejemplo (`edad = 20`, `matricula = False`): `not (matricula and edad > 30)` · Resultado real: `True`

Cortocircuito: si la primera parte de un `and` es falsa, Python ya no evalúa la segunda. Lo aprovecharemos en el tema 7 para evitar errores.

### and solo es True si ambas lo son; or, si al menos una

```text
A      B      A and B   A or B   not A
True   True   True      True     False
True   False  False     True     False
False  True   False     True     True
False  False  False     False    True
```

## 6.2 if, elif y else

### Cómo se ejecuta un if

Python evalúa cada condición de arriba hacia abajo y entra en el **primer** bloque verdadero. Después salta al final, y no revisa las demás. `else` no tiene condición: atrapa todo lo que no entró antes. La indentación no es decoración: es lo que dice qué líneas dependen de la condición.

```python
nota = 7
if nota >= 9:
    print("Excelente")
elif nota >= 7:
    print("Aprobado")
else:
    print("Reprobado")
print("Esto se ejecuta siempre")
```

Salida:

```text
Aprobado
Esto se ejecuta siempre
```

**Varios `if` o `if` con `elif`.** No son equivalentes. Con `elif` se ejecuta como máximo uno, porque las opciones se excluyen. Con varios `if` seguidos, cada uno decide por su cuenta. Usa `elif` para elegir **una** opción, y varios `if` para cosas independientes.

```python
n = 15
if n % 3 == 0:
    print("múltiplo de 3")
if n % 5 == 0:
    print("múltiplo de 5")
```

Salida:

```text
múltiplo de 3
múltiplo de 5
```

**No repitas lo que ya sabes.** Si llegaste a un `elif`, ya sabes que la condición anterior fue falsa. Escribir `elif nota >= 7 and nota < 9` sobra, y además es otra oportunidad para equivocarse.

**Cómo probar una decisión.** Hay que pasar por cada camino, y probar los **valores frontera**: si el límite es 7, prueba 6.99, 7 y 7.01. La mayoría de errores viven en `>` en lugar de `>=`.

### Python evalúa la condición y elige un solo camino

Python sigue tres pasos:

- **Condición:** evalúa la expresión, por ejemplo `nota >= 6`.
- **Resultado:** obtiene `True` o `False`.
- **Camino:** con `True` ejecuta el bloque del `if`; con `False`, el del `else`.

```python
nota = 7.5
if nota >= 6:
    print("Aprobado")
else:
    print("Reprobado")
print("Fin")
```

Salida:

```text
Aprobado
Fin
```

### Tres formas de decidir según cuántos caminos hay

**Un camino: `if`:** Si la condición es falsa, se salta el bloque y sigue.

**Dos caminos: `if` y `else`:** Siempre se ejecuta uno de los dos bloques.

**Varios caminos: `elif`:** Se revisa de arriba abajo y se ejecuta solo el primer bloque verdadero.

Reglas: dos puntos al final de cada línea, bloque indentado con 4 espacios, `else` sin condición y siempre al final. `elif` y `else` son opcionales.

```python
nota = 9
if nota >= 9:
    print("Felicidades")
print("Fin")
```

Salida:

```text
Felicidades
Fin
```

```python
nota = 5
if nota >= 6:
    print("Aprobado")
else:
    print("Reprobado")
```

Salida:

```text
Reprobado
```

```python
nota = 7.5
if nota >= 9:
    print("Excelente")
elif nota >= 7:
    print("Bueno")
else:
    print("Por mejorar")
```

Salida:

```text
Bueno
```

### La indentación decide qué líneas pertenecen al if

**Sin indentar:** Si el bloque no está indentado, Python no sabe qué va dentro del `if`.

```python
nota = 4
if nota >= 6:
    print("Aprobado")
    print("Felicitaciones")
print("Nota registrada")
```

Salida:

```text
Nota registrada
```

```text
nota = 8
if nota > 6:
print("Aprobado")
```

```text
IndentationError: expected an indented block after 'if' statement on line 2
```

### Ejercicio: Clasificación de peso

Pide peso en kg y estatura en metros. Calcula el índice (peso entre estatura al cuadrado). Muestra `Bajo` con menos de 18.5, `Normal` hasta 24.9 y `Alto` por encima.

**Salida esperada:**

```text
Peso: 50
Estatura: 1.75
Bajo
```

**Practica también:** Aprobar con asistencia, en la sección Ejercicios.

## 6.3 El orden importa

### Por qué el orden decide el resultado

Como gana la primera condición verdadera, debes ordenar de la más exigente a la menos exigente. Si no, una condición amplia «tapa» a las que siguen y esas líneas nunca se ejecutan, sin que aparezca ningún error.

```python
nota = 95
if nota >= 60:
    print("Bueno")
elif nota >= 90:
    print("Excelente")
```

Salida:

```text
Bueno
```

Aquí `Excelente` no aparecerá jamás: todo lo que sea 90 o más ya entró en el primer bloque.

**Cómo diseñar la cadena.** Antes de programar, escribe los casos en una recta o una tabla, y comprueba que cubran todos los valores sin huecos. Empieza por un extremo (de mayor a menor o de menor a mayor) y mantén esa dirección. Si un caso es más específico que otro, como un múltiplo de 15 frente a un múltiplo de 3, el específico va primero.

### Con elif, el orden de las condiciones decide el resultado

**Orden incorrecto:** Un 9.5 sale «Aprobado» porque `nota >= 6` ya es verdadera y Python no revisa las demás. Ordena de la condición más exigente a la menos exigente.

```python
nota = 9.5
if nota >= 6:
    categoria = "Aprobado"
elif nota >= 7:
    categoria = "Bueno"
elif nota >= 9:
    categoria = "Excelente"
else:
    categoria = "Reprobado"
print(categoria)
```

Salida:

```text
Aprobado
```

### Varios if revisan todo; elif se detiene en el primero verdadero

Usa `elif` cuando los casos se excluyen entre sí: solo una categoría puede ser la correcta.

**Tres if separados**

```python
nota = 9.5
if nota >= 9:
    print("Excelente")
if nota >= 7:
    print("Bueno")
if nota >= 6:
    print("Aprobado")
```

Salida:

```text
Excelente
Bueno
Aprobado
```

**If con elif**

```python
nota = 9.5
if nota >= 9:
    print("Excelente")
elif nota >= 7:
    print("Bueno")
elif nota >= 6:
    print("Aprobado")
```

Salida:

```text
Excelente
```

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo.

```python
temperatura = 24
if temperatura > 30:
    print("Calor")
elif temperatura > 20:
    print("Agradable")
else:
    print("Frío")
edad = 16
if edad >= 18 or edad == 16:
    print("Puede inscribirse")
print("Listo")
```

**Practica:** Clasificar una nota (fácil), en la sección Ejercicios.

### Ejercicio: Par o impar

Pide un número entero y muestra si es `par` o `impar`. Además, si es mayor que 100, muestra `Número grande`.

**Entradas de ejemplo:**

```text
128
```

**Salida esperada:**

```text
Número: 128
par
Número grande
```

### Ejercicio: Tarifa de bus

Pide la edad. Menores de 12 pagan `$0.15`; de 65 en adelante, `$0.15`; el resto, `$0.30`. Muestra la tarifa con dos decimales, por ejemplo `Tarifa: $0.30`. Usa `or` para no repetir el caso de la tarifa reducida.

**Entradas de ejemplo:**

```text
70
```

**Salida esperada:**

```text
Edad: 70
Tarifa: $0.15
```

**Practica también:** Descuento por compra, en la sección Ejercicios.

## Resumen del tema

- Operadores de comparación
- elif: varios caminos
- Operadores lógicos
- El orden de los elif
- if: un camino
- Indentación
- if y else: dos caminos
- Diagrama de flujo

**Próximo tema:** Tema 7 · Condicionales avanzadas: casos especiales, anidar y match.
