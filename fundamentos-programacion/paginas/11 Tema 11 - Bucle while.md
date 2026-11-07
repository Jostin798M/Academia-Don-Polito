# Tema 11 · Bucle while

**Objetivo del tema:** repetir hasta que se cumpla una meta.

**Dónde está:** Primer parcial · 2 h de clase.

**Al terminar, puedes:**

- Escribir un while con sus tres partes: inicializar, comparar y actualizar
- Validar la entrada del usuario hasta que sea correcta
- Usar un valor centinela para terminar
- Detenerte sin break, con una condición clara

**Regla de este tema:** La condición del while debe decir cuándo termina: sin break ni banderas. Algo dentro del bucle tiene que acercarlo al final.

**Apartados:**

- 11.1 Tres partes y validar
- 11.2 Centinela y menú
- 11.3 Terminar sin break
- 11.4 Bucle infinito y repaso

## 11.1 Tres partes y validar

### Las tres partes de todo while

Todo `while` necesita tres cosas, y olvidar una es el origen de casi todos sus errores:

- **Inicio:** las variables de la condición deben tener valor antes de empezar.
- **Condición:** se revisa al comenzar cada vuelta, no en medio.
- **Avance:** algo dentro del bloque debe acercar el bucle a su final.

```python
n = 13
binario = ""
while n > 0:
    binario = str(n % 2) + binario
    n = n // 2
print(binario)
```

Salida:

```text
1101
```

**Validar una entrada.** Es el uso típico. La lectura aparece dos veces: una antes para tener un dato que revisar, y otra al final del cuerpo para que pueda cambiar.

```python
nota = int(input("Nota: "))
while nota < 0 or nota > 10:
    print("Debe estar entre 0 y 10")
    nota = int(input("Nota: "))
print("Nota aceptada:", nota)
```

Fíjate en la condición: describe cuándo **seguir**, no cuándo parar. Si tu mente piensa «termina si es válida», esa condición se invierte: «válida» es `0 <= nota <= 10`, y seguir es `not (0 <= nota <= 10)`.

### Todo while necesita inicializar, comparar y actualizar

**1 · Inicializar:** La variable de la condición existe antes del bucle: `i = 1`.

**2 · Comparar:** Antes de cada vuelta se revisa la condición: `i <= 3`.

**3 · Actualizar:** Dentro del bucle algo cambia: `i += 1`. Sin esto, nunca termina.

**La condición se revisa antes de entrar:** Si es falsa desde el inicio, el bloque no se ejecuta ni una vez.

```python
i = 1
while i <= 3:
    print("Vuelta", i)
    i += 1
print("Terminó con i =", i)
j = 10
while j < 5:
    print("Nunca se ve")
print("Cero vueltas")
```

Salida:

```text
Vuelta 1
Vuelta 2
Vuelta 3
Terminó con i = 4
Cero vueltas
```

### while repite mientras su condición sea verdadera

**Error frecuente:** Olvidar actualizar la variable de la condición (`i = i + 1`) produce un bucle infinito. Se detiene con Ctrl+C.

```python
intentos = ["abc", "-3", "25"]
i = 0
while not (intentos[i].isdigit() and 0 < int(intentos[i]) < 120):
    print(f"Dato inválido: {intentos[i]}")
    i = i + 1
print(f"Edad aceptada: {intentos[i]}")
```

Salida:

```text
Dato inválido: abc
Dato inválido: -3
Edad aceptada: 25
```

**Practica:** Validar una edad (intermedio), en la sección Ejercicios.

## 11.2 Centinela y menú

### Centinela y menú

**Centinela.** Es un valor especial que significa «ya no hay más datos», como `fin` o `-1`. Lo clave es que el centinela **no se procese**: por eso se lee al final del cuerpo, justo antes de que se vuelva a revisar la condición.

```python
suma = 0
cantidad = 0
texto = input("Número o fin: ")
while texto != "fin":
    suma += float(texto)
    cantidad += 1
    texto = input("Número o fin: ")
if cantidad > 0:
    print(suma / cantidad)
```

El `if` del final evita dividir para cero cuando no se escribió ningún número. Pregúntate siempre qué pasa si el bucle da cero vueltas.

**Menú.** Es la misma estructura, y el centinela es la opción de salir. Un menú mantiene el **estado** en variables, como un saldo, que sobreviven de una vuelta a otra.

### Un valor especial, como FIN, indica que se terminó

**El patrón:** Un `input` antes del bucle para el primer dato y otro al final de cada vuelta para el siguiente. Así la condición siempre revisa el dato más reciente.

```python
total = 0
cantidad = 0
dato = input("Número: ")
while dato != "FIN":
    total += float(dato)
    cantidad += 1
    dato = input("Número: ")
print(f"{cantidad} números, suma {total}")
```

**Practica:** Sumar hasta terminar (fácil), en la sección Ejercicios.

