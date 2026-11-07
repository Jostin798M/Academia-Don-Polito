# Tema 13 · Diccionarios

**Objetivo del tema:** guardar datos con nombre.

**Dónde está:** Segundo parcial · 2 h de clase.

**Al terminar, puedes:**

- Explicar en qué se diferencia un diccionario de una lista
- Crear diccionarios y consultar sin errores
- Agregar, cambiar y eliminar pares
- Usar los métodos principales y copiar correctamente

**Regla de este tema:** Diccionarios de un solo nivel; como máximo, una lista simple como valor. Las funciones reciben sus datos por parámetro.

**Apartados:**

- 13.1 Lista o diccionario
- 13.2 Consultar
- 13.3 Modificar y métodos
- 13.4 Crear y copiar

## 13.1 Lista o diccionario

### Buscar por nombre, no por posición

En una lista, para encontrar el precio del pan tendrías que saber en qué posición está. En un diccionario lo preguntas directamente: `precios["pan"]`. Funciona como un diccionario real: se busca por la palabra, sin leer todas las páginas.

**La diferencia de fondo es la velocidad.** Para saber si algo está en una lista, Python puede tener que revisar todos sus elementos. Un diccionario calcula dónde está la clave a partir de su valor, y responde casi de inmediato sin importar su tamaño.

**Reglas de las claves.** Son únicas: asignar una clave existente reemplaza su valor. Deben ser inmutables: texto, número o tupla, pero no una lista. Los valores pueden ser de cualquier tipo. Desde Python 3.7, se conserva el orden en que se insertaron.

```python
persona = {"nombre": "Ana", "nota": 8.5, "nota": 9}
print(persona)
print(len(persona))
```

Salida:

```text
{'nombre': 'Ana', 'nota': 9}
2
```

**Cómo elegir.** Si los datos tienen un orden y son de la misma clase, usa una lista. Si cada dato tiene un nombre, o buscarás por algo que no es una posición, usa un diccionario.

### Una lista busca por posición; un diccionario, por nombre

Cada elemento es un par `clave: valor`. La clave es el nombre con el que buscas; el valor, el dato que guardas.

**Lista · hay que recordar las posiciones**

```python
estudiante = ["Ana", 19, "Computación"]
print(estudiante[2])
```

Salida:

```text
Computación
```

**Diccionario · cada dato tiene nombre**

```python
estudiante = {
    "nombre": "Ana",
    "edad": 19,
    "carrera": "Computación",
}
print(estudiante["carrera"])
```

Salida:

```text
Computación
```

### Usa un diccionario cuando cada dato tiene un nombre

- **Notas de un estudiante, en orden:** Mejor estructura: Lista · Ejemplo: `[8, 9, 7]`
- **Datos de una persona: nombre, edad, carrera:** Mejor estructura: Diccionario · Ejemplo: `{"nombre": "Ana", "edad": 19}`
- **Precio de cada producto:** Mejor estructura: Diccionario · Ejemplo: `{"pan": 0.25, "leche": 1.1}`
- **Cuántas veces aparece cada palabra:** Mejor estructura: Diccionario · Ejemplo: `{"sol": 2, "mar": 1}`
- **Una coordenada fija:** Mejor estructura: Tupla · Ejemplo: `(0, 0)`
- **Notas de cada estudiante:** Mejor estructura: Diccionario con listas · Ejemplo: `{"ana": [8, 9], "luis": [7]}`

### Las claves son únicas y deben ser inmutables

**Se crea con llaves:** `{"pan": 0.25}`. El diccionario vacío es `{}`.

**Claves únicas:** Si repites una clave, el último valor reemplaza al anterior.

**Los valores pueden repetirse:** Dos productos pueden costar lo mismo.

**Claves válidas: texto, números, tuplas:** Una lista no puede ser clave porque se puede modificar.

```python
stock = {"lapiz": 5, "lapiz": 8, "cuaderno": 8}
print(stock)
print(len(stock))
coordenadas = {(0, 0): "origen", 1: "uno"}
print(coordenadas[(0, 0)])
mal = {[1, 2]: "lista"}
```

Error que muestra Python:

```text
TypeError: cannot use 'list' as a dict key (unhashable type: 'list')
```

## 13.2 Consultar

### Consultar sin que falle

`d["clave"]` da `KeyError` si la clave no existe. Eso es bueno si la clave **debe** existir, porque revela un error. `d.get("clave", valor)` no falla y devuelve el valor alternativo: conviene cuando puede faltar.

```python
precios = {"pan": 0.25, "sal": 0}
print(precios.get("cafe"))
print(precios.get("cafe", 0))
print("sal" in precios)
print(bool(precios.get("sal")))
```

