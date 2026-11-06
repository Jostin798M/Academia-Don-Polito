# Tema 13 · Diccionarios

**Objetivo del tema:** guardar datos con nombre.

**Dónde está:** Unidad 4 (Diccionarios) · Segundo parcial · 2 h de clase.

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

### Hay tres formas de consultar, y solo una puede fallar

- **`precios["pan"]` / `precios["queso"]`:** Si la clave existe: `0.25` · Si no existe: `KeyError`
- **`precios.get("pan")` / `precios.get("queso")`:** Si la clave existe: `0.25` · Si no existe: `None`
- **`precios.get("pan", 0)` / `precios.get("queso", 0)`:** Si la clave existe: `0.25` · Si no existe: `0`
- **`"pan" in precios` / `"queso" in precios`:** Si la clave existe: `True` · Si no existe: `False`
- **`0.25 in precios`:** Si la clave existe: — · Si no existe: `False`

Caso especial: `in` busca entre las claves, no entre los valores. Para buscar un valor: `0.25 in precios.values()`.

**Practica:** Consultar sin error (fácil) está en la sección Ejercicios como U4-03.

## 13.3 Modificar y métodos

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

**Practica:** Sumar valores (fácil) está en la sección Ejercicios como U4-04.

**Practica también:** Índices: una lista dentro de un diccionario (U4-14), en la sección Ejercicios.

## 13.4 Crear y copiar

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

**Practica también:** Agenda desde el teclado (U4-17), en la sección Ejercicios.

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
