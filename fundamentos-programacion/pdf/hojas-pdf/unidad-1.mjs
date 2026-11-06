import { HOJAS_NUEVAS } from "../nuevos/hojas.mjs";
// Hoja de la Unidad 1: más exigente que la práctica de la plataforma. Sin if, bucles ni funciones propias.
export const INDICACION = "Reto de la Unidad 1. Resuelve sin `if`, sin bucles y sin funciones propias: combina cadenas, listas y conversiones. Estos ejercicios no están en la plataforma.";
export const EJERCICIOS = [
  {
    nivel: "Intermedio", tema: "3.1 y 3.2", titulo: "Factura con descuento e IVA",
    enunciado: "Pide un producto, su precio, la cantidad y el porcentaje de descuento. Muestra, cada uno en su línea y con dos decimales: `Subtotal`, `Descuento`, `IVA` (15 % sobre el valor con descuento) y `Total`, con el formato `Subtotal: 10.00`.",
    solucion: `producto = input("Producto: ")
precio = float(input("Precio: "))
cantidad = int(input("Cantidad: "))
porcentaje = float(input("Descuento: "))
subtotal = precio * cantidad
descuento = subtotal * porcentaje / 100
iva = (subtotal - descuento) * 0.15
print(f"Subtotal: {subtotal:.2f}")
print(f"Descuento: {descuento:.2f}")
print(f"IVA: {iva:.2f}")
print(f"Total: {subtotal - descuento + iva:.2f}")`,
    casos: [{ entradas: ["Teclado", "25.50", "2", "10"] }, { entradas: ["Mouse", "12", "3", "0"] }],
    revisar: "El IVA se calcula después del descuento. `producto` se pide aunque no se muestre, como en una factura real.",
  },
  {
    nivel: "Intermedio", tema: "4.2 y 8.1", titulo: "Normalizar un nombre",
    enunciado: "Pide un nombre y un apellido escritos de cualquier forma, con espacios de más. Muestra `Apellido, Nombre` con solo la primera letra en mayúscula y, en otra línea, el usuario: la inicial del nombre y el apellido, en minúsculas.",
    solucion: `texto = input("Persona: ")
partes = texto.split()
nombre = partes[0].capitalize()
apellido = partes[1].capitalize()
print(f"{apellido}, {nombre}")
print((nombre[0] + apellido).lower())`,
    casos: [{ entradas: ["   mArIA    PEREZ  "] }, { entradas: ["luis rio"] }],
    revisar: "`split()` sin argumento ignora los espacios repetidos; con `split(\" \")` aparecerían elementos vacíos.",
  },
  {
    nivel: "Intermedio", tema: "4.2", titulo: "Enmascarar un número",
    enunciado: "Pide un número de tarjeta como texto. Muestra los primeros 2 y los últimos 4 caracteres, con un `#` por cada carácter oculto en medio. Luego muestra cuántos caracteres se ocultaron. Sirve para cualquier longitud mayor que 6.",
    solucion: `numero = input("Número: ")
ocultos = len(numero) - 6
print(numero[:2] + "#" * ocultos + numero[-4:])
print(ocultos)`,
    casos: [{ entradas: ["4111222233334444"] }, { entradas: ["1234567"] }],
    revisar: "Repetir una cadena multiplicándola por un número evita un bucle, y `len` hace que funcione para cualquier longitud.",
  },
  {
    nivel: "Intermedio", tema: "8.1", titulo: "Fecha en palabras",
    enunciado: "Pide una fecha con el formato `2026-11-05`. Usa una lista con los nombres de los meses para mostrar `5 de noviembre de 2026`, sin el cero a la izquierda en el día.",
    solucion: `fecha = input("Fecha: ")
partes = fecha.split("-")
meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
dia = int(partes[2])
mes = meses[int(partes[1]) - 1]
print(f"{dia} de {mes} de {partes[0]}")`,
    casos: [{ entradas: ["2026-11-05"] }, { entradas: ["2027-01-30"] }],
    revisar: "El índice es el mes menos uno, y `int` quita el cero del día.",
  },
  {
    nivel: "Avanzado", tema: "8.1", titulo: "Resumen de tres notas",
    enunciado: "Pide tres notas separadas por `;`, por ejemplo `8.5;7;9.25`. Muestra el promedio con dos decimales, la mayor, la menor y la diferencia entre ellas, cada dato en su línea.",
    solucion: `texto = input("Notas: ")
partes = texto.split(";")
notas = [float(partes[0]), float(partes[1]), float(partes[2])]
print(f"{sum(notas) / len(notas):.2f}")
print(max(notas))
print(min(notas))
print(max(notas) - min(notas))`,
    casos: [{ entradas: ["8.5;7;9.25"] }, { entradas: ["10;10;4"] }],
    revisar: "Sin bucles hay que convertir cada posición. `sum` y `max` fallarían con los textos sin convertir.",
  },
  {
    nivel: "Avanzado", tema: "4.2 y 8.1", titulo: "Rotar una lista",
    enunciado: "Pide elementos separados por comas y un número `n`, menor que la cantidad de elementos. Rota la lista `n` lugares a la izquierda con rebanadas y muéstrala unida con `-`.",
    solucion: `elementos = input("Elementos: ").split(",")
n = int(input("Lugares: "))
rotada = elementos[n:] + elementos[:n]
print("-".join(rotada))`,
    casos: [{ entradas: ["a,b,c,d,e", "2"] }, { entradas: ["uno,dos,tres", "0"] }],
    revisar: "Dos rebanadas se complementan: con `n = 0` la lista queda igual sin ningún caso especial.",
  },
  {
    nivel: "Avanzado", tema: "4.2 y 8.1", titulo: "Reordenar un código",
    enunciado: "Pide un código con el formato `prod-045-gye`. Muestra `GYE/PROD/046`: la ciudad y el tipo en mayúsculas, y el número aumentado en uno, con tres dígitos. Con `{numero:03d}` dentro de un f-string se rellena con ceros.",
    solucion: `codigo = input("Código: ")
partes = codigo.split("-")
numero = int(partes[1]) + 1
print(f"{partes[2].upper()}/{partes[0].upper()}/{numero:03d}")`,
    casos: [{ entradas: ["prod-045-gye"] }, { entradas: ["serv-099-uio"] }],
    revisar: "`int` quita los ceros y `:03d` los recupera. El caso `099` comprueba que pase a tres cifras.",
  },
  {
    nivel: "Avanzado", tema: "8.4", titulo: "Equipos al azar",
    enunciado: "Pide una semilla entera y úsala con `random.seed`. A partir de `nombres = [\"Ana\", \"Luis\", \"Eva\", \"Pedro\", \"Marta\", \"Sofía\"]`, baraja la lista con `shuffle` y muestra dos equipos de tres personas, cada uno en una línea y unido con `, `.",
    solucion: `import random

semilla = int(input("Semilla: "))
random.seed(semilla)
nombres = ["Ana", "Luis", "Eva", "Pedro", "Marta", "Sofía"]
random.shuffle(nombres)
print(", ".join(nombres[:3]))
print(", ".join(nombres[3:]))`,
    casos: [{ entradas: ["7"] }, { entradas: ["42"] }],
    revisar: "`shuffle` cambia la lista y devuelve `None`: no se debe asignar su resultado.",
  },
  {
    nivel: "Intermedio", tema: "4.2 y 8.1", titulo: "Reto de índices: iniciales cruzadas",
    enunciado: "Pide dos nombres completos con dos palabras cada uno. Muestra un código con la primera letra del primer nombre, la última letra del segundo apellido, la segunda letra del primer apellido y la penúltima del segundo nombre, todo en mayúsculas. Usa solo índices.",
    solucion: `uno = input("Persona 1: ").split()
dos = input("Persona 2: ").split()
codigo = uno[0][0] + dos[1][-1] + uno[1][1] + dos[0][-2]
print(codigo.upper())`,
    casos: [{ entradas: ["Ana Perez", "Luis Mora"] }, { entradas: ["Carla Ruiz", "Pedro Vega"] }],
    revisar: "`uno[1][1]` significa: la palabra 1 de la lista y la letra 1 de esa palabra.",
  },
  {
    nivel: "Avanzado", tema: "4.2 y 8.1", titulo: "Reto de índices: mover el centro",
    enunciado: "Pide cinco palabras separadas por espacios. Sin bucles, quita la palabra del centro y colócala al inicio; después intercambia las palabras de las posiciones 1 y -1. Muestra la lista final y, en otra línea, la última letra de cada extremo unidas.",
    solucion: `palabras = input("Palabras: ").split()
centro = palabras.pop(len(palabras) // 2)
palabras.insert(0, centro)
guardada = palabras[1]
palabras[1] = palabras[-1]
palabras[-1] = guardada
print(palabras)
print(palabras[0][-1] + palabras[-1][-1])`,
    casos: [{ entradas: ["uno dos tres cuatro cinco"] }, { entradas: ["sol mar luz rio pan"] }],
    revisar: "`pop` con un índice devuelve el elemento y recorre los que siguen. Las posiciones cambian tras cada operación.",
  },
  ...HOJAS_NUEVAS[1],
];
