# Tema 11 · Bucle while

**Objetivo del tema:** repetir hasta que se cumpla una meta.

**Dónde está:** Unidad 2 (Estructuras de Control) · Primer parcial · 2 h de clase.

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

**Practica:** Validar una edad (intermedio) está en la sección Ejercicios como U2-10.

## 11.2 Centinela y menú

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

**Practica:** Sumar hasta terminar (fácil) está en la sección Ejercicios como U2-04.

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

## 11.3 Terminar sin break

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

**Practica:** Adivinanza simulada (avanzado) está en la sección Ejercicios como U2-12.

**Practica también:** Índices: invertir en la misma lista (U2-19), en la sección Ejercicios.

## 11.4 Bucle infinito y repaso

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

**Practica:** ¿Qué imprime? (intermedio) está en la sección Ejercicios como U2-08.

**Practica:** Corregir un programa (avanzado) está en la sección Ejercicios como U2-14.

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
