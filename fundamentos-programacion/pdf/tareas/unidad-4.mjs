import { TAREAS_NUEVAS } from "../nuevos/tareas.mjs";
// Tareas de la Unidad 4. Diccionarios de un nivel.
export const TAREAS = [
  {
    nivel: "Fácil", tema: "13.3", titulo: "Total del carrito",
    enunciado: "Implementa `total_carrito(precios, carrito)`. `precios` es un diccionario de producto a precio, y `carrito` una lista de productos. Retorna la suma, sin contar los productos que no tengan precio.",
    solucion: `def total_carrito(precios, carrito):
    total = 0
    for producto in carrito:
        if producto in precios:
            total = total + precios[producto]
    return total`,
    llamadas: `print(total_carrito({"pan": 1, "leche": 2}, ["pan", "leche", "pan"]))
print(total_carrito({"pan": 1}, ["queso"]))`,
    revisar: "`in` evita el `KeyError` del producto sin precio; `.get(producto, 0)` también sirve.",
  },
  {
    nivel: "Intermedio", tema: "14.2", titulo: "Frecuencia de palabras",
    enunciado: "Implementa `frecuencia(texto)` que retorna un diccionario con cuántas veces aparece cada palabra, sin distinguir mayúsculas de minúsculas.",
    solucion: `def frecuencia(texto):
    conteo = {}
    for palabra in texto.lower().split():
        conteo[palabra] = conteo.get(palabra, 0) + 1
    return conteo`,
    llamadas: `print(frecuencia("Hola mundo hola"))
print(frecuencia(""))`,
    revisar: "`get` con 0 evita comprobar si la palabra ya existe.",
  },
  {
    nivel: "Intermedio", tema: "14.4", titulo: "Agrupar por inicial",
    enunciado: "Implementa `por_inicial(nombres)` que retorna un diccionario: la clave es la primera letra en mayúscula y el valor, una lista con los nombres que empiezan por ella, en el orden original.",
    solucion: `def por_inicial(nombres):
    grupos = {}
    for nombre in nombres:
        inicial = nombre[0].upper()
        if inicial not in grupos:
            grupos[inicial] = []
        grupos[inicial].append(nombre)
    return grupos`,
    llamadas: `print(por_inicial(["Ana", "luis", "Andrea", "Lía", "Marta"]))`,
    revisar: "La lista se crea solo la primera vez que aparece la inicial.",
  },
  {
    nivel: "Avanzado", tema: "14.5", titulo: "Mejor vendedor",
    enunciado: "Implementa `mejor_vendedor(ventas)`. `ventas` es un diccionario de vendedor a una lista de montos. Retorna el nombre de quien más vendió en total y ese total. No uses `max`.",
    sinUsar: ["max"],
    solucion: `def mejor_vendedor(ventas):
    mejor = ""
    mayor = -1
    for vendedor, montos in ventas.items():
        total = sum(montos)
        if total > mayor:
            mayor = total
            mejor = vendedor
    return mejor, mayor`,
    llamadas: `print(mejor_vendedor({"Ana": [10, 20], "Luis": [50], "Sofía": [5, 5, 5]}))`,
    revisar: "Dos niveles de cálculo: primero el total de cada persona y luego comparar los totales.",
  },
  ...TAREAS_NUEVAS[4],
];
