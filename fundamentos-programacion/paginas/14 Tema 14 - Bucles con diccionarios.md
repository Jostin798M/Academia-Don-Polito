# Tema 14 · Bucles con diccionarios

**Objetivo del tema:** recorrer y construir diccionarios.

**Dónde está:** Unidad 4 (Diccionarios) · Segundo parcial · 3 h de clase.

**Al terminar, puedes:**

- Recorrer un diccionario por claves, valores o pares
- Contar frecuencias y encontrar el mayor
- Construir diccionarios desde texto y listas
- Filtrar, transformar e invertir sin perder datos

**Regla de este tema:** Diccionarios de un solo nivel. No modifiques un diccionario mientras lo recorres: construye uno nuevo.

**Apartados:**

- 14.1 Recorrer
- 14.2 Contar frecuencias
- 14.3 El mayor y listas como valor
- 14.4 Desde texto y listas paralelas
- 14.5 Filtrar y transformar
- 14.6 Invertir y repaso

## 14.1 Recorrer

### Un diccionario se recorre por claves, valores o pares

**Solo claves:** Recorrer el diccionario directo da las claves.

**Solo valores:** Útil para sumar o contar valores.

**Clave y valor:** La forma más usada. Se desempaqueta como una tupla.

```python
notas = {"ana": 8, "luis": 9}
for nombre in notas:
    print(nombre)
```

Salida:

```text
ana
luis
```

```python
notas = {"ana": 8, "luis": 9}
for nota in notas.values():
    print(nota)
```

Salida:

```text
8
9
```

```python
notas = {"ana": 8, "luis": 9}
for n, nota in notas.items():
    print(n, "->", nota)
```

Salida:

```text
ana -> 8
luis -> 9
```

**Practica:** Inventario básico (fácil) está en la sección Ejercicios como U4-01.

### No agregues ni elimines claves mientras recorres

Cambiar el valor de una clave existente sí está permitido; agregar o eliminar claves durante el recorrido da `RuntimeError`.

**Eliminar al recorrer**

```python
notas = {"ana": 8, "luis": 4, "sofia": 9}
for nombre in notas:
    if notas[nombre] < 6:
        del notas[nombre]
```

Error que muestra Python:

```text
RuntimeError: dictionary changed size during iteration
```

**Construir uno nuevo**

```python
notas = {"ana": 8, "luis": 4, "sofia": 9}
aprobados = {}
for nombre, nota in notas.items():
    if nota >= 6:
        aprobados[nombre] = nota
print(aprobados)
```

Salida:

```text
{'ana': 8, 'sofia': 9}
```

**Practica también:** Notas por estudiante (U4-09), en la sección Ejercicios.

## 14.2 Contar frecuencias

### Contar frecuencias es el patrón más útil del tema

**Forma explícita**

```python
palabras = ["sol", "mar", "sol", "luna"]
conteo = {}
for palabra in palabras:
    if palabra not in conteo:
        conteo[palabra] = 0
    conteo[palabra] = conteo[palabra] + 1
print(conteo)
```

Salida:

```text
{'sol': 2, 'mar': 1, 'luna': 1}
```

**Con .get()**

```python
palabras = ["sol", "mar", "sol", "luna"]
conteo = {}
for palabra in palabras:
    conteo[palabra] = conteo.get(palabra, 0) + 1
print(conteo)
```

Salida:

```text
{'sol': 2, 'mar': 1, 'luna': 1}
```

### Así crece el diccionario en cada vuelta

- **`1`:** palabra: `"sol"` · conteo después de la vuelta: `{'sol': 1}`
- **`2`:** palabra: `"mar"` · conteo después de la vuelta: `{'sol': 1, 'mar': 1}`
- **`3`:** palabra: `"sol"` · conteo después de la vuelta: `{'sol': 2, 'mar': 1}`
- **`4`:** palabra: `"luna"` · conteo después de la vuelta: `{'sol': 2, 'mar': 1, 'luna': 1}`

```python
palabras = ["sol", "mar", "sol", "luna"]
conteo = {}
for palabra in palabras:
    conteo[palabra] = conteo.get(palabra, 0) + 1
print(conteo)
```

Salida:

```text
{'sol': 2, 'mar': 1, 'luna': 1}
```

**Practica:** Contar letras (fácil) está en la sección Ejercicios como U4-02.

**Practica también:** Producto más vendido (U4-11), en la sección Ejercicios.

## 14.3 El mayor y listas como valor

### Para el mayor valor, recorre los pares y guarda la clave

**Mismo algoritmo:** Es el «buscar el mayor» del tema 10, pero guardando también la clave. `max(ventas.values())` da el mayor valor, aunque no dice de qué producto es.

```python
ventas = {"pan": 7, "leche": 2, "queso": 5}
primero = list(ventas.keys())[0]
mejor, maximo = primero, ventas[primero]
for producto, cantidad in ventas.items():
    if cantidad > maximo:
        mejor, maximo = producto, cantidad
print(mejor, maximo)
print(max(ventas.values()))
```

Salida:

```text
pan 7
7
```

### Un valor puede ser una lista que va creciendo

**Alcance del curso:** Un solo nivel: como mucho, una lista simple como valor.

**Primero crea la lista vacía:** Si la clave no existe, `notas[nombre] = []`.

