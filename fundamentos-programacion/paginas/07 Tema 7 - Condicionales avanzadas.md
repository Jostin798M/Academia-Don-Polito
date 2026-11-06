# Tema 7 · Condicionales avanzadas

**Objetivo del tema:** escribir decisiones robustas.

**Dónde está:** Unidad 2 (Estructuras de Control) · Primer parcial · 3 h de clase.

**Al terminar, puedes:**

- Usar métodos y funciones dentro de las condiciones
- Evitar los casos especiales que hacen fallar una comparación
- Validar la entrada antes de usarla
- Anidar decisiones y reconocer match

**Regla de este tema:** Pregunta antes de actuar: comprueba que un dato sea válido antes de convertirlo, dividirlo o buscarlo.

**Apartados:**

- 7.1 Condiciones útiles y casos especiales
- 7.2 Validar antes de actuar
- 7.3 if anidados
- 7.4 Ternario y match

## 7.1 Condiciones útiles y casos especiales

### Muchas condiciones usan métodos que ya conoces

- **¿Es un número entero? (`texto = "2026"`):** Condición: `texto.isdigit()` · Resultado real: `True`
- **¿Son solo letras? (`nombre = "Ana"`):** Condición: `nombre.isalpha()` · Resultado real: `True`
- **¿Es par? (`n = 14`):** Condición: `n % 2 == 0` · Resultado real: `True`
- **¿Está vacía la lista? (`lista = []`):** Condición: `len(lista) == 0` · Resultado real: `True`
- **¿Termina en cierto texto?:** Condición: `correo.endswith("espol.edu.ec")` · Resultado real: `True`
- **¿Contiene una letra, sin importar mayúsculas?:** Condición: `"a" in nombre.lower()` · Resultado real: `True`
- **¿Está en un rango?:** Condición: `1 <= n <= 119` · Resultado real: `True`

### Decimales y mayúsculas engañan a una comparación

**Comparar decimales:** Los `float` no son exactos: redondea antes de comparar.

**Mayúsculas y minúsculas:** Para Python, `"SI"` y `"si"` son distintos. Normaliza con `.lower()` antes de comparar.

```python
total = 0.1 + 0.2
print(total == 0.3)
print(round(total, 2) == 0.3)
```

Salida:

```text
False
True
```

```python
respuesta = "SI"
print(respuesta == "si")
print(respuesta.lower() == "si")
```

Salida:

```text
False
True
```

### La entrada del usuario puede traer espacios o venir vacía

**Texto con espacios:** Limpia la entrada con `.strip()` antes de comparar.

**Texto vacío:** `int("")` da `ValueError`. Pregunta antes con `isdigit()`, que con un texto vacío da `False`.

```python
nombre = "  Ana "
print(nombre == "Ana")
print(nombre.strip() == "Ana")
```

Salida:

```text
False
True
```

```python
entrada = ""
print(entrada == "")
print(len(entrada) == 0)
print(entrada.isdigit())
```

Salida:

```text
True
True
False
```

## 7.2 Validar antes de actuar

### Preguntar antes de actuar evita que el programa falle

Mismo patrón para convertir: `if texto.isdigit():` antes de `int(texto)`, y para dividir: `if divisor != 0:`.

**Buscar sin preguntar**

```python
colores = ["rojo", "azul"]
buscado = "negro"
print(colores.index(buscado))
```

Error que muestra Python:

```text
ValueError: list.index(x): x not in list
```

**Preguntar primero con in**

```python
colores = ["rojo", "azul"]
buscado = "negro"
if buscado in colores:
    print(colores.index(buscado))
else:
    print("No está en la lista")
```

Salida:

```text
No está en la lista
```

### Comprueba que el texto sea un número antes de convertirlo

El orden del `and` importa: primero `isdigit()`, después `int()`. Si el texto no es un número, el cortocircuito evita la conversión.

**Sin validar**

```python
edad = int(input("Edad: "))
print(edad + 1)
```

**Validando con isdigit**

```python
texto = input("Edad: ").strip()
if texto.isdigit() and 0 < int(texto) < 120:
    print(int(texto) + 1)
else:
    print("Edad no válida")
```

### El cortocircuito evita errores en la segunda condición

