# Tema 14 · Bucles con diccionarios

**Objetivo del tema:** recorrer y construir diccionarios.

**Dónde está:** Segundo parcial · 3 h de clase.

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

### Tres formas de recorrer

Al recorrer un diccionario con `for`, obtienes sus **claves**. Elige la forma según lo que necesites.

- **`for k in d`:** solo las claves; el valor se pide con `d[k]`.
- **`for v in d.values()`:** solo los valores, sin saber de quién son.
- **`for k, v in d.items()`:** ambos, ya desempaquetados. Suele ser la más clara.

```python
notas = {"Ana": 8, "Luis": 6}
for nombre in notas:
    print(nombre, notas[nombre])
for nombre, nota in notas.items():
    print(f"{nombre}: {nota}")
print(sum(notas.values()) / len(notas))
```

Salida:

```text
Ana 8
Luis 6
Ana: 8
Luis: 6
7.0
```

**No cambies las claves mientras recorres.** Agregar o quitar claves durante el recorrido da `RuntimeError`. Cambiar el valor de una clave existente sí está permitido. Si necesitas borrar, crea otro diccionario con lo que quieres conservar.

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

**Practica:** Inventario básico (fácil), en la sección Ejercicios.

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

**Practica también:** Notas por estudiante, en la sección Ejercicios.

## 14.2 Contar frecuencias

### Contar frecuencias

Es **el** problema típico de diccionarios y aparece siempre en los exámenes: cuántas veces aparece cada cosa. Recorres los datos, y para cada uno actualizas su contador.

```python
palabras = "sol mar sol luna sol mar".split()
cuenta = {}
for p in palabras:
    cuenta[p] = cuenta.get(p, 0) + 1
print(cuenta)
```

Salida:

```text
{'sol': 3, 'mar': 2, 'luna': 1}
```

**Por qué es mejor que `lista.count`.** Con `count`, cada palabra provoca que se recorra toda la lista, y con mil palabras eso son un millón de comparaciones. Con el diccionario, cada palabra se resuelve de inmediato: basta una sola pasada.

**Normaliza primero.** Si cuentas palabras reales, `Sol` y `sol` no deben separarse. Conviene usar `lower()` y quitar signos antes de contar.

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

**Practica:** Contar letras (fácil), en la sección Ejercicios.

**Practica también:** Producto más vendido, en la sección Ejercicios.

## 14.3 El mayor y listas como valor

### El mayor y las listas como valor

**El mayor.** `max(d)` compara claves, no valores. `max(d.values())` da el mayor valor, pero no quién lo tiene. Para obtener ambos, recórrelo y guarda los dos; si puede haber empates, guarda una lista.

```python
ventas = {"Ana": 120, "Luis": 340, "Eva": 90}
mejor = ""
mayor = 0
for nombre, valor in ventas.items():
    if valor > mayor:
        mayor = valor
        mejor = nombre
print(mejor, mayor)
```

Salida:

```text
Luis 340
```

**Una lista como valor.** Permite agrupar: una clave con muchos datos. El patrón es de dos pasos: si la clave no existe, crea la lista vacía; después agrega.

```python
registros = [("Ana", 8), ("Luis", 6), ("Ana", 10)]
por_persona = {}
for nombre, nota in registros:
    if nombre not in por_persona:
        por_persona[nombre] = []
    por_persona[nombre].append(nota)
print(por_persona)
```

Salida:

```text
{'Ana': [8, 10], 'Luis': [6]}
```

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

### Ejercicio: Agrupar por categoría

Escribe `agrupar(productos)`. Recibe una lista de diccionarios con `nombre` y `categoria`. Devuelve un diccionario con la lista de nombres por categoría. Prueba con: `print(agrupar([{"nombre": "pan", "categoria": "comida"}, {"nombre": "sal", "categoria": "comida"}]))`

**Salida esperada:**

```text
{'comida': ['pan', 'sal']}
```

**Practica también:** Índices: mejor nota de cada parcial, Índices: posiciones de cada palabra, en la sección Ejercicios.