Salida:

```text
None
0
True
False
```

**Una trampa con `get`.** Si la clave existe y su valor es 0, `if d.get("sal"):` dice que no está. Para saber si existe, pregunta siempre con `in`, que mira las claves, no los valores.

**El diccionario reemplaza una cadena de `elif`.** Si solo traduces un valor a otro, una tabla es más corta y fácil de ampliar.

```python
dias = {1: "lunes", 2: "martes", 3: "miércoles"}
print(dias.get(2, "Otro"))
print(dias.get(9, "Otro"))
```

Salida:

```text
martes
Otro
```

### Hay tres formas de consultar, y solo una puede fallar

- **`precios["pan"]` / `precios["queso"]`:** Si la clave existe: `0.25` · Si no existe: `KeyError`
- **`precios.get("pan")` / `precios.get("queso")`:** Si la clave existe: `0.25` · Si no existe: `None`
- **`precios.get("pan", 0)` / `precios.get("queso", 0)`:** Si la clave existe: `0.25` · Si no existe: `0`
- **`"pan" in precios` / `"queso" in precios`:** Si la clave existe: `True` · Si no existe: `False`
- **`0.25 in precios`:** Si la clave existe: — · Si no existe: `False`

Caso especial: `in` busca entre las claves, no entre los valores. Para buscar un valor: `0.25 in precios.values()`.

**Practica:** Consultar sin error (fácil), en la sección Ejercicios.

### Ejercicio: Productos en bodega

Las claves de un diccionario son códigos y sus valores son listas `[nombre, precio, disponible]`. Escribe `disponibles(productos)`, que devuelve un diccionario de código y precio solo de los disponibles. Prueba con: `print(disponibles({"A1": ["pan", 0.3, True], "B2": ["te", 1.2, False]}))`

**Salida esperada:**

```text
{'A1': 0.3}
```

## 13.3 Modificar y métodos

### Modificar

Asignar es la única operación que necesitas para crear y para actualizar: `d["x"] = 1` crea la clave si no existe, y la reemplaza si existe. `pop` la quita y devuelve su valor, con un segundo valor opcional para que no falle. `update` aplica varias asignaciones.

```python
inventario = {"pan": 5}
inventario["sal"] = 2
inventario["pan"] += 3
print(inventario)
print(inventario.pop("sal"), inventario.pop("cafe", 0))
inventario.update({"pan": 1, "te": 9})
print(inventario)
```

Salida:

```text
{'pan': 8, 'sal': 2}
2 0
{'pan': 1, 'te': 9}
```

**Acumular: el patrón más útil.** `d[k] += 1` falla si `k` no existe todavía, porque antes debe leerlo. `d[k] = d.get(k, 0) + 1` funciona siempre: se lee «lo que había, o cero, más uno».

```python
votos = {}
votos["Ana"] = votos.get("Ana", 0) + 1
votos["Ana"] = votos.get("Ana", 0) + 1
votos["Luis"] = votos.get("Luis", 0) + 1
print(votos)
```

Salida:

```text
{'Ana': 2, 'Luis': 1}
```

### La misma sintaxis agrega o cambia; del y pop eliminan

**Clave nueva: se agrega:** `stock["regla"] = 7`

**Clave existente: se cambia:** `stock["lapiz"] = 8`

**`del` elimina:** `del stock["cuaderno"]`; da `KeyError` si no existe.

**`pop` elimina y devuelve:** `stock.pop("regla")` entrega el valor que quitó.

**`update` agrega varios:** Une otro diccionario y sobrescribe las claves repetidas.

```python
stock = {"lapiz": 10, "cuaderno": 4}
stock["regla"] = 7
stock["lapiz"] = 8
print(stock)
del stock["cuaderno"]
quitado = stock.pop("regla")
print(quitado, stock)
stock.update({"borrador": 3, "lapiz": 12})
print(stock)
```

Salida:

```text
{'lapiz': 8, 'cuaderno': 4, 'regla': 7}
7 {'lapiz': 8}
{'lapiz': 12, 'borrador': 3}
```

### keys, values e items dan las tres vistas de un diccionario

- **`notas.keys()`:** Devuelve: Las claves · Resultado real (como lista): `['ana', 'luis']`
- **`notas.values()`:** Devuelve: Los valores · Resultado real (como lista): `[8, 9]`
- **`notas.items()`:** Devuelve: Los pares como tuplas · Resultado real (como lista): `[('ana', 8), ('luis', 9)]`
- **`len(notas)`:** Devuelve: Cantidad de pares · Resultado real (como lista): `2`
- **`sum(notas.values())`:** Devuelve: Suma de los valores · Resultado real (como lista): `17`
- **`max(notas)`:** Devuelve: ¡La mayor clave, no el mayor valor! · Resultado real (como lista): `'luis'`
- **`sorted(notas)`:** Devuelve: Las claves ordenadas · Resultado real (como lista): `['ana', 'luis']`