- **`texto.isdigit() and int(texto) > 0`:** Resultado real: `False` · Por qué no falla (o sí): La primera es `False`: no evalúa `int`
- **`int(texto) > 0 and texto.isdigit()`:** Resultado real: `ValueError` · Por qué no falla (o sí): Evalúa `int("abc")` primero
- **`len(lista) > 0 and lista[0] == 5`:** Resultado real: `False` · Por qué no falla (o sí): Lista vacía: no accede a `[0]`
- **`divisor != 0 and 10 / divisor > 2`:** Resultado real: `False` · Por qué no falla (o sí): No llega a dividir entre cero
- **`divisor == 0 or 10 / divisor > 2`:** Resultado real: `True` · Por qué no falla (o sí): Con `or`: la primera ya es `True`

Con `texto = "abc"`, `lista = []` y `divisor = 0`. Pon primero la condición que protege a la segunda.

**Practica también:** Dividir con cuidado (U2-24), en la sección Ejercicios.

## 7.3 if anidados

### Un if dentro de otro a veces se puede aplanar con and

Anidar es necesario cuando cada nivel tiene su propio `else`. Si no, `and` suele leerse mejor.

**Anidado**

```python
edad = 20
matricula = True
if edad >= 18:
    if matricula:
        print("Puede votar")
```

Salida:

```text
Puede votar
```

**Aplanado con and**

```python
edad = 20
matricula = True
if edad >= 18 and matricula:
    print("Puede votar")
```

Salida:

```text
Puede votar
```

### Anida cuando cada nivel tiene su propia respuesta

**Por qué anidar aquí:** Hay tres respuestas distintas. Con un solo `and` no podrías decir si falló el usuario o la clave.

```python
usuario = "ana"
clave = "1234"
if usuario == "ana":
    if clave == "abcd":
        print("Bienvenida")
    else:
        print("Clave incorrecta")
else:
    print("Usuario no existe")
```

Salida:

```text
Clave incorrecta
```

## 7.4 Ternario y match

### Un if/else simple se puede escribir en una línea

Se lee: «Aprobado si nota >= 6, si no Reprobado». Úsala solo para elegir entre dos valores; con más casos, usa `elif`.

**If/else normal**

```python
nota = 7
if nota >= 6:
    estado = "Aprobado"
else:
    estado = "Reprobado"
print(estado)
```

Salida:

```text
Aprobado
```

**Expresión condicional**

```python
nota = 7
estado = "Aprobado" if nota >= 6 else "Reprobado"
print(estado)
```

Salida:

```text
Aprobado
```

### match elige un caso según un valor exacto

En otros lenguajes se llama `switch`. `case _` funciona como `else`. Sirve para valores exactos, como un menú; para rangos (`nota >= 9`), usa `if`.

**Con if y elif**

```python
opcion = "2"
if opcion == "1":
    print("Ver notas")
elif opcion == "2":
    print("Agregar nota")
else:
    print("Opción no válida")
```

Salida:

```text
Agregar nota
```

**Con match (python 3.10 o superior)**

```python
opcion = "2"
match opcion:
    case "1":
        print("Ver notas")
    case "2":
        print("Agregar nota")
    case _:
        print("Opción no válida")
```

Salida:

```text
Agregar nota
```

### Reto: ¿qué imprime este programa?

Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo.

```python
texto = " 42 "
limpio = texto.strip()
if limpio.isdigit() and int(limpio) % 2 == 0:
    print("par")
else:
    print("otro")
respuesta = "No"
if respuesta.lower() == "si":
    print("acepta")
elif respuesta == "":
    print("vacío")
else:
    print("rechaza")
print("A" if 0.1 + 0.2 == 0.3 else "B")
```

**Practica:** Validar un código (avanzado) está en la sección Ejercicios como U2-13.

### Ejercicio: Calculadora segura

Pide dos números y una operación (`+`, `-`, `*` o `/`). Muestra el resultado con dos decimales. Si la operación no existe, muestra `Operación no válida`; si se divide entre cero, `No se puede dividir entre cero`.

**Entradas de ejemplo:**

```text
9
0
/
```

**Salida esperada:**

```text
Primer número: 9
Segundo número: 0
Operación: /
No se puede dividir entre cero
```

**Practica también:** Nombre del día con match (U2-25), en la sección Ejercicios.

## Resumen del tema

- Condiciones con métodos
- Validar la entrada
- Decimales y mayúsculas
- if anidados
- Espacios y texto vacío
- Operador ternario
- Preguntar antes de actuar
- match

**Próximo tema:** Tema 8 · Listas y tuplas: varios datos bajo un solo nombre.
