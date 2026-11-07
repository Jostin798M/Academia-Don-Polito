# Tema 5 · Entradas con input

**Objetivo del tema:** pedir datos y trabajar con ellos.

**Dónde está:** Primer parcial · 2 h de clase.

**Al terminar, puedes:**

- Pedir datos al usuario con input()
- Convertir la entrada al tipo que necesitas
- Limpiar y transformar la entrada con métodos
- Separar un texto con formato en sus partes

**Regla de este tema:** input() siempre devuelve texto. Conviértelo antes de calcular y límpialo antes de comparar.

**Apartados:**

- 5.1 Pedir, convertir y limpiar
- 5.2 Separar con split
- 5.3 Errores típicos y práctica

## 5.1 Pedir, convertir y limpiar

### input siempre entrega texto

`input` detiene el programa, espera a que escriban y devuelve **siempre** una cadena. Aunque escriban `25`, recibes los caracteres `2` y `5`. Si olvidas convertir, el programa no siempre falla: `edad * 2` con `"25"` da `"2525"` sin ningún aviso. Por eso conviene convertir en la misma línea en que se recibe.

```python
edad = int(input("Edad: "))
nombre = input("Nombre: ").strip().capitalize()
nota = float(input("Nota: ").replace(",", "."))
```

**Qué ocurre en la línea.** Python resuelve desde adentro hacia afuera: primero se muestra el mensaje y se espera; el texto recibido pasa a `int`; el número resultante se guarda en `edad`.

**Limpia lo que entra.** Nunca confíes en lo escrito: pueden sobrar espacios, usar mayúsculas o coma decimal. Limpiar al recibir evita repetir esas correcciones en todo el programa. Es una de las diferencias entre un programa de ejemplo y uno que usa gente real.

**Para probar sin escribir cada vez.** Prepara los casos antes: uno normal, uno con espacios, uno con el valor más pequeño y otro con el más grande. Si funciona con todos, tienes bastante más seguridad que con una sola prueba.

### input() muestra un mensaje y espera la respuesta

**Cómo leer la salida:** En las salidas de este tema, lo que escribió el usuario aparece en la misma línea del mensaje, como en la consola. Aquí el usuario escribió `Ana`.

```python
nombre = input("¿Cómo te llamas? ")
print(f"Hola, {nombre}")
print(type(nombre))
```

### Aunque escribas un número, input() devuelve texto

`int(input(...))` se lee de adentro hacia afuera: primero pide el texto y después lo convierte.

**Sin convertir**

```python
edad = input("Edad: ")
print(edad + 1)
```

**Convirtiendo con int()**

```python
edad = int(input("Edad: "))
print(edad + 1)
```

### La conversión depende del dato que esperas

- **Un entero (edad, cantidad):** Código: `int(input("Cantidad: "))` · Si el usuario escribe…: `3.5` → `ValueError`
- **Un decimal (precio, nota):** Código: `float(input("Precio: "))` · Si el usuario escribe…: `3` → `3.0`, funciona
- **Texto (nombre, ciudad):** Código: `input("Nombre: ").strip()` · Si el usuario escribe…: `Ana`  → `Ana`
- **Una respuesta sí o no:** Código: `input("¿Seguir? ").strip().lower()` · Si el usuario escribe…: `SI` → `si`
- **Un número con coma:** Código: `float(input(...).replace(",", "."))` · Si el usuario escribe…: `3,5` → `3.5`

Si no estás seguro de que el usuario escriba un entero, `float()` es más tolerante. Validar la entrada con `if` lo veremos en el tema 7.

### Los métodos de texto se aplican directo sobre lo que llega

**Por qué limpiar:** El usuario puede escribir espacios de más o mayúsculas al azar. Limpiar apenas se recibe el dato evita errores después.

```python
ciudad = input("Ciudad: ").strip().title()
correo = input("Correo: ").strip().lower()
print(f"{ciudad} | {correo}")
print(len(ciudad), correo.endswith("espol.edu.ec"))
```

### Una línea puede pedir, convertir y calcular

**Paréntesis:** Cada función abre y cierra sus propios paréntesis: `float(input("Precio: "))` termina con dos `)`.

```python
precio = float(input("Precio: "))
cantidad = int(input("Cantidad: "))
total = precio * cantidad
print(f"Total: {total:.2f}")
print(f"Con IVA: {round(total * 1.15, 2)}")
```

**Practica:** Total de una compra (fácil), en la sección Ejercicios.

**Practica también:** Índices: posiciones de una palabra, Índices: partes de una cédula, en la sección Ejercicios.

## 5.2 Separar con split

### split: de una línea a sus partes

`split` corta un texto y devuelve una **lista de textos**. Es la puerta de entrada al trabajo con datos reales, porque casi toda la información llega como líneas con separadores.

```python
print("Ana,8.5,9".split(","))
print("  uno   dos  ".split())
print("  uno   dos  ".split(" "))
```

Salida:

```text
['Ana', '8.5', '9']
['uno', 'dos']
['', '', 'uno', '', '', 'dos', '', '']
```

**Sin argumento o con espacio no es lo mismo.** `split()` corta por cualquier cantidad de espacios y descarta los extremos. `split(" ")` corta en cada espacio exacto y deja textos vacíos. Si el dato lo escribe una persona, usa `split()`.