## 14.4 Desde texto y listas paralelas

### Datos reales: texto y listas paralelas

**Listas paralelas.** Dos listas donde la misma posición corresponde a la misma persona: es la forma en que suelen llegar los datos de un examen. `zip` las recorre juntas sin índices, y evita salirte de una de ellas.

```python
nombres = ["Ana", "Luis", "Ana"]
montos = [10, 5, 20]
total = {}
for nombre, monto in zip(nombres, montos):
    total[nombre] = total.get(nombre, 0) + monto
print(total)
```

Salida:

```text
{'Ana': 30, 'Luis': 5}
```

**Desde líneas de texto.** La receta tiene tres pasos: separar cada línea, convertir lo necesario y guardar en el diccionario. Es lo que más adelante hará Pandas por ti con `read_csv`.

```python
filas = ["Ana,8", "Luis,6", "Eva,9"]
notas = {}
for fila in filas:
    nombre, nota = fila.split(",")
    notas[nombre] = int(nota)
print(notas)
```

Salida:

```text
{'Ana': 8, 'Luis': 6, 'Eva': 9}
```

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

**Practica:** De un texto a un diccionario (intermedio), en la sección Ejercicios.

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

**Practica también:** Listas paralelas, en la sección Ejercicios.

## 14.5 Filtrar y transformar

### Filtrar y transformar

Son los mismos patrones de las listas: crear uno vacío y agregar lo que cumple o lo transformado. No se modifica el original, para no tener problemas al recorrerlo.

```python
notas = {"Ana": 8, "Luis": 5, "Eva": 9}
aprobados = {}
for nombre, nota in notas.items():
    if nota >= 7:
        aprobados[nombre] = nota
print(aprobados)
```

Salida:

```text
{'Ana': 8, 'Eva': 9}
```

**Combinar dos diccionarios.** `update` reemplaza. Si quieres sumar, recorre uno y acumula en una copia del otro. Parte siempre de `dict(a)` si no quieres cambiar el original.

```python
a = {"pan": 2, "sal": 1}
b = {"pan": 3, "te": 4}
total = dict(a)
for clave, valor in b.items():
    total[clave] = total.get(clave, 0) + valor
print(total)
```

Salida:

```text
{'pan': 5, 'sal': 1, 'te': 4}
```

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

**Practica:** Filtrar aprobados (intermedio), en la sección Ejercicios.

**Practica también:** Votos por mesa, en la sección Ejercicios.

## 14.6 Invertir y repaso

### Invertir y ordenar

**Invertir.** Intercambiar clave y valor funciona solo si los valores no se repiten. Si se repiten, la versión simple pierde datos, porque una clave nueva pisa a la anterior. La solución es guardar listas.

```python
notas = {"Ana": 9, "Luis": 7, "Eva": 9}
print({v: k for k, v in notas.items()})
por_nota = {}
for nombre, nota in notas.items():
    if nota not in por_nota:
        por_nota[nota] = []
    por_nota[nota].append(nombre)
print(por_nota)
```

Salida:

```text
{9: 'Eva', 7: 'Luis'}
{9: ['Ana', 'Eva'], 7: ['Luis']}
```

**Ordenar.** Un diccionario se recorre en el orden de inserción. `sorted(d)` devuelve una lista con sus claves ordenadas. Para ordenar por valor, construye tuplas `(valor, clave)`, porque las tuplas se comparan por su primer elemento.

```python
notas = {"Ana": 9, "Luis": 7, "Eva": 10}
pares = []
for nombre, nota in notas.items():
    pares.append((nota, nombre))
pares.sort(reverse=True)
print(pares)
```

Salida:

```text
[(10, 'Eva'), (9, 'Ana'), (7, 'Luis')]
```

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

**Practica:** Invertir sin perder datos (avanzado), en la sección Ejercicios.

**Practica:** ¿Qué imprime? (intermedio), en la sección Ejercicios.

**Practica:** Corregir un programa (avanzado), en la sección Ejercicios.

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
