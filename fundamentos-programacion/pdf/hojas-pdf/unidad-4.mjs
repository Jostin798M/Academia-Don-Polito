import { HOJAS_NUEVAS } from "../nuevos/hojas.mjs";
// Hoja de la Unidad 4: diccionarios de un nivel en problemas de varios pasos.
export const INDICACION = "Reto de la Unidad 4. Usa diccionarios de un solo nivel; como máximo, una lista simple como valor. No uses `break`, `continue` ni `pass`. Estos ejercicios no están en la plataforma.";
export const EJERCICIOS = [
  {
    nivel: "Intermedio", tema: "13.3", titulo: "Actualizar un inventario",
    enunciado: "Implementa `vender(inventario, ventas)`. `inventario` va de producto a unidades, y `ventas` es una lista de textos `producto:cantidad`. Descuenta lo vendido solo si alcanza. Retorna un diccionario nuevo y la lista de ventas que no se pudieron hacer. No cambies el original.",
    solucion: `def vender(inventario, ventas):
    nuevo = dict(inventario)
    rechazadas = []
    for venta in ventas:
        partes = venta.split(":")
        producto = partes[0]
        cantidad = int(partes[1])
        if nuevo.get(producto, 0) >= cantidad:
            nuevo[producto] = nuevo[producto] - cantidad
        else:
            rechazadas.append(venta)
    return nuevo, rechazadas`,
    llamadas: `base = {"pan": 5, "leche": 2}
print(vender(base, ["pan:3", "leche:5", "queso:1", "pan:2"]))
print(base)`,
    revisar: "`dict(inventario)` evita cambiar el original, y `.get` cubre el producto que no existe.",
  },
  {
    nivel: "Intermedio", tema: "14.4", titulo: "Promedios por estudiante",
    enunciado: "Implementa `promedios(registros)`. `registros` es una lista de textos `nombre:nota`, y un estudiante puede aparecer varias veces. Retorna un diccionario de nombre a promedio redondeado a dos decimales.",
    solucion: `def promedios(registros):
    notas = {}
    for registro in registros:
        partes = registro.split(":")
        if partes[0] not in notas:
            notas[partes[0]] = []
        notas[partes[0]].append(float(partes[1]))
    resultado = {}
    for nombre, lista in notas.items():
        resultado[nombre] = round(sum(lista) / len(lista), 2)
    return resultado`,
    llamadas: `print(promedios(["Ana:8", "Luis:6", "Ana:9.5", "Luis:7", "Eva:10"]))`,
    revisar: "Dos etapas: agrupar en listas y luego calcular. Es el patrón de muchos problemas de datos.",
  },
  {
    nivel: "Intermedio", tema: "14.2", titulo: "Palabra más repetida",
    enunciado: "Implementa `mas_repetida(texto)`, que retorna la palabra más frecuente, sin distinguir mayúsculas. Si hay empate, gana la primera en orden alfabético. No uses `max`.",
    sinUsar: ["max"],
    solucion: `def mas_repetida(texto):
    conteo = {}
    for palabra in texto.lower().split():
        conteo[palabra] = conteo.get(palabra, 0) + 1
    mejor = ""
    mayor = 0
    for palabra, cantidad in conteo.items():
        if cantidad > mayor or (cantidad == mayor and palabra < mejor):
            mejor = palabra
            mayor = cantidad
    return mejor`,
    llamadas: `print(mas_repetida("el Sol y el mar"))
print(mas_repetida("uno dos dos uno"))
print(mas_repetida(""))`,
    revisar: "Las cadenas se comparan en orden alfabético con `<`: así se resuelve el empate.",
  },
  {
    nivel: "Intermedio", tema: "14.4", titulo: "Grupos de anagramas",
    enunciado: "Implementa `anagramas(palabras)`, que agrupa las palabras formadas por las mismas letras. La clave es la palabra con sus letras ordenadas, y el valor, una lista con las palabras en el orden original.",
    solucion: `def anagramas(palabras):
    grupos = {}
    for palabra in palabras:
        clave = "".join(sorted(palabra))
        if clave not in grupos:
            grupos[clave] = []
        grupos[clave].append(palabra)
    return grupos`,
    llamadas: `print(anagramas(["amor", "roma", "sol", "mora", "los"]))`,
    revisar: "La clave es lo que tienen en común: `sorted` da la lista de letras y `join` la vuelve texto.",
  },
  {
    nivel: "Avanzado", tema: "14.5", titulo: "Combinar dos carritos",
    enunciado: "Implementa `combinar(a, b)`, que recibe dos diccionarios de producto a cantidad y retorna uno nuevo con las cantidades sumadas. Luego implementa `solo_en_uno(a, b)`, que retorna la lista de productos que están en un solo carrito, en orden alfabético.",
    solucion: `def combinar(a, b):
    total = dict(a)
    for producto, cantidad in b.items():
        total[producto] = total.get(producto, 0) + cantidad
    return total

def solo_en_uno(a, b):
    resultado = []
    for producto in combinar(a, b):
        if (producto in a) != (producto in b):
            resultado.append(producto)
    return sorted(resultado)`,
    llamadas: `x = {"pan": 1, "sal": 2}
y = {"sal": 3, "té": 1}
print(combinar(x, y))
print(solo_en_uno(x, y))
print(x)`,
    revisar: "`!=` entre dos booleanos indica que solo uno es verdadero.",
  },
  {
    nivel: "Avanzado", tema: "14.5", titulo: "Mejores de la clase",
    enunciado: "Implementa `mejores(notas, n)`, que recibe un diccionario de nombre a nota y retorna una lista con los `n` nombres de mejor nota, de mayor a menor. En un empate, primero el nombre que va antes en el alfabeto. No cambies el original y no uses `sorted` ni `max`.",
    sinUsar: ["sorted", "max"],
    solucion: `def mejores(notas, n):
    pendientes = dict(notas)
    resultado = []
    while len(resultado) < n and len(pendientes) > 0:
        elegido = ""
        mayor = -1
        for nombre, nota in pendientes.items():
            if nota > mayor or (nota == mayor and nombre < elegido):
                elegido = nombre
                mayor = nota
        resultado.append(elegido)
        del pendientes[elegido]
    return resultado`,
    llamadas: `datos = {"Ana": 8, "Luis": 9, "Eva": 8, "Pedro": 5}
print(mejores(datos, 3))
print(mejores(datos, 9))
print(len(datos))`,
    revisar: "En cada vuelta se elige el mejor y se elimina de la copia. Pedir más de los que hay no debe fallar.",
  },
  {
    nivel: "Avanzado", tema: "14.2", titulo: "Saldar cuentas",
    enunciado: "Implementa `saldos(pagos)`. `pagos` es una lista de textos `ana>luis:20`, que significa que Ana le pagó 20 a Luis. Retorna un diccionario con el saldo de cada persona: lo que recibió menos lo que pagó.",
    solucion: `def saldos(pagos):
    saldo = {}
    for pago in pagos:
        partes = pago.split(":")
        monto = int(partes[1])
        personas = partes[0].split(">")
        saldo[personas[0]] = saldo.get(personas[0], 0) - monto
        saldo[personas[1]] = saldo.get(personas[1], 0) + monto
    return saldo`,
    llamadas: `print(saldos(["ana>luis:20", "luis>eva:5", "eva>ana:10"]))
print(saldos([]))`,
    revisar: "La suma de todos los saldos siempre es 0: es una buena forma de comprobar el resultado.",
  },
  {
    nivel: "Avanzado", tema: "14.6", titulo: "Materias en común",
    enunciado: "Implementa `por_materia(inscritos)`. `inscritos` va de estudiante a su lista de materias. Retorna un diccionario invertido, de materia a lista de estudiantes, y luego `compartidas(inscritos)`, que usa la primera y retorna las materias con dos o más estudiantes.",
    solucion: `def por_materia(inscritos):
    materias = {}
    for estudiante, lista in inscritos.items():
        for materia in lista:
            if materia not in materias:
                materias[materia] = []
            materias[materia].append(estudiante)
    return materias

def compartidas(inscritos):
    resultado = []
    for materia, estudiantes in por_materia(inscritos).items():
        if len(estudiantes) >= 2:
            resultado.append(materia)
    return resultado`,
    llamadas: `datos = {"Ana": ["Python", "Física"], "Luis": ["Python"], "Eva": ["Física", "Cálculo"]}
print(por_materia(datos))
print(compartidas(datos))`,
    revisar: "Es invertir un diccionario cuando los valores son listas: un elemento por cada vuelta del `for` interno.",
  },
  {
    nivel: "Avanzado", tema: "13.3 y 14.2", titulo: "Reto de índices: ganador por ronda",
    enunciado: "`puntos = {\"Ana\": [3, 7, 5], \"Luis\": [6, 2, 5], \"Marta\": [4, 9, 1]}` guarda los puntos de cada jugador en tres rondas. Crea un diccionario con el número de rondas ganadas por cada jugador. En una ronda con empate, gana el primero del diccionario. Muéstralo.",
    solucion: `puntos = {"Ana": [3, 7, 5], "Luis": [6, 2, 5], "Marta": [4, 9, 1]}
ganadas = {}
for nombre in puntos:
    ganadas[nombre] = 0
for i in range(3):
    mejor = ""
    mayor = -1
    for nombre, lista in puntos.items():
        if lista[i] > mayor:
            mayor = lista[i]
            mejor = nombre
    ganadas[mejor] += 1
print(ganadas)`,
    casos: [{}],
    revisar: "El índice recorre las rondas. Con `>` el primer jugador conserva la ronda cuando hay empate.",
  },
  ...HOJAS_NUEVAS[4],
];