**Practica:** Sumar valores (fácil), en la sección Ejercicios.

**Practica también:** Índices: una lista dentro de un diccionario, en la sección Ejercicios.

## 13.4 Crear y copiar

### Crear y copiar

**Con `zip`.** `zip` forma parejas entre dos listas, y `dict` las convierte en un diccionario. Si tienen distinta longitud, las que sobran se ignoran sin avisar.

```python
nombres = ["Ana", "Luis"]
notas = [8, 9]
d = dict(zip(nombres, notas))
print(d)
```

Salida:

```text
{'Ana': 8, 'Luis': 9}
```

**Copiar.** Igual que en las listas, `b = a` no copia. `dict(a)` crea un diccionario nuevo, pero es una **copia superficial**: si un valor es una lista, ambos comparten esa misma lista.

```python
a = {"x": 1, "notas": [7]}
b = dict(a)
b["x"] = 2
b["notas"].append(9)
print(a)
print(b)
```

Salida:

```text
{'x': 1, 'notas': [7, 9]}
{'x': 2, 'notas': [7, 9]}
```

### Un diccionario se puede llenar con datos del usuario

**Comillas:** Dentro de una f-string con comillas dobles, la clave va con comillas simples: `f"{d['nombre']}"`.

```python
estudiante = {}
estudiante["nombre"] = input("Nombre: ").strip().title()
estudiante["nota"] = float(input("Nota: "))
estudiante["aprobado"] = estudiante["nota"] >= 6
print(estudiante)
print(f"{estudiante['nombre']}: {estudiante['nota']}")
```

### Hay varias formas de crear un diccionario sin bucles

- **`dict(zip(["ana", "luis"], [8, 9]))`:** Resultado real: `{'ana': 8, 'luis': 9}`
- **`dict([("ana", 8), ("luis", 9)])`:** Resultado real: `{'ana': 8, 'luis': 9}`
- **`dict.fromkeys(["pan", "leche"], 0)`:** Resultado real: `{'pan': 0, 'leche': 0}`
- **`{"a": 1} | {"b": 2}`:** Resultado real: `{'a': 1, 'b': 2}`
- **`dict(zip(["a", "b", "c"], [1, 2]))`:** Resultado real: `{'a': 1, 'b': 2}`

Caso especial: si las listas tienen distinto tamaño, `zip` se detiene en la más corta y la `c` se pierde sin aviso.

### combinado = notas no crea una copia

Igual que con las listas del tema 8, `=` solo crea otro nombre: `notas` y `combinado` apuntan a un solo diccionario en memoria. Para una copia de verdad, usa `dict(notas)` o `notas.copy()`.

```python
notas = {"ana": 8, "luis": 5}
combinado = notas
combinado.update({"pedro": 9})
print(notas)
```

Salida:

```text
{'ana': 8, 'luis': 5, 'pedro': 9}
```

```python
notas = {"ana": 8, "luis": 5}
copia = dict(notas)
copia.update({"pedro": 9})
print(notas)
```

Salida:

```text
{'ana': 8, 'luis': 5}
```

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo.

```python
d = {"a": 1, "b": 2}
d["c"] = d["a"] + d["b"]
d["a"] = 10
print(d)
print(d.get("z", 0), "b" in d, 2 in d)
x = d.pop("b")
print(x, len(d), list(d.keys()))
```

### Ejercicio: Ficha de producto

Crea un diccionario `producto` con `nombre: "cuaderno"`, `precio: 1.25` y `stock: 40`. Sube el precio en 10 % (redondeado a 2 decimales), resta 5 al stock, agrega la clave `activo` con `True`. Muestra el nuevo precio y stock, y la lista de claves. Después muestra el valor de la clave `color`, o `sin color` si no existe.

**Salida esperada:**

```text
1.38 35
['nombre', 'precio', 'stock', 'activo']
sin color
```

**Practica también:** Agenda desde el teclado, en la sección Ejercicios.

## Resumen del tema

- Lista o diccionario
- keys, values, items
- Claves únicas e inmutables
- Crear desde listas
- Consultar con [], get e in
- Copiar no es asignar
- Agregar, cambiar y eliminar
- Cuándo usar diccionario

**Próximo tema:** Tema 14 · Bucles con diccionarios: recorrer, contar y transformar.
