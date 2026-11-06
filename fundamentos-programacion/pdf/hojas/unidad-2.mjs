import { PRACTICA } from "../nuevos/practica.mjs";
// Hoja de ejercicios de la Unidad 2. Sin funciones propias: llegan en la Unidad 3. Sin break, continue, pass ni banderas.
export const HOJA = {
  unidad: 2,
  titulo: "Estructuras de Control",
  colores: ["#92400e", "#b91c1c"],
  prohibir: ["comprehension", "break", "continue", "pass", "dict"],
  indicacion: "Escribe programas directos, sin funciones propias: se ven en la Unidad 3. No uses `break`, `continue` ni `pass`, ni banderas en un `while`: la condición del bucle debe decir cuándo termina. Usa solo listas de un nivel.",
  referencia: [
    ["Control", ["if / elif / else", "for x in lista:", "for i in range(n):", "for i, x in enumerate(l):", "while condicion:"]],
    ["Condiciones", ["==", "!=", ">=", "<=", "and", "or", "not", "x in l"]],
    ["Cadenas", ["c.isdigit()", "c.isalpha()", "c.isupper()", "c.lower()", "c.upper()", "c.split(sep)", "c.replace(a, b)", "c[i]", "len(c)"]],
    ["Listas", ["l.append(x)", "x in l", "l.index(x)", "l.count(x)", "len(l)", "sum(l)", "range(ini, fin, paso)"]],
  ],
  ejercicios: [
    {
      nivel: "Fácil", tema: "6.3", titulo: "Clasificar una nota",
      enunciado: "Escribe un programa que pida una nota y muestre `Excelente` desde 9, `Bueno` desde 7, `Aprobado` desde 6 y `Reprobado` en otro caso.",
      solucion: `nota = float(input("Nota: "))
if nota >= 9:
    categoria = "Excelente"
elif nota >= 7:
    categoria = "Bueno"
elif nota >= 6:
    categoria = "Aprobado"
else:
    categoria = "Reprobado"
print(categoria)`,
      casos: [{ entradas: ["9.5"] }, { entradas: ["7"] }, { entradas: ["6.5"] }, { entradas: ["4"] }],
      revisar: "El orden de las condiciones: si empieza por `nota >= 6`, un 9.5 queda como «Aprobado».",
    },
    {
      nivel: "Fácil", tema: "10.4", titulo: "Contar pares",
      enunciado: "A partir de `numeros = [4, 7, 10, 3, 0]`, escribe un programa que recorra la lista y muestre cuántos son pares.",
      solucion: `numeros = [4, 7, 10, 3, 0]
cantidad = 0
for numero in numeros:
    if numero % 2 == 0:
        cantidad = cantidad + 1
print(cantidad)`,
      revisar: "Que el `print` quede fuera del `for`: dentro, se muestra una vez por vuelta.",
    },
    {
      nivel: "Fácil", tema: "10.2", titulo: "Múltiplos",
      enunciado: "Escribe un programa que pida un número `n` y una `cantidad`, y muestre una lista con los primeros `cantidad` múltiplos de `n`, empezando por `n`.",
      solucion: `n = int(input("Número: "))
cantidad = int(input("Cantidad: "))
resultado = []
for i in range(1, cantidad + 1):
    resultado.append(n * i)
print(resultado)`,
      casos: [{ entradas: ["3", "4"] }, { entradas: ["5", "1"] }],
      revisar: "`range` no incluye el final: el error típico es producir un múltiplo de menos.",
    },
    {
      nivel: "Fácil", tema: "11.2", titulo: "Sumar hasta terminar",
      enunciado: "Escribe un programa que pida números hasta que se escriba `FIN`, y muestre la suma. Asume que todo lo demás que se escribe es un número.",
      solucion: `suma = 0
entrada = input("Número: ")
while entrada != "FIN":
    suma = suma + float(entrada)
    entrada = input("Número: ")
print(f"Suma: {suma}")`,
      casos: [{ entradas: ["4", "2.5", "FIN"] }, { entradas: ["FIN"] }],
      revisar: "La condición dice cuándo termina, sin `break` ni bandera. Hay que leer antes del bucle y al final de cada vuelta.",
    },
    {
      nivel: "Intermedio", tema: "10.6", titulo: "Mayor y su posición", sinUsar: ["max", "index"],
      enunciado: "A partir de `numeros = [-5, -2, -8, -2]`, muestra el mayor valor y la posición de su primera aparición, separados por un espacio. No uses `max` ni `index`.",
      solucion: `numeros = [-5, -2, -8, -2]
mayor = numeros[0]
posicion = 0
for i, numero in enumerate(numeros):
    if numero > mayor:
        mayor = numero
        posicion = i
print(mayor, posicion)`,
      revisar: "Que empiece con el primer elemento: empezar con 0 falla con todos negativos.",
    },
    {
      nivel: "Intermedio", tema: "10.7", titulo: "Palabras sin repetir",
      enunciado: "Escribe un programa que pida un texto en minúsculas sin signos y muestre una lista con cada palabra una sola vez, en el orden en que aparece por primera vez.",
      solucion: `texto = input("Texto: ")
resultado = []
for palabra in texto.split():
    if palabra not in resultado:
        resultado.append(palabra)
print(resultado)`,
      casos: [{ entradas: ["el sol y el mar y la luna"] }],
      revisar: "`set` también quita repetidos, pero no garantiza el orden que se pide.",
    },
    {
      nivel: "Intermedio", tema: "10.4", titulo: "Contar vocales",
      enunciado: "Escribe un programa que pida un texto y muestre cuántas vocales sin tilde tiene, sin distinguir mayúsculas de minúsculas.",
      solucion: `texto = input("Texto: ")
cantidad = 0
for letra in texto.lower():
    if letra in "aeiou":
        cantidad = cantidad + 1
print(cantidad)`,
      casos: [{ entradas: ["Programacion"] }, { entradas: ["XYZ"] }],
      revisar: "Que pase el texto a minúsculas una sola vez, antes de comparar.",
    },
    {
      nivel: "Intermedio", tema: "11.4", titulo: "¿Qué imprime?",
      enunciado: "Sin ejecutarlo, escribe lo que imprime este programa. Sigue el valor de cada variable vuelta por vuelta.",
      traza: true,
      solucion: `numeros = [3, 8, 5, 12]
total = 0
i = 0
while i < len(numeros) and total < 10:
    if numeros[i] % 2 == 0:
        total = total + numeros[i]
    else:
        total = total + 1
    i = i + 1
print(i, total)

for fila in range(1, 3):
    for columna in range(fila):
        print(fila, columna)`,
      revisar: "El `while` termina por la segunda condición, no por llegar al final de la lista. El `range(fila)` interno cambia en cada vuelta.",
    },
    {
      nivel: "Intermedio", tema: "10.8", titulo: "De for a comprehension",
      enunciado: "Reescribe este programa con una sola list comprehension, y explica con tus palabras qué hace cada parte. Solo se acepta si puedes explicarla.",
      refactor: true,
      permitir: ["comprehension"],
      exige: ["comprehension"],
      dado: `notas = [9, 5, 7, 4]
dobles_aprobadas = []
for nota in notas:
    if nota >= 6:
        dobles_aprobadas.append(nota * 2)
print(dobles_aprobadas)`,
      solucion: `notas = [9, 5, 7, 4]
dobles_aprobadas = [nota * 2 for nota in notas if nota >= 6]
print(dobles_aprobadas)`,
      revisar: "Pídele que vuelva a escribirla como `for`. Si no puede, aún no la entiende.",
    },
    {
      nivel: "Intermedio", tema: "11.1", titulo: "Validar una edad",
      enunciado: "Escribe un programa que pida la edad hasta que sea un entero entre 1 y 119, y la muestre. Sin banderas: la condición del `while` debe decir cuándo termina.",
      solucion: `entrada = input("Edad: ")
while not (entrada.isdigit() and 0 < int(entrada) < 120):
    entrada = input("Dato inválido. Edad: ")
print(f"Edad aceptada: {entrada}")`,
      casos: [{ entradas: ["abc", "-3", "25"] }, { entradas: ["120", "19"] }],
      revisar: "`and` deja de evaluar si `isdigit` es falso: por eso `int(\"abc\")` no llega a ejecutarse.",
    },
    {
      nivel: "Avanzado", tema: "10.6", titulo: "Mayor racha de calor",
      enunciado: "A partir de `temperaturas = [30, 33, 34, 29, 35, 36, 37, 31]`, pide un `limite` y muestra la mayor cantidad de días consecutivos con temperatura mayor que ese límite.",
      solucion: `temperaturas = [30, 33, 34, 29, 35, 36, 37, 31]
limite = int(input("Límite: "))
mayor = 0
actual = 0
for temperatura in temperaturas:
    if temperatura > limite:
        actual = actual + 1
        if actual > mayor:
            mayor = actual
    else:
        actual = 0
print(mayor)`,
      casos: [{ entradas: ["32"] }, { entradas: ["40"] }],
      revisar: "Hay dos contadores. Si solo actualiza `mayor` en el `else`, falla cuando la mejor racha llega hasta el final.",
    },
    {
      nivel: "Avanzado", tema: "11.3", titulo: "Adivinanza simulada",
      enunciado: "A partir de `intentos = [3, 9, 7, 1]`, pide el número secreto y recorre los intentos con un `while` hasta acertar o agotarlos, sin `break`. Muestra cuántos intentos se usaron y `Acertó` o `No acertó`, separados por un espacio.",
      solucion: `intentos = [3, 9, 7, 1]
secreto = int(input("Secreto: "))
i = 0
while i < len(intentos) and intentos[i] != secreto:
    i = i + 1
if i < len(intentos):
    print(i + 1, "Acertó")
else:
    print(len(intentos), "No acertó")`,
      casos: [{ entradas: ["7"] }, { entradas: ["5"] }],
      revisar: "El orden del `and`: comprobar primero `i < len(intentos)` evita el `IndexError`. El acierto se deduce al terminar, sin una bandera dentro del bucle.",
    },
    {
      nivel: "Avanzado", tema: "7.4", titulo: "Validar un código",
      enunciado: "Escribe un programa que pida un código y muestre `Válido` si tiene el formato `AAA-1234`: tres letras mayúsculas, un guion y cuatro dígitos. En otro caso muestra `Inválido`.",
      solucion: `codigo = input("Código: ")
partes = codigo.split("-")
if len(partes) == 2 and len(codigo) == 8 and partes[0].isalpha() and partes[0].isupper() and len(partes[0]) == 3 and partes[1].isdigit():
    print("Válido")
else:
    print("Inválido")`,
      casos: [{ entradas: ["GYE-1234"] }, { entradas: ["gye-1234"] }, { entradas: ["GYE1234"] }, { entradas: ["GY-12345"] }],
      revisar: "El último caso mide 8 caracteres y aun así no es válido: por eso hay que comprobar el tamaño de cada parte.",
    },
    {
      nivel: "Avanzado", tema: "11.4", titulo: "Corregir un programa",
      enunciado: "Este programa debe contar los aprobados y buscar la mejor nota, pero tiene cuatro errores. Reescríbelo para que muestre `Aprobados: 3` y `Mejor nota: 9`. Explica cada corrección. Cuidado: no todos hacen que Python se detenga.",
      depurar: true,
      dado: `notas = [7, 4, 9, 6]
aprobados = 0
mejor = 0
i = 0
while i <= len(notas):
    if notas[i] > 6:
        aprobados = aprobados + 1
    if notas[i] > mejor:
        mejor = notas[i]
    i = i + 1
print("Aprobados:", aprobados)
print("Mejor nota:", mejor[0])`,
      solucion: `notas = [7, 4, 9, 6]
aprobados = 0
mejor = notas[0]
i = 0
while i < len(notas):
    if notas[i] >= 6:
        aprobados = aprobados + 1
    if notas[i] > mejor:
        mejor = notas[i]
    i = i + 1
print("Aprobados:", aprobados)
print("Mejor nota:", mejor)`,
      esperada: "Aprobados: 3\nMejor nota: 9\n",
      revisar: "Errores: `<=` se sale de la lista; `> 6` deja fuera al 6; `mejor` debe empezar con el primer elemento; y `mejor` no es una lista.",
    },
    {
      nivel: "Fácil", tema: "10.2", titulo: "Índices: recorrer con range(len())",
      enunciado: "A partir de `productos = [\"pan\", \"leche\", \"queso\", \"huevos\"]`, muestra cada producto con su posición en el formato `0: pan`, usando `range(len(productos))`. Después muestra solo los productos de las posiciones pares.",
      solucion: `productos = ["pan", "leche", "queso", "huevos"]
for i in range(len(productos)):
    print(f"{i}: {productos[i]}")
for i in range(0, len(productos), 2):
    print(productos[i])`,
      casos: [{}],
      revisar: "Que el índice salga de `range` y no de `productos.index`, que falla con elementos repetidos.",
    },
    {
      nivel: "Intermedio", tema: "10.3", titulo: "Índices: listas paralelas",
      enunciado: "`nombres = [\"Ana\", \"Luis\", \"Marta\", \"Pedro\"]` y `notas = [8, 5, 9, 6]` van en paralelo: la misma posición es la misma persona. Muestra `Ana: aprobado` o `Ana: reprobado` (se aprueba con 6 o más) para cada persona y, al final, cuántas personas aprobaron.",
      solucion: `nombres = ["Ana", "Luis", "Marta", "Pedro"]
notas = [8, 5, 9, 6]
aprobados = 0
for i in range(len(nombres)):
    if notas[i] >= 6:
        print(f"{nombres[i]}: aprobado")
        aprobados += 1
    else:
        print(f"{nombres[i]}: reprobado")
print(aprobados)`,
      casos: [{}],
      revisar: "Un solo índice recorre las dos listas. Es la forma clásica de los ejercicios de examen.",
    },
    {
      nivel: "Intermedio", tema: "10.3", titulo: "Índices: todas las posiciones de un valor",
      enunciado: "Pide una frase y una letra. Muestra una lista con todas las posiciones donde aparece la letra, sin distinguir mayúsculas. Si no aparece, la lista queda vacía. Resuélvelo sin `find` ni `index`.",
      sinUsar: ["find", "index"],
      solucion: `frase = input("Frase: ").lower()
letra = input("Letra: ").lower()
posiciones = []
for i in range(len(frase)):
    if frase[i] == letra:
        posiciones.append(i)
print(posiciones)`,
      casos: [{ entradas: ["Programar en Python", "p"] }, { entradas: ["Hola", "z"] }],
      revisar: "`.index()` solo devuelve la primera aparición. Aquí se necesita recorrer por posición.",
    },
    {
      nivel: "Intermedio", tema: "10.5", titulo: "Índices: comparar con el vecino",
      enunciado: "A partir de `temperaturas = [28, 30, 29, 31, 33, 32]`, muestra una línea por cada día, desde el segundo, con el formato `Día 1: sube` o `Día 1: baja`, comparando con el día anterior. Si es igual, escribe `igual`. Ten cuidado de no salirte de la lista.",
      solucion: `temperaturas = [28, 30, 29, 31, 33, 32]
for i in range(1, len(temperaturas)):
    if temperaturas[i] > temperaturas[i - 1]:
        print(f"Día {i}: sube")
    elif temperaturas[i] < temperaturas[i - 1]:
        print(f"Día {i}: baja")
    else:
        print(f"Día {i}: igual")`,
      casos: [{}],
      revisar: "Empezar en 1 evita comparar con `temperaturas[-1]`, que en Python no da error pero es el último elemento.",
    },
    {
      nivel: "Avanzado", tema: "11.3", titulo: "Índices: invertir en la misma lista",
      enunciado: "Pide números separados por espacios y guárdalos en una lista. Inviértela en la misma lista, intercambiando el primero con el último, el segundo con el penúltimo y así sucesivamente con dos índices y un `while`. Muestra la lista. No uses `reverse`, `reversed` ni rebanadas con paso negativo.",
      sinUsar: ["reverse", "reversed"],
      solucion: `numeros = input("Números: ").split()
izquierda = 0
derecha = len(numeros) - 1
while izquierda < derecha:
    guardado = numeros[izquierda]
    numeros[izquierda] = numeros[derecha]
    numeros[derecha] = guardado
    izquierda += 1
    derecha -= 1
print(numeros)`,
      casos: [{ entradas: ["1 2 3 4 5"] }, { entradas: ["7 8"] }, { entradas: ["9"] }],
      revisar: "La condición es `izquierda < derecha`: si recorre toda la lista, la vuelve a dejar como estaba.",
    },
    {
      nivel: "Avanzado", tema: "10.5", titulo: "Índices: mejor par de días",
      enunciado: "`ventas = [120, 90, 150, 170, 60, 140, 155]` guarda las ventas de cada día. Con un índice, encuentra los dos días seguidos cuya suma sea la mayor. Muestra sus posiciones y la suma, en el formato `Días 2 y 3: 320`. Si hay empate, gana el primero.",
      solucion: `ventas = [120, 90, 150, 170, 60, 140, 155]
mejor = 0
mayor = ventas[0] + ventas[1]
for i in range(1, len(ventas) - 1):
    suma = ventas[i] + ventas[i + 1]
    if suma > mayor:
        mayor = suma
        mejor = i
print(f"Días {mejor} y {mejor + 1}: {mayor}")`,
      casos: [{}],
      revisar: "Como se usa `i + 1`, el recorrido termina en `len(ventas) - 1`. Guardar la posición permite mostrar los dos días.",
    },
    {
      nivel: "Avanzado", tema: "10.5", titulo: "Índices: ¿qué imprime?",
      enunciado: "Sin ejecutarlo, escribe lo que imprime este programa. Anota cómo cambia la lista en cada vuelta.",
      traza: true,
      solucion: `valores = [3, 1, 4, 1, 5]
for i in range(1, len(valores)):
    valores[i] = valores[i] + valores[i - 1]
print(valores)
texto = "abcdef"
salida = ""
for i in range(len(texto) - 1, -1, -2):
    salida += texto[i]
print(salida)`,
      casos: [{}],
      revisar: "Cada vuelta usa el valor ya modificado de la posición anterior: es una suma acumulada.",
    },
    ...PRACTICA[2],
  ],
};
