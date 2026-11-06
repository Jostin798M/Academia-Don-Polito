import { HOJAS_NUEVAS } from "../nuevos/hojas.mjs";
// Hoja de la Unidad 2: más exigente que la práctica. Sin funciones propias ni banderas.
export const INDICACION = "Reto de la Unidad 2. Escribe programas directos, sin funciones propias. No uses `break`, `continue` ni `pass`, ni banderas: la condición del bucle debe decir cuándo termina. Estos ejercicios no están en la plataforma.";
export const EJERCICIOS = [
  {
    nivel: "Intermedio", tema: "6.2", titulo: "Año bisiesto",
    enunciado: "Pide un año y muestra cuántos días tiene febrero. Un año es bisiesto si es divisible para 4 y no para 100, salvo que también sea divisible para 400.",
    solucion: `anio = int(input("Año: "))
if (anio % 4 == 0 and anio % 100 != 0) or anio % 400 == 0:
    print(29)
else:
    print(28)`,
    casos: [{ entradas: ["2024"] }, { entradas: ["1900"] }, { entradas: ["2000"] }, { entradas: ["2026"] }],
    revisar: "1900 y 2000 son los casos que separan una solución correcta de una incompleta.",
  },
  {
    nivel: "Intermedio", tema: "6.2", titulo: "Impuesto por tramos",
    enunciado: "Pide un ingreso. Hasta 1000 no paga; de 1000 a 3000 paga 10 % solo sobre lo que pasa de 1000; sobre 3000 paga además 20 % sobre lo que pasa de 3000. Muestra el impuesto con dos decimales.",
    solucion: `ingreso = float(input("Ingreso: "))
if ingreso <= 1000:
    impuesto = 0
elif ingreso <= 3000:
    impuesto = (ingreso - 1000) * 0.10
else:
    impuesto = 2000 * 0.10 + (ingreso - 3000) * 0.20
print(f"{impuesto:.2f}")`,
    casos: [{ entradas: ["800"] }, { entradas: ["2500"] }, { entradas: ["4000"] }],
    revisar: "El error típico es aplicar 20 % a todo el ingreso, en lugar de hacerlo por tramos.",
  },
  {
    nivel: "Intermedio", tema: "10.5", titulo: "Números primos",
    enunciado: "Pide un número `n` y muestra una lista con los primos hasta `n`. Un primo solo se divide para 1 y para sí mismo. No uses `break`.",
    solucion: `n = int(input("Hasta: "))
primos = []
for numero in range(2, n + 1):
    divisor = 2
    while divisor * divisor <= numero and numero % divisor != 0:
        divisor = divisor + 1
    if divisor * divisor > numero:
        primos.append(numero)
print(primos)`,
    casos: [{ entradas: ["20"] }, { entradas: ["2"] }, { entradas: ["1"] }],
    revisar: "El `while` termina al encontrar un divisor o al pasar la raíz. Al salir, la condición indica cuál de las dos ocurrió.",
  },
  {
    nivel: "Intermedio", tema: "10.6", titulo: "Segundo mayor",
    enunciado: "Pide números enteros separados por comas, con al menos dos valores distintos. Muestra el segundo mayor sin usar `sort`, `sorted`, `max` ni `remove`. Los repetidos cuentan una sola vez.",
    sinUsar: ["sort", "sorted", "max", "remove"],
    solucion: `numeros = []
for parte in input("Números: ").split(","):
    numeros.append(int(parte))
mayor = numeros[0]
for numero in numeros:
    if numero > mayor:
        mayor = numero
menores = []
for numero in numeros:
    if numero != mayor:
        menores.append(numero)
segundo = menores[0]
for numero in menores:
    if numero > segundo:
        segundo = numero
print(segundo)`,
    casos: [{ entradas: ["4,9,2,9,7"] }, { entradas: ["-1,-5"] }],
    revisar: "Por pasos: el mayor, los demás y el mayor de los demás. Empezar `segundo` en 0 fallaría con números negativos.",
  },
  {
    nivel: "Avanzado", tema: "11.1", titulo: "Comprimir un texto",
    enunciado: "Pide un texto y comprímelo contando las letras seguidas: `aaabbc` se convierte en `a3b2c1`. Si el texto está vacío, no muestres nada más que una línea en blanco.",
    solucion: `texto = input("Texto: ")
resultado = ""
i = 0
while i < len(texto):
    letra = texto[i]
    cantidad = 0
    while i < len(texto) and texto[i] == letra:
        cantidad = cantidad + 1
        i = i + 1
    resultado = resultado + letra + str(cantidad)
print(resultado)`,
    casos: [{ entradas: ["aaabbc"] }, { entradas: ["abab"] }, { entradas: [""] }],
    revisar: "El `while` interno avanza `i`, por eso el externo no necesita sumar. Revisa el orden del `and`.",
  },
  {
    nivel: "Avanzado", tema: "10.1", titulo: "Revisar una contraseña",
    enunciado: "Pide una contraseña. Debe tener al menos 8 caracteres, una mayúscula y un dígito. Muestra un mensaje por cada requisito que falta: `Muy corta`, `Falta mayúscula` y `Falta dígito`. Si cumple todo, muestra `Segura`.",
    solucion: `clave = input("Contraseña: ")
mayusculas = 0
digitos = 0
for caracter in clave:
    if caracter.isdigit():
        digitos = digitos + 1
    elif caracter.isupper():
        mayusculas = mayusculas + 1
if len(clave) < 8:
    print("Muy corta")
if mayusculas == 0:
    print("Falta mayúscula")
if digitos == 0:
    print("Falta dígito")
if len(clave) >= 8 and mayusculas > 0 and digitos > 0:
    print("Segura")`,
    casos: [{ entradas: ["abc"] }, { entradas: ["Abcdefg1"] }, { entradas: ["abcdefgh1"] }],
    revisar: "Son `if` separados porque pueden faltar varios requisitos a la vez.",
  },
  {
    nivel: "Avanzado", tema: "10.1", titulo: "Entregar billetes",
    enunciado: "Pide un monto entero y muestra cuántos billetes de 20, 10, 5 y 1 hacen falta, usando la menor cantidad posible. Muestra solo las denominaciones que se usan, con el formato `2 de 20`.",
    solucion: `monto = int(input("Monto: "))
for billete in [20, 10, 5, 1]:
    cantidad = monto // billete
    if cantidad > 0:
        print(f"{cantidad} de {billete}")
    monto = monto % billete`,
    casos: [{ entradas: ["58"] }, { entradas: ["7"] }, { entradas: ["0"] }],
    revisar: "`//` da cuántos billetes caben y `%` lo que queda para la siguiente denominación.",
  },
  {
    nivel: "Avanzado", tema: "11.1", titulo: "Secuencia de Collatz",
    enunciado: "Pide un entero positivo. Si es par, divídelo para 2; si es impar, multiplícalo por 3 y súmale 1. Repite hasta llegar a 1. Muestra cuántos pasos hicieron falta y el mayor valor alcanzado.",
    solucion: `n = int(input("Número: "))
pasos = 0
mayor = n
while n != 1:
    if n % 2 == 0:
        n = n // 2
    else:
        n = n * 3 + 1
    pasos = pasos + 1
    if n > mayor:
        mayor = n
print(pasos, mayor)`,
    casos: [{ entradas: ["6"] }, { entradas: ["27"] }, { entradas: ["1"] }],
    revisar: "`//` mantiene el número como entero. Con `/` pasaría a decimal.",
  },
  {
    nivel: "Intermedio", tema: "10.1 y 10.5", titulo: "Reto de índices: mayor diferencia seguida",
    enunciado: "Pide números enteros separados por espacios. Encuentra las dos posiciones seguidas con la mayor diferencia, sin importar cuál es mayor, y muestra `Posiciones i y j: d`. Si hay empate, gana el primero. Usa un índice y `abs(x)`, que devuelve el valor sin signo.",
    solucion: `numeros = input("Números: ").split()
mejor = 0
mayor = abs(int(numeros[1]) - int(numeros[0]))
for i in range(1, len(numeros) - 1):
    diferencia = abs(int(numeros[i + 1]) - int(numeros[i]))
    if diferencia > mayor:
        mayor = diferencia
        mejor = i
print(f"Posiciones {mejor} y {mejor + 1}: {mayor}")`,
    casos: [{ entradas: ["5 9 2 2 20 18"] }, { entradas: ["1 4"] }],
    revisar: "Como se lee `i + 1`, el índice no debe llegar a la última posición.",
  },
  {
    nivel: "Avanzado", tema: "10.1 y 11.1", titulo: "Reto de índices: mezclar dos listas ordenadas",
    enunciado: "Pide dos listas de enteros ya ordenadas, una por línea. Únelas en una sola lista ordenada usando dos índices y `while`, sin `sort` ni `sorted`. Muestra la lista final.",
    sinUsar: ["sort", "sorted"],
    solucion: `a = input("Lista A: ").split()
b = input("Lista B: ").split()
i = 0
j = 0
mezcla = []
while i < len(a) and j < len(b):
    if int(a[i]) <= int(b[j]):
        mezcla.append(int(a[i]))
        i += 1
    else:
        mezcla.append(int(b[j]))
        j += 1
while i < len(a):
    mezcla.append(int(a[i]))
    i += 1
while j < len(b):
    mezcla.append(int(b[j]))
    j += 1
print(mezcla)`,
    casos: [{ entradas: ["1 4 9", "2 3 10 12"] }, { entradas: ["5", "1 2"] }],
    revisar: "Cada índice avanza solo cuando se usa su elemento. Al final, una de las listas puede tener elementos pendientes.",
  },
  {
    nivel: "Avanzado", tema: "10.1 y 10.5", titulo: "Reto de índices: ¿es palíndromo?",
    enunciado: "Pide una frase. Quita los espacios y pásala a minúsculas. Con dos índices que avanzan desde los extremos, muestra `Palíndromo` o, si no lo es, `Difiere en i y j` con la primera pareja de posiciones distintas. No uses rebanadas con paso negativo ni `break`.",
    solucion: `frase = input("Frase: ").lower().replace(" ", "")
i = 0
j = len(frase) - 1
while i < j and frase[i] == frase[j]:
    i += 1
    j -= 1
if i < j:
    print(f"Difiere en {i} y {j}")
else:
    print("Palíndromo")`,
    casos: [{ entradas: ["Anita lava la tina"] }, { entradas: ["programa"] }],
    revisar: "La condición del `while` detiene el recorrido en la primera diferencia, sin necesidad de `break`.",
  },
  ...HOJAS_NUEVAS[2],
];