**Después agrega con append:** `notas[nombre].append(nota)` cambia la lista guardada.

```python
registros = [("ana", 8), ("luis", 7), ("ana", 9)]
notas = {}
for nombre, nota in registros:
    if nombre not in notas:
        notas[nombre] = []
    notas[nombre].append(nota)
print(notas)
print(sum(notas["ana"]) / len(notas["ana"]))
```

Salida:

```text
{'ana': [8, 9], 'luis': [7]}
8.5
```

**Practica también:** Índices: mejor nota de cada parcial (U4-15), Índices: posiciones de cada palabra (U4-16), en la sección Ejercicios.

## 14.4 Desde texto y listas paralelas

### Un texto con formato se convierte en diccionario con split

**Dos split:** El primero separa los registros; el segundo, la clave del valor dentro de cada registro. Es el `split` del tema 5 dentro de un `for`.

```python
texto = "ana:8,luis:9,sofia:7"
notas = {}
for parte in texto.split(","):
    nombre, nota = parte.split(":")
    notas[nombre] = int(nota)
print(notas)
```

Salida:

```text
{'ana': 8, 'luis': 9, 'sofia': 7}
```

**Practica:** De un texto a un diccionario (intermedio) está en la sección Ejercicios como U4-05.

### Sin zip, se recorren las dos listas con un índice

Caso especial: si las listas no tienen el mismo tamaño, `zip` se detiene en la más corta y el índice puede dar `IndexError`.

**Con índice**

```python
nombres = ["ana", "luis"]
edades = [19, 20]
resultado = {}
for i in range(len(nombres)):
    resultado[nombres[i]] = edades[i]
print(resultado)
```

Salida:

```text
{'ana': 19, 'luis': 20}
```

**Comprehension de diccionario**

```python
nombres = ["ana", "luis"]
print({n: len(n) for n in nombres})
```

Salida:

```text
{'ana': 3, 'luis': 4}
```

**Practica también:** Listas paralelas (U4-06), en la sección Ejercicios.

## 14.5 Filtrar y transformar

### Filtrar y transformar crean un diccionario nuevo

**El original no cambia:** Se crea un diccionario vacío y se llena solo con lo que interesa. `notas` sigue igual al final.

```python
notas = {"ana": 8, "luis": 5, "sofia": 7}
aprobados = {}
for nombre, nota in notas.items():
    if nota >= 6:
        aprobados[nombre] = nota
print(aprobados)
sobre_cien = {n: nota * 10 for n, nota in notas.items()}
print(sobre_cien)
print(notas)
```

Salida:

```text
{'ana': 8, 'sofia': 7}
{'ana': 80, 'luis': 50, 'sofia': 70}
{'ana': 8, 'luis': 5, 'sofia': 7}
```

**Practica:** Filtrar aprobados (intermedio) está en la sección Ejercicios como U4-07.

**Practica también:** Votos por mesa (U4-12), en la sección Ejercicios.

## 14.6 Invertir y repaso

### Invertir con valores repetidos pierde datos sin avisar

Piensa: ¿se puede invertir `{"a": [1, 2]}` directamente?

**Se pierde «ana»**

```python
notas = {"ana": 8, "luis": 9, "sofia": 8}
invertido = {}
for nombre, nota in notas.items():
    invertido[nota] = nombre
print(invertido)
```

Salida:

```text
{8: 'sofia', 9: 'luis'}
```

**Con una lista de claves**

```python
notas = {"ana": 8, "luis": 9, "sofia": 8}
invertido = {}
for nombre, nota in notas.items():
    if nota not in invertido:
        invertido[nota] = []
    invertido[nota].append(nombre)
print(invertido)
```

Salida:

```text
{8: ['ana', 'sofia'], 9: ['luis']}
```

### Antes de invertir, comprueba si hay valores repetidos

**Cómo funciona:** `set` elimina los repetidos. Si al quitarlos queda la misma cantidad de valores, todos eran únicos y se puede invertir sin perder datos.

```python
def valores_unicos(diccionario):
    return len(set(diccionario.values())) == len(diccionario)
print(valores_unicos({"a": 1, "b": 2}))
print(valores_unicos({"a": 1, "b": 1}))
```

Salida:

```text
True
False
```

**Practica:** Invertir sin perder datos (avanzado) está en la sección Ejercicios como U4-10.

**Practica:** ¿Qué imprime? (intermedio) está en la sección Ejercicios como U4-08.

**Practica:** Corregir un programa (avanzado) está en la sección Ejercicios como U4-13.

### Ejercicio: Ventas por ciudad

A partir de `ventas = ["Quito;20", "Guayaquil;35", "Quito;15", "Cuenca;10", "Guayaquil;5"]`, construye un diccionario con el total por ciudad. Después muestra cada ciudad con su total y, al final, la ciudad con más ventas.

**Salida esperada:**

```text
Quito 35
Guayaquil 40
Cuenca 10
Más ventas: Guayaquil
```

## Resumen del tema

- Recorrer claves, valores o pares
- Construir desde texto
- Contar frecuencias
- Filtrar y transformar
- El mayor de un diccionario
- Invertir sin perder datos
- Listas como valor
- No modificar al recorrer

**Próximo tema:** Tema 15 · NumPy: vectores, matrices y operaciones sin bucles.
