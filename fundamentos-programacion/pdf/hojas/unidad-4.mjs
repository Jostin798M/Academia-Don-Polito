import { PRACTICA } from "../nuevos/practica.mjs";
// Hoja de ejercicios de la Unidad 4. Diccionarios de un nivel: como máximo, una lista simple como valor.
export const HOJA = {
  unidad: 4,
  titulo: "Diccionarios",
  colores: ["#065f46", "#0f766e"],
  prohibir: ["comprehension", "break", "continue", "pass", "externas", "anidada", "dict_anidado"],
  indicacion: "Usa diccionarios de un solo nivel; como máximo, una lista simple como valor. No uses `break`, `continue` ni `pass`. Las funciones reciben sus datos por parámetro.",
  referencia: [
    ["Diccionarios", ["d[clave]", "d[clave] = valor", "clave in d", "d.get(clave, defecto)", "d.keys()", "d.values()", "for k, v in d.items():", "d.update(otro)", "dict(d)", "dict(zip(a, b))"]],
    ["Listas", ["l.append(x)", "x in l", "len(l)", "sum(l)", "l.count(x)"]],
    ["Cadenas", ["c.split(sep)", "c.lower()", "c.capitalize()", "c.replace(a, b)", "c.strip()"]],
  ],
  ejercicios: [
    {
      nivel: "Fácil", tema: "14.1", titulo: "Inventario básico",
      enunciado: "Crea un diccionario `stock` con `lapiz: 10` y `cuaderno: 4`. Muestra la cantidad de cuadernos, agrega `regla: 7`, cambia los lápices a `8` y recorre el diccionario mostrando cada producto con su cantidad.",
      solucion: `stock = {"lapiz": 10, "cuaderno": 4}
print(stock["cuaderno"])

stock["regla"] = 7
stock["lapiz"] = 8

for producto, cantidad in stock.items():
    print(producto, "->", cantidad)`,
      casos: [{}],
      revisar: "Que recorra con `.items()` y use nombres descriptivos en vez de `k` y `v`.",
    },
    {
      nivel: "Fácil", tema: "14.2", titulo: "Contar letras",
      enunciado: "Implementa `contar_letras(palabra)` que retorna un diccionario con cuántas veces aparece cada letra.",
      solucion: `def contar_letras(palabra):
    conteo = {}
    for letra in palabra:
        conteo[letra] = conteo.get(letra, 0) + 1
    return conteo`,
      llamadas: `print(contar_letras("banana"))`,
      revisar: "Se acepta también comprobar con `in` y empezar en 0. Sin eso, la primera suma da `KeyError`.",
    },
    {
      nivel: "Fácil", tema: "13.2", titulo: "Consultar sin error",
      enunciado: "Implementa `precio_de(precios, producto)` que retorna el precio del producto, o `0` si no existe. Hazlo sin provocar un `KeyError`.",
      solucion: `def precio_de(precios, producto):
    return precios.get(producto, 0)`,
      llamadas: `precios = {"pan": 0.25, "leche": 1.1}
print(precio_de(precios, "leche"))
print(precio_de(precios, "queso"))`,
      revisar: "`.get` con valor por defecto evita el error. La versión con `in` también es correcta.",
    },
    {
      nivel: "Fácil", tema: "13.3", titulo: "Sumar valores",
      enunciado: "Implementa `total_ventas(ventas)` que recibe un diccionario `producto: cantidad` y retorna la suma de todas las cantidades.",
      solucion: `def total_ventas(ventas):
    return sum(ventas.values())`,
      llamadas: `print(total_ventas({"pan": 3, "leche": 2, "queso": 5}))
print(total_ventas({}))`,
      revisar: "También vale un `for` con acumulador. La segunda llamada comprueba el diccionario vacío.",
    },
    {
      nivel: "Intermedio", tema: "14.4", titulo: "De un texto a un diccionario",
      enunciado: "Implementa `leer_notas(texto)` que recibe un texto `nombre:nota,nombre:nota` y retorna un diccionario con cada nombre y su nota como entero.",
      solucion: `def leer_notas(texto):
    notas = {}
    for parte in texto.split(","):
        datos = parte.split(":")
        notas[datos[0]] = int(datos[1])
    return notas`,
      llamadas: `print(leer_notas("ana:8,luis:9,sofia:7"))`,
      revisar: "Hay dos separaciones, primero por coma y luego por dos puntos, y falta convertir la nota.",
    },
    {
      nivel: "Intermedio", tema: "14.4", titulo: "Listas paralelas", sinUsar: ["zip"],
      enunciado: "Implementa `unir_listas(nombres, edades)` que retorna un diccionario `nombre: edad` a partir de dos listas del mismo tamaño. Hazlo con un `for` e índices, sin `zip`.",
      solucion: `def unir_listas(nombres, edades):
    personas = {}
    for i in range(len(nombres)):
        personas[nombres[i]] = edades[i]
    return personas`,
      llamadas: `print(unir_listas(["ana", "luis"], [19, 20]))`,
      revisar: "Con `zip` sería una línea, pero aquí se practica recorrer listas paralelas, algo frecuente en los exámenes.",
    },
    {
      nivel: "Intermedio", tema: "14.5", titulo: "Filtrar aprobados",
      enunciado: "Implementa `aprobados(notas, minima=6)` que retorna un diccionario nuevo solo con quienes alcanzan la nota mínima. El original no debe cambiar.",
      solucion: `def aprobados(notas, minima=6):
    resultado = {}
    for nombre, nota in notas.items():
        if nota >= minima:
            resultado[nombre] = nota
    return resultado`,
      llamadas: `notas = {"ana": 8, "luis": 5, "sofia": 6}
print(aprobados(notas))
print(aprobados(notas, 7))
print(notas)`,
      revisar: "Que cree un diccionario nuevo. Eliminar claves mientras se recorre el original da error.",
    },
    {
      nivel: "Intermedio", tema: "14.6", titulo: "¿Qué imprime?",
      enunciado: "Sin ejecutarlo, escribe lo que imprime este programa.",
      traza: true,
      solucion: `texto = "a1b22c"
tipos = {}
for caracter in texto:
    if caracter.isdigit():
        tipos["digitos"] = tipos.get("digitos", 0) + 1
    else:
        tipos["letras"] = tipos.get("letras", 0) + 1
print(tipos)

copia = tipos
copia["digitos"] = 0
print(tipos["digitos"], len(copia))`,
      revisar: "`copia = tipos` no crea una copia: es otro nombre para el mismo diccionario. El orden de las claves es el de inserción.",
    },
    {
      nivel: "Intermedio", tema: "14.1", titulo: "Notas por estudiante",
      enunciado: "Escribe un programa que lea registros `nombre,nota` hasta que se escriba `FIN`. Guarda en un diccionario una lista con las notas de cada estudiante, con el nombre en mayúscula inicial sin importar cómo se escriba. Al final, muestra el diccionario.",
      solucion: `notas = {}
registro = input("Registro: ")
while registro != "FIN":
    partes = registro.split(",")
    nombre = partes[0].capitalize()
    if nombre not in notas:
        notas[nombre] = []
    notas[nombre].append(int(partes[1]))
    registro = input("Registro: ")
print(notas)`,
      casos: [{ entradas: ["ana,8", "luis,7", "ANA,9", "FIN"] }, { entradas: ["FIN"] }],
      revisar: "Que normalice el nombre antes de buscarlo y cree la lista solo la primera vez.",
    },
    {
      nivel: "Avanzado", tema: "14.6", titulo: "Invertir sin perder datos",
      enunciado: "Implementa `invertir(notas)` que recibe `nombre: nota` y retorna `nota: lista de nombres`, de modo que los valores repetidos no se pierdan.",
      solucion: `def invertir(notas):
    invertido = {}
    for nombre, nota in notas.items():
        if nota not in invertido:
            invertido[nota] = []
        invertido[nota].append(nombre)
    return invertido`,
      llamadas: `print(invertir({"ana": 8, "luis": 9, "sofia": 8}))`,
      revisar: "`invertido[nota] = nombre` funcionaría sin error, pero borraría a `ana`.",
    },
    {
      nivel: "Avanzado", tema: "14.2", titulo: "Producto más vendido", sinUsar: ["max"],
      enunciado: "Implementa `ventas_por_producto(registros)` que recibe una lista de textos `producto;cantidad` y retorna un diccionario con el total de cada producto. Implementa también `mas_vendido(ventas)` que retorna el producto con el mayor total y ese total, sin usar `max`. El diccionario no está vacío.",
      solucion: `def ventas_por_producto(registros):
    ventas = {}
    for registro in registros:
        partes = registro.split(";")
        ventas[partes[0]] = ventas.get(partes[0], 0) + int(partes[1])
    return ventas

def mas_vendido(ventas):
    mejor_producto = ""
    mejor_total = -1
    for producto, total in ventas.items():
        if total > mejor_total:
            mejor_producto = producto
            mejor_total = total
    return mejor_producto, mejor_total`,
      llamadas: `ventas = ventas_por_producto(["pan;3", "leche;2", "pan;4", "queso;5"])
print(ventas)
print(mas_vendido(ventas))`,
      revisar: "Que acumule en lugar de sobrescribir: con `pan` repetido, el total debe ser 7.",
    },
    {
      nivel: "Avanzado", tema: "14.5", titulo: "Votos por mesa",
      enunciado: "Un diccionario guarda los votos de cada mesa: las claves son las mesas, y los valores, listas con los nombres votados. Implementa `votos_de(mesas, candidato)` que retorna un diccionario `mesa: cantidad de votos` del candidato, incluyendo las mesas donde tiene 0.",
      solucion: `def votos_de(mesas, candidato):
    resultado = {}
    for mesa, votos in mesas.items():
        resultado[mesa] = votos.count(candidato)
    return resultado`,
      llamadas: `mesas = {"M1": ["Ana", "Luis", "Ana"], "M2": ["Luis"], "M3": ["Ana"]}
print(votos_de(mesas, "Ana"))`,
      revisar: "Debe incluir `M2` con 0: es el caso que suele olvidarse.",
    },
    {
      nivel: "Avanzado", tema: "14.6", titulo: "Corregir un programa",
      enunciado: "Este programa debe combinar dos diccionarios sin cambiar el primero, pero tiene cuatro errores. Reescríbelo para que muestre `{'ana': 8, 'luis': 9}`, `{'ana': 8, 'luis': 9, 'sofia': 7}` y `0`. Explica cada corrección. Cuidado: no todos hacen que Python se detenga.",
      depurar: true,
      dado: `notas = {"ana": 8, "luis": 9}
extra = {"sofia": 7}

combinado = notas
combinado.add(extra)

print(notas)
print(combinado)
print(combinado["pedro"])
for nombre, nota in combinado:
    print(nombre)`,
      solucion: `notas = {"ana": 8, "luis": 9}
extra = {"sofia": 7}

combinado = dict(notas)
combinado.update(extra)

print(notas)
print(combinado)
print(combinado.get("pedro", 0))`,
      esperada: "{'ana': 8, 'luis': 9}\n{'ana': 8, 'luis': 9, 'sofia': 7}\n0\n",
      revisar: "Errores: `combinado = notas` no copia; los diccionarios no tienen `add`; `pedro` da `KeyError`; y el `for` sin `.items()` no se puede desempaquetar, y debe quitarse porque no forma parte de la salida pedida.",
    },
    {
      nivel: "Fácil", tema: "13.3", titulo: "Índices: una lista dentro de un diccionario",
      enunciado: "A partir de `notas = {\"Ana\": [8, 9, 7], \"Luis\": [6, 5, 10]}`, muestra la primera nota de Ana y la última de Luis. Después cambia la segunda nota de Luis por `7` y muestra su lista.",
      solucion: `notas = {"Ana": [8, 9, 7], "Luis": [6, 5, 10]}
print(notas["Ana"][0])
print(notas["Luis"][-1])
notas["Luis"][1] = 7
print(notas["Luis"])`,
      casos: [{}],
      revisar: "Primero va la clave y después el índice: `notas[\"Luis\"][1]`.",
    },
    {
      nivel: "Intermedio", tema: "14.3", titulo: "Índices: mejor nota de cada parcial",
      enunciado: "`notas = {\"Ana\": [8, 9, 7], \"Luis\": [6, 10, 5], \"Marta\": [9, 7, 8]}` guarda tres parciales por estudiante. Crea una lista con la nota mayor de cada parcial, recorriendo las posiciones 0, 1 y 2, sin `max`. Muéstrala.",
      sinUsar: ["max"],
      solucion: `notas = {"Ana": [8, 9, 7], "Luis": [6, 10, 5], "Marta": [9, 7, 8]}
mejores = []
for i in range(3):
    mayor = 0
    for lista in notas.values():
        if lista[i] > mayor:
            mayor = lista[i]
    mejores.append(mayor)
print(mejores)`,
      casos: [{}],
      revisar: "El índice elige el parcial y el recorrido interno pasa por cada estudiante.",
    },
    {
      nivel: "Avanzado", tema: "14.3", titulo: "Índices: posiciones de cada palabra",
      enunciado: "Pide una frase. Crea un diccionario cuya clave sea cada palabra, en minúsculas, y cuyo valor sea la lista de posiciones donde aparece dentro de la frase. Usa `range(len(palabras))`. Muestra el diccionario.",
      solucion: `palabras = input("Frase: ").lower().split()
posiciones = {}
for i in range(len(palabras)):
    palabra = palabras[i]
    if palabra not in posiciones:
        posiciones[palabra] = []
    posiciones[palabra].append(i)
print(posiciones)`,
      casos: [{ entradas: ["el perro y el gato y el loro"] }, { entradas: ["Hola hola"] }],
      revisar: "Se crea la lista la primera vez que aparece la palabra y después solo se agregan posiciones.",
    },
    ...PRACTICA[4],
  ],
};
