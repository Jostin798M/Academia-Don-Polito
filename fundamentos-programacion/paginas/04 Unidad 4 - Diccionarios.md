# Unidad 4 · Diccionarios

**Objetivo de la unidad:** usar diccionarios de un nivel para asociar, contar y transformar datos.

**Al terminar, el estudiante puede:**

- Crear, consultar y recorrer diccionarios.
- Contar frecuencias.
- Construir diccionarios desde listas, cadenas y otros diccionarios.
- Invertir un diccionario y explicar qué pasa con los valores repetidos.

---

## 4.1 Diccionarios de un nivel

Un diccionario guarda pares clave: valor. **Alcance del curso:** un solo nivel; como máximo, una lista simple como valor.

```python
estudiante = {"nombre": "Ana", "edad": 19, "notas": [8, 9]}

print(estudiante["nombre"])
estudiante["edad"] = 20
estudiante["carrera"] = "Computación"
print(estudiante)

for clave, valor in estudiante.items():
    print(clave, "→", valor)
```

Salida:

```text
Ana
{'nombre': 'Ana', 'edad': 20, 'notas': [8, 9], 'carrera': 'Computación'}
nombre → Ana
edad → 20
notas → [8, 9]
carrera → Computación
```

Las claves son únicas: repetir una sobrescribe su valor. Los valores sí pueden repetirse.

```python
stock = {"lápiz": 5, "lápiz": 8, "cuaderno": 8}
print(stock)
```

Salida:

```text
{'lápiz': 8, 'cuaderno': 8}
```

Pedir una clave que no existe da error:

```python
estudiante = {"nombre": "Ana"}
print(estudiante["telefono"])
```

Error que muestra Python:

```text
KeyError: 'telefono'
```

**Puntos clave (web del curso)**

- Pares clave: valor
- Acceso: dict[clave]
- Claves únicas
- Valores pueden repetirse

## 4.2 Contar con diccionarios

Es el patrón más útil de la unidad. Primero la forma explícita y después con `.get()`.

```python
palabras = ["sol", "mar", "sol", "luna", "sol", "mar"]

conteo = {}
for palabra in palabras:
    if palabra not in conteo:
        conteo[palabra] = 0
    conteo[palabra] = conteo[palabra] + 1
print(conteo)

conteo2 = {}
for palabra in palabras:
    conteo2[palabra] = conteo2.get(palabra, 0) + 1
print(conteo2)
```

Salida:

```text
{'sol': 3, 'mar': 2, 'luna': 1}
{'sol': 3, 'mar': 2, 'luna': 1}
```

**Puntos clave (web del curso)**

- Inicializar en 0
- Incrementar contador
- Verificar si existe clave
- .get(clave, 0)

**Actividad:** contar cuántas veces aparece cada letra en el nombre del estudiante.

## 4.3 Crear diccionarios desde listas

Desde listas paralelas, desde una lista de tuplas o interpretando una cadena con cierto formato.

```python
claves = ["ana", "luis"]
valores = [8, 9]
print(dict(zip(claves, valores)))

pares = [("ana", 8), ("luis", 9)]
print(dict(pares))

print({nombre: len(nombre) for nombre in claves})

texto = "ana:8,luis:9,sofia:7"
notas = {}
for parte in texto.split(","):
    nombre, nota = parte.split(":")
    notas[nombre] = int(nota)
print(notas)
```

Salida:

```text
{'ana': 8, 'luis': 9}
{'ana': 8, 'luis': 9}
{'ana': 3, 'luis': 4}
{'ana': 8, 'luis': 9, 'sofia': 7}
```

**Puntos clave (web del curso)**

- dict(zip(keys, values))
- Desde lista de tuplas
- Comprehension de dict
- Parsear strings

## 4.4 Crear diccionarios desde otros

Filtrar, transformar y combinar. Se crea un diccionario nuevo y el original no cambia.

```python
notas = {"ana": 8, "luis": 5, "sofia": 7}

aprobados = {}
for nombre, nota in notas.items():
    if nota >= 6:
        aprobados[nombre] = nota
print(aprobados)

sobre_cien = {nombre: nota * 10 for nombre, nota in notas.items()}
print(sobre_cien)

extra = {"pedro": 9, "ana": 10}
combinado = dict(notas)
combinado.update(extra)
print(combinado)
print(notas)
```

Salida:

```text
{'ana': 8, 'sofia': 7}
{'ana': 80, 'luis': 50, 'sofia': 70}
{'ana': 10, 'luis': 5, 'sofia': 7, 'pedro': 9}
{'ana': 8, 'luis': 5, 'sofia': 7}
```

**Puntos clave (web del curso)**

- Filtrar por condición
- Transformar valores
- Combinar diccionarios
- .update()

**Error frecuente:** `combinado = notas` no crea una copia, sino otro nombre para el mismo diccionario. Si luego se hace `.update()`, también cambia `notas`.

## 4.5 Invertir diccionarios

Intercambiar claves y valores solo es seguro si los valores son únicos. Con repetidos se pierde información sin ningún aviso.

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

Falta `ana`: la sobrescribió `sofia`. La solución es guardar una lista de claves.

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

Antes de invertir, se puede comprobar si los valores se repiten:

```python
def valores_unicos(diccionario):
    return len(set(diccionario.values())) == len(diccionario)

print(valores_unicos({"a": 1, "b": 2}), valores_unicos({"a": 1, "b": 1}))
```

Salida:

```text
True False
```

**Puntos clave (web del curso)**

- Valores deben ser únicos
- Problema: valores repetidos
- Solución: lista de claves
- Verificar antes

**Pregunta para la clase:** ¿se puede invertir `{"a": [1, 2]}` directamente?

**Respuesta esperada:** no. Una lista no puede ser clave porque es modificable, y Python da `TypeError: unhashable type: 'list'`.

---

## Ejercicios

### Ejercicio Basico - Diccionarios

**Dificultad:** Fácil

Ejercicio introductorio sobre creacion de diccionarios, acceso a valores y metodos basicos.

[Abrir en Colab](https://colab.research.google.com/drive/1qMz8N1KjLoLFgaoemU61nje0loXNX37a?usp=sharing)



### Ejercicio Intermedio - Diccionarios

**Dificultad:** Intermedio

Ejercicio sobre iteracion de diccionarios, conteo de frecuencias y diccionarios anidados.

[Abrir en Colab](https://colab.research.google.com/drive/1qMz8N1KjLoLFgaoemU61nje0loXNX37a?usp=sharing)



### Ejercicio Avanzado - Diccionarios

**Dificultad:** Avanzado

Ejercicio avanzado sobre transformacion de diccionarios, comprension de diccionarios y operaciones complejas.

[Abrir en Colab](https://colab.research.google.com/drive/1qMz8N1KjLoLFgaoemU61nje0loXNX37a?usp=sharing)