### Un menú se repite hasta que el usuario elige salir

**Combina:** Un `while` con centinela («3») y un `if/elif/else` dentro para cada opción.

```python
saldo = 0
opcion = input("1 depositar, 2 ver, 3 salir: ")
while opcion != "3":
    if opcion == "1":
        saldo += float(input("Monto: "))
    elif opcion == "2":
        print("Saldo:", saldo)
    else:
        print("Opción no válida")
    opcion = input("1 depositar, 2 ver, 3 salir: ")
print("Adiós")
```

### Ejercicio: Menú de dos programas

Menú: `1` pide una cantidad y luego esa cantidad de números, y muestra su suma; `2` pide una palabra y muestra si se lee igual al revés; `3` sale. Otra opción muestra `No existe`.

**Salida esperada:**

```text
Opción: 1
Cantidad: 2
Número: 4
Número: 6
10.0
Opción: 2
Palabra: Oso
True
Opción: 9
No existe
Opción: 3
```

## 11.3 Terminar sin break

### Terminar sin break

Cuando hay dos razones para terminar, ambas van en la condición, unidas con `and`. Al salir, una pregunta aparte indica cuál de las dos terminó el bucle.

```python
numeros = [3, 8, 12, 5]
i = 0
while i < len(numeros) and numeros[i] % 4 != 0:
    i += 1
if i < len(numeros):
    print("Encontrado en", i)
else:
    print("No está")
```

Salida:

```text
Encontrado en 1
```

**El orden es importante.** `i < len(numeros)` va primero, porque `and` se detiene en el primer falso y evita acceder a una posición que no existe. Si se invierten, el programa falla justo cuando el dato no está.

**Por qué `not (A and B)` es `not A or not B`.** Es la ley de De Morgan, que te servirá para invertir condiciones: el bucle sigue si ambas se cumplen y termina cuando al menos una deja de cumplirse.

### La condición del bucle debe decir cuándo termina

Piensa: ¿por qué `i < len(numeros)` va antes del `and`?

**No recomendado · con break**

```python
numeros = [4, 7, -2, 9]
posicion = -1
for i in range(len(numeros)):
    if numeros[i] < 0:
        posicion = i
        break
print(posicion)
```

Salida:

```text
2
```

**Versión del curso**

```python
numeros = [4, 7, -2, 9]
i = 0
while i < len(numeros) and numeros[i] >= 0:
    i = i + 1
print(i)
```

Salida:

```text
2
```

**Practica:** Adivinanza simulada (avanzado), en la sección Ejercicios.

**Practica también:** Índices: invertir en la misma lista, en la sección Ejercicios.

## 11.4 Bucle infinito y repaso

### Cuando el bucle no termina

Un bucle infinito es un `while` cuya condición nunca llega a ser falsa. En la consola se detiene con `Ctrl + C`. Para encontrar la causa, pregúntate:

- ¿Olvidé actualizar la variable?
- ¿La actualizo en la dirección correcta? Si la condición es `i > 0`, `i` debe bajar.
- ¿La actualización está dentro del `if`? Si la condición interna no se cumple, no avanza.
- ¿Uso `!=` con un paso que puede saltarse el valor?

```python
i = 1
while i != 10:
    print(i)
    i += 2
```

Con esos valores, `i` pasa de 9 a 11 y nunca vale 10. Usar `<` o `<=` en lugar de `!=` hace que el bucle termine igual aunque se pase.

**Comparar decimales.** Nunca uses `==` con `float` para terminar: por la imprecisión, puede no llegar a ser exacto. Compara la diferencia con un margen: `abs(x - y) < 0.0001`.

### Si nada cambia la condición, el bucle no termina

Si tu programa no termina, presiona Ctrl+C y revisa qué variable debía cambiar dentro del bucle.

**Infinito · no ejecutar**

```python
i = 0
while i < 3:
    print(i)
# falta i += 1
```

**Corregido**

```python
i = 0
while i < 3:
    print(i)
    i += 1
```

Salida:

```text
0
1
2
```

**Practica:** ¿Qué imprime? (intermedio), en la sección Ejercicios.

**Practica:** Corregir un programa (avanzado), en la sección Ejercicios.

### Ejercicio: Ahorro hasta la meta

Pide una meta de ahorro. Cada mes se ahorran `$40` y, además, el saldo gana `1 %`. Muestra cuántos meses hacen falta para alcanzar o superar la meta y el saldo final con dos decimales.

**Entradas de ejemplo:**

```text
500
```

**Salida esperada:**

```text
Meta: 500
12 meses, saldo $507.30
```

## Resumen del tema

- Cómo funciona while
- Menús
- Inicializar, comparar, actualizar
- Buscar y parar
- Validar la entrada
- Bucle infinito
- Valor centinela (FIN)
- Sin break

**Próximo tema:** Tema 12 · Funciones: def, parámetros y return.
