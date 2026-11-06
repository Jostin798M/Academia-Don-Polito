# Tema 5 · Entradas con input

**Objetivo del tema:** pedir datos y trabajar con ellos.

**Dónde está:** Unidad 1 (Variables y Tipos de Datos) · Primer parcial · 2 h de clase.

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

### input() muestra un mensaje y espera la respuesta

**Cómo leer la salida:** En las salidas de este tema, lo que escribió el usuario aparece en la misma línea del mensaje, como en la consola. Aquí el usuario escribió `Ana`.

```python norun
nombre = input("¿Cómo te llamas? ")
print(f"Hola, {nombre}")
print(type(nombre))
```

### Aunque escribas un número, input() devuelve texto

`int(input(...))` se lee de adentro hacia afuera: primero pide el texto y después lo convierte.

**Sin convertir**

```python norun
edad = input("Edad: ")
print(edad + 1)
```

**Convirtiendo con int()**

```python norun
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

```python norun
ciudad = input("Ciudad: ").strip().title()
correo = input("Correo: ").strip().lower()
print(f"{ciudad} | {correo}")
print(len(ciudad), correo.endswith("espol.edu.ec"))
```

### Una línea puede pedir, convertir y calcular

**Paréntesis:** Cada función abre y cierra sus propios paréntesis: `float(input("Precio: "))` termina con dos `)`.

```python norun
precio = float(input("Precio: "))
cantidad = int(input("Cantidad: "))
total = precio * cantidad
print(f"Total: {total:.2f}")
print(f"Con IVA: {round(total * 1.15, 2)}")
```

**Practica:** Total de una compra (fácil) está en la sección Ejercicios como U1-02.

**Practica también:** Índices: posiciones de una palabra (U1-14), Índices: partes de una cédula (U1-17), en la sección Ejercicios.

## 5.2 Separar con split

### split() corta un texto en partes usando un separador

**Qué devuelve:** `split` devuelve una lista: varias partes en orden. Cada parte se toma por posición, como los caracteres de un texto. Las listas se ven a fondo en el tema 8.

```python norun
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

**Practica:** Cambiar el formato de una fecha (intermedio) está en la sección Ejercicios como U1-05.

**Practica también:** Procesar un registro (U1-06), en la sección Ejercicios.

## 5.3 Errores típicos y práctica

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

**Practica:** Generar un usuario (avanzado) está en la sección Ejercicios como U1-10.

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
