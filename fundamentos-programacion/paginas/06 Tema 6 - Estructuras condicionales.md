# Tema 6 · Estructuras condicionales

**Objetivo del tema:** hacer que el programa decida.

**Dónde está:** Unidad 2 (Estructuras de Control) · Primer parcial · 2 h de clase.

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

**Practica también:** Aprobar con asistencia (U2-22), en la sección Ejercicios.

## 6.3 El orden importa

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

**Practica:** Clasificar una nota (fácil) está en la sección Ejercicios como U2-01.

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

**Practica también:** Descuento por compra (U2-23), en la sección Ejercicios.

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