**Los elementos siguen siendo texto.** Separar no convierte. Cada dato que quieras usar como número hay que convertirlo.

```python
fila = "Ana,8.5,9,7".split(",")
nombre = fila[0]
promedio = (float(fila[1]) + float(fila[2]) + float(fila[3])) / 3
print(f"{nombre}: {promedio:.2f}")
```

Salida:

```text
Ana: 8.17
```

**Desempaquetar.** Si conoces cuántas partes llegan, puedes nombrarlas de una vez. Un código con nombres se lee mejor que `partes[2]`, aunque falla si llegan más o menos partes que nombres.

```python
hora, minutos = "7:45".split(":")
print(int(hora) * 60 + int(minutos))
```

Salida:

```text
465
```

### split() corta un texto en partes usando un separador

**Qué devuelve:** `split` devuelve una lista: varias partes en orden. Cada parte se toma por posición, como los caracteres de un texto. Las listas se ven a fondo en el tema 8.

```python
fecha = input("Fecha (año-mes-día): ")
partes = fecha.split("-")
print(partes)
print(partes[0], partes[2])
anio = int(partes[0])
print(anio + 1)
```

### El separador decide dónde se corta

- **`"Ana;8.5;Quito".split(";")`:** Resultado real: `['Ana', '8.5', 'Quito']`
- **`"uno dos  tres".split()`:** Resultado real: `['uno', 'dos', 'tres']`
- **`"uno dos  tres".split(" ")`:** Resultado real: `['uno', 'dos', '', 'tres']`
- **`"LAP-42-2026".split("-")[1]`:** Resultado real: `'42'`
- **`int("LAP-42-2026".split("-")[1]) + 1`:** Resultado real: `43`
- **`"a,b".split(";")`:** Resultado real: `['a,b']`

Caso especial: `split()` sin argumento corta por cualquier cantidad de espacios; `split(" ")` deja partes vacías si hay espacios dobles.

**Practica:** Cambiar el formato de una fecha (intermedio), en la sección Ejercicios.

### Ejercicio: Datos de un viaje

Pide una línea con este formato: `BUS-204, Quito - Cuenca, 08:30 - 15:45`. Muestra por líneas el código, el origen, el destino y la duración en minutos.

**Salida esperada:**

```text
Viaje: BUS-204, Quito - Cuenca, 08:30 - 15:45
BUS-204
Quito
Cuenca
435
```

**Practica también:** Procesar un registro, en la sección Ejercicios.

## 5.3 Errores típicos y práctica

### Los errores de entrada

Casi todos los errores de este tema responden a la misma confusión: olvidar que el dato es texto. Antes de buscar el error, pregúntate qué tipo tiene la variable en esa línea.

- **`TypeError` al sumar:** `input("Edad: ") + 1` intenta sumar texto y número.
- **`ValueError` al convertir:** el texto no representa un número: `int("3.5")`, `float("3,5")` o `int("")` si solo presionaron Enter.
- **`IndexError` al usar `split`:** esperabas tres partes y llegaron dos. Revisa con qué separador cortaste.
- **Sin error, pero con un resultado raro:** `input("n: ") * 2` repite el texto.

**Un método para corregir.** Lee la última línea del error, ubica la línea del programa y escribe `print(type(x), repr(x))` justo antes. `repr` muestra el dato exactamente como es, con comillas y espacios a la vista, y hace visible lo que antes no veías.

```python
dato = " 12\n"
print(dato)
print(repr(dato))
print(type(dato))
```

Salida:

```text
 12

' 12\n'
<class 'str'>
```

### Cinco errores típicos al trabajar con la entrada

- **`input("Edad: ") + 1`:** Qué pasa: `TypeError`: texto más número · Arreglo: `int(input("Edad: ")) + 1`
- **`int(input())` con `3.5`:** Qué pasa: `ValueError` · Arreglo: Usar `float()`
- **`float(input())` con `3,5`:** Qué pasa: `ValueError`: coma decimal · Arreglo: `.replace(",", ".")` antes
- **`input().lower` sin `()`:** Qué pasa: No se ejecuta el método · Arreglo: `input().lower()`
- **Comparar `"Si"` con `"si"`:** Qué pasa: No son iguales · Arreglo: Normalizar con `.lower()`

### Ejercicio: Registro de estudiante

Pide un registro con el formato `nombre;nota1;nota2`. Muestra el nombre con mayúscula inicial y el promedio de las dos notas con un decimal, en una frase como `Ana: promedio 8.8`.

**Entradas de ejemplo:**

```text
ana;8.5;9
```

**Salida esperada:**

```text
Registro: ana;8.5;9
Ana: promedio 8.8
```

**Practica:** Generar un usuario (avanzado), en la sección Ejercicios.

## Resumen del tema

- input() devuelve str
- Separar con split()
- int(input()) y float(input())
- Tomar partes por posición
- Limpiar con strip() y lower()
- Errores con la entrada
- Funciones y métodos sobre la entrada
- Mostrar con f-strings

**Próximo tema:** Tema 6 · Estructuras condicionales: decidir con if, elif y else.
