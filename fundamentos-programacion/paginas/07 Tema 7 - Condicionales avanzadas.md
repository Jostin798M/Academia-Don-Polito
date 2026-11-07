# Tema 7 · Condicionales avanzadas

**Objetivo del tema:** escribir decisiones robustas.

**Dónde está:** Primer parcial · 3 h de clase.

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

### Hacer las condiciones más fáciles de leer

Una condición larga casi siempre se puede escribir como se diría en voz alta.

**Comparaciones encadenadas.** `1 <= mes <= 12` se lee como en matemáticas, y equivale a `1 <= mes and mes <= 12`.

**`in` con textos.** Pregunta si un fragmento está dentro de otro, y puede reemplazar una cadena de `or`.

```python
mes = 7
print(1 <= mes <= 12)
vocal = "e"
print(vocal in "aeiou")
print("ana" in "mariana")
```

Salida:

```text
True
True
True
```

**Dar nombre a una condición.** Si es larga, guárdala con un nombre que explique su sentido. El `if` queda casi como una frase.

```python
promedio = 8
asistencia = 80
aprueba_nota = promedio >= 7
aprueba_asistencia = asistencia >= 70
if aprueba_nota and aprueba_asistencia:
    print("Aprobado")
```

Salida:

```text
Aprobado
```

**No compares con `True`.** `if es_valido == True:` funciona, pero `if es_valido:` dice lo mismo con menos. Y `not` a veces se puede evitar: `not edad < 18` es simplemente `edad >= 18`.

**Casos especiales.** Piensa siempre: ¿qué pasa con cero?, ¿con texto vacío?, ¿con un valor negativo? Un programa bien hecho responde bien también en esos casos; por eso aparecen tanto en los exámenes.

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

### Validar: primero comprobar, luego usar

Es la práctica que distingue a un programa robusto. Antes de hacer algo que puede fallar, comprueba que sea posible. El orden es fundamental: cada validación protege a la siguiente.

```python
texto = input("Edad: ").strip()
if not texto.isdigit():
    print("Debe ser un número")
elif int(texto) > 120:
    print("Fuera de rango")
else:
    print("Edad válida:", int(texto))
```

`int(texto)` nunca recibe algo inválido, porque `elif` solo se evalúa si `isdigit` fue verdadero. Es el mismo principio del `and`, que se detiene en el primer falso: `len(s) == 8 and s[3] == "-"` no llega a mirar la posición 3 de un texto corto.

**Dos estilos.** Puedes validar todo junto, si solo te interesa si es correcto, o una cosa por vez, si quieres decir qué falló. El segundo requiere más líneas, pero da mensajes más útiles.

**Cuidado con `isdigit`.** Solo es verdadero si todos los caracteres son dígitos. `"-5"` y `"3.5"` devuelven `False`, y `""` también. Es perfecto para edades o cantidades, pero no para decimales ni negativos.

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

### Ejercicio: Boleto válido

Un boleto tiene 5 dígitos. Es válido si los dos últimos forman un número divisible para el primer dígito (que no puede ser 0), y si el doble de los dos primeros es menor que el cuadrado de los dos últimos. Pide un boleto y responde `Válido` o `No válido`.

**Salida esperada:**

```text
Boleto: 24612
Válido
```

**Practica también:** Dividir con cuidado, en la sección Ejercicios.

## 7.3 if anidados

### Cuándo anidar y cuándo no

Un `if` dentro de otro expresa que una decisión **solo tiene sentido si otra ya se tomó**. Si la pregunta interna tiene sentido por sí sola, seguramente no hace falta anidar.

```python
tiene_cuenta = True
clave_ok = False
if tiene_cuenta:
    if clave_ok:
        print("Bienvenido")
    else:
        print("Clave incorrecta")
else:
    print("Regístrate")
```

Salida:

```text
Clave incorrecta
```

**Señales de que sobra anidación.** Si el `if` interno no tiene `else`, normalmente se puede unir con `and`. Si llegas a tres niveles, conviene replantear el orden o, más adelante, dividirlo en funciones.

**Cómo leerlo.** Cada `else` pertenece al `if` con su misma indentación. Si tienes dudas de qué bloque se ejecuta, sigue los caminos con un valor concreto, marcando las líneas que se ejecutan.

**Parte común fuera.** Si escribes la misma línea en todas las ramas, sácala del `if`. Repetirla significa corregirla varias veces cuando cambie.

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

### Ternario y match: dos formas compactas

**El ternario elige un valor.** Se lee como una frase: «A si se cumple la condición; si no, B». Es útil al guardar o mostrar uno entre dos valores. No lo uses para ejecutar acciones, y evita encadenarlo: pierde su ventaja al dejar de leerse de corrido.

```python
nota = 8
estado = "Aprobado" if nota >= 7 else "Reprobado"
print(estado)
print(f"Tienes {nota} punto{'s' if nota != 1 else ''}")
```

Salida:

```text
Aprobado
Tienes 8 puntos
```

**`match` compara un valor con varios casos.** Conviene cuando una variable puede tomar valores concretos, como las opciones de un menú. `case _` atrapa todo lo demás, y `|` agrupa opciones. A diferencia de `if`, no sirve de forma directa para rangos como «mayor que 7»: para eso sigue siendo mejor `if`.

```python
opcion = "b"
match opcion:
    case "a" | "b":
        print("Primer grupo")
    case "c":
        print("Segundo grupo")
    case _:
        print("No existe")
```

Salida:

```text
Primer grupo
```

**Cómo elegir.** Rangos o condiciones combinadas: `if`. Un valor exacto entre varias opciones: `match`. Elegir entre dos valores en una línea: ternario.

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

**Practica:** Validar un código (avanzado), en la sección Ejercicios.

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

**Practica también:** Nombre del día con match, en la sección Ejercicios.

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
