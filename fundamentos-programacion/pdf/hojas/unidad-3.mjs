import { PRACTICA } from "../nuevos/practica.mjs";
// Hoja de ejercicios de la Unidad 3. Las funciones ya pueden usar condicionales y bucles de la Unidad 2.
export const HOJA = {
  unidad: 3,
  titulo: "Funciones",
  colores: ["#5b21b6", "#a21caf"],
  prohibir: ["comprehension", "break", "continue", "pass", "externas", "anidada", "dict"],
  indicacion: "Puedes usar condicionales y bucles de la Unidad 2. Toda función recibe sus datos por parámetro y no usa variables externas.",
  referencia: [
    ["Funciones", ["def nombre(a, b=1):", "return valor", "return a, b", "x, y = f()", "f(b=2, a=1)"]],
    ["Booleanas", ["==", "!=", ">=", "<=", "and", "or", "not", "x in lista"]],
    ["Cadenas", ["c.strip()", "c.lower()", "c.upper()", "c.replace(a, b)", "c.split(sep)", "c.count(x)", "c[ini:fin]", "len(c)"]],
    ["Listas y números", ["sum(l)", "max(l)", "min(l)", "len(l)", "round(x, n)", "int(x)", "float(x)", "str(x)"]],
  ],
  ejercicios: [
    {
      nivel: "Fácil", tema: "12.2", titulo: "Saludar",
      enunciado: "Implementa la función `saludar(nombre)` que retorna el texto `Hola, ` seguido del nombre. La función no debe imprimir nada.",
      solucion: `def saludar(nombre):
    return f"Hola, {nombre}"`,
      llamadas: `mensaje = saludar("Ana")
print(mensaje)
print(saludar("Luis").upper())`,
      revisar: "Que use `return` y no `print`: la segunda llamada solo funciona si la función devuelve el texto.",
    },
    {
      nivel: "Fácil", tema: "12.2", titulo: "Área y perímetro",
      enunciado: "Implementa `area_rectangulo(base, altura)` y `perimetro_rectangulo(base, altura)`. Cada una retorna su resultado.",
      solucion: `def area_rectangulo(base, altura):
    return base * altura

def perimetro_rectangulo(base, altura):
    return 2 * (base + altura)`,
      llamadas: `print(area_rectangulo(4, 3))
print(perimetro_rectangulo(4, 3))`,
      revisar: "Que cada función haga una sola cosa y que los parámetros tengan nombres descriptivos.",
    },
    {
      nivel: "Fácil", tema: "12.3", titulo: "Precio con descuento",
      enunciado: "Implementa `precio_final(precio, descuento=0.1)` que retorna el precio con el descuento aplicado, redondeado a dos decimales. Si no se indica el descuento, es del 10 %.",
      solucion: `def precio_final(precio, descuento=0.1):
    return round(precio * (1 - descuento), 2)`,
      llamadas: `print(precio_final(50))
print(precio_final(50, 0.25))
print(precio_final(descuento=0.5, precio=19.99))`,
      revisar: "Que el parámetro con valor por defecto vaya al final. La última llamada comprueba el uso de argumentos con nombre.",
    },
    {
      nivel: "Fácil", tema: "12.6", titulo: "Función booleana",
      enunciado: "Implementa `aprobo(nota, minima=6)` que retorna `True` si la nota alcanza la mínima, y `False` en caso contrario. No uses `if`.",
      solucion: `def aprobo(nota, minima=6):
    return nota >= minima`,
      llamadas: `print(aprobo(7.5))
print(aprobo(5))
print(aprobo(6.5, 7))`,
      revisar: "Una comparación ya produce un booleano: no hace falta un `if` para devolverlo.",
    },
    {
      nivel: "Intermedio", tema: "12.4", titulo: "Resumen de notas",
      enunciado: "Implementa `resumen(notas)` que recibe una lista de números y retorna tres valores: la menor nota, la mayor y el promedio redondeado a dos decimales.",
      solucion: `def resumen(notas):
    promedio = round(sum(notas) / len(notas), 2)
    return min(notas), max(notas), promedio`,
      llamadas: `menor, mayor, promedio = resumen([7, 9.5, 6, 8])
print(menor, mayor, promedio)
print(resumen([10, 8]))`,
      revisar: "La segunda llamada muestra que los valores múltiples llegan como una tupla.",
    },
    {
      nivel: "Intermedio", tema: "12.4", titulo: "Separar un registro",
      enunciado: "Implementa `separar_registro(registro)` que recibe un texto con el formato `nombre;nota` y retorna el nombre en mayúsculas y la nota como número decimal.",
      solucion: `def separar_registro(registro):
    partes = registro.split(";")
    return partes[0].upper(), float(partes[1])`,
      llamadas: `nombre, nota = separar_registro("ana torres;8.5")
print(nombre, nota + 1)`,
      revisar: "Que la nota se convierta dentro de la función: sumar 1 a un texto da error.",
    },
    {
      nivel: "Intermedio", tema: "12.2", titulo: "¿Qué imprime?",
      enunciado: "Sin ejecutarlo, escribe lo que imprime este programa. Fíjate en qué función retorna un valor y cuál solo imprime.",
      traza: true,
      solucion: `def doble_impreso(numero):
    print(numero * 2)

def doble_retornado(numero):
    return numero * 2

a = doble_impreso(3)
b = doble_retornado(3)
print(a, b)
print(doble_retornado(b) + 1)`,
      revisar: "Una función sin `return` devuelve `None`. Por eso `a` vale `None`, y el 6 de `doble_impreso` aparece antes de la línea con `a` y `b`.",
    },
    {
      nivel: "Intermedio", tema: "12.5", titulo: "Quitar una variable externa",
      enunciado: "Este programa funciona, pero `calcular_total` depende de una variable externa. Reescríbelo para que todo llegue por parámetro y la salida siga siendo la misma.",
      refactor: true,
      dado: `tasa = 0.15

def calcular_total(subtotal):
    return subtotal + subtotal * tasa

print(calcular_total(100))
print(calcular_total(200))`,
      solucion: `def calcular_total(subtotal, tasa):
    return subtotal + subtotal * tasa

tasa_actual = 0.15
print(calcular_total(100, tasa_actual))
print(calcular_total(200, tasa_actual))`,
      revisar: "Con el parámetro, la función se puede probar sola y con cualquier tasa. El valor es solo un ejemplo.",
    },
    {
      nivel: "Intermedio", tema: "12.7", titulo: "Revisar código de una IA",
      enunciado: "Una IA generó esta función y dice que «funciona para cualquier cuenta». Encuentra una llamada con la que falle, explica por qué y anota qué le pedirías a la IA para mejorarla.",
      pregunta: true,
      dado: `def dividir_cuenta(total, personas):
    return round(total / personas, 2)

print(dividir_cuenta(30, 4))
print(dividir_cuenta(30, 0))`,
      dadoFalla: true,
      revisar: "`dividir_cuenta(30, 0)` da `ZeroDivisionError`. Debe explicar el caso y pedir que se defina qué hacer cuando no hay personas. Aún no se ha visto `if`, así que aquí basta con detectar el problema.",
    },
    {
      nivel: "Avanzado", tema: "12.4", titulo: "Separar una fecha",
      enunciado: "Implementa `separar_fecha(fecha)` que recibe un texto `año-mes-día` y retorna los tres valores como enteros. Implementa también `fecha_latina(fecha)` que reutiliza la anterior y retorna el texto `día/mes/año`.",
      solucion: `def separar_fecha(fecha):
    partes = fecha.split("-")
    return int(partes[0]), int(partes[1]), int(partes[2])

def fecha_latina(fecha):
    anio, mes, dia = separar_fecha(fecha)
    return f"{dia}/{mes}/{anio}"`,
      llamadas: `print(separar_fecha("2026-03-27"))
print(fecha_latina("2026-03-27"))`,
      revisar: "Que `fecha_latina` llame a `separar_fecha` en lugar de repetir el código. Llamar a otra función propia no cuenta como variable externa.",
    },
    {
      nivel: "Avanzado", tema: "12.4", titulo: "Factura en partes",
      enunciado: "Implementa `subtotal(precio, cantidad)`, `con_impuesto(valor, tasa=0.15)` y `factura(precio, cantidad, tasa=0.15)`. La última reutiliza las dos primeras y retorna el subtotal y el total, ambos redondeados a dos decimales.",
      solucion: `def subtotal(precio, cantidad):
    return precio * cantidad

def con_impuesto(valor, tasa=0.15):
    return valor * (1 + tasa)

def factura(precio, cantidad, tasa=0.15):
    base = subtotal(precio, cantidad)
    return round(base, 2), round(con_impuesto(base, tasa), 2)`,
      llamadas: `print(factura(10.5, 3))
print(factura(10.5, 3, 0))`,
      revisar: "Que `tasa` se pase de una función a otra: si `factura` no la entrega a `con_impuesto`, la segunda llamada da un resultado incorrecto.",
    },
    {
      nivel: "Avanzado", tema: "12.4", titulo: "Generar un usuario",
      enunciado: "Implementa `iniciales(nombre_completo)` que retorna las iniciales de un nombre de cuatro palabras, y `usuario(nombre_completo, anio)` que retorna esas iniciales en minúsculas seguidas de los dos últimos dígitos del año. El año llega como entero.",
      solucion: `def iniciales(nombre_completo):
    partes = nombre_completo.split()
    return partes[0][0] + partes[1][0] + partes[2][0] + partes[3][0]

def usuario(nombre_completo, anio):
    return iniciales(nombre_completo).lower() + str(anio)[-2:]`,
      llamadas: `print(iniciales("Maria Fernanda Lopez Vera"))
print(usuario("Maria Fernanda Lopez Vera", 2008))`,
      revisar: "Que convierta el año a texto antes de cortarlo.",
    },
    {
      nivel: "Avanzado", tema: "12.7", titulo: "Corregir un programa",
      enunciado: "Este programa tiene cinco errores. Reescríbelo corregido para que muestre `8.0` y luego `8.0 True`. Explica cada corrección.",
      depurar: true,
      dado: `def promedio(a, b=0, c):
    total = a + b + c
    return total / 3

def aprobo(nota, minima=6)
    print(nota >= minima)

resultado = promedio(7, 8, 9)
print(Resultado)
estado = aprobo(resultado)
print(resultado, estado())`,
      solucion: `def promedio(a, b, c):
    total = a + b + c
    return total / 3

def aprobo(nota, minima=6):
    return nota >= minima

resultado = promedio(7, 8, 9)
print(resultado)
estado = aprobo(resultado)
print(resultado, estado)`,
      esperada: "8.0\n8.0 True\n",
      revisar: "Errores: valor por defecto antes de un parámetro obligatorio, faltan los dos puntos, `print` en lugar de `return`, `Resultado` con mayúscula y `estado()` llamado como función.",
    },
    {
      nivel: "Fácil", tema: "12.4", titulo: "Índices: primero y último",
      enunciado: "Escribe la función `extremos(lista)`, que devuelve el primer y el último elemento de una lista, en ese orden. Prueba con `[4, 8, 15]` y con `[\"a\"]`, y muestra lo que devuelve cada llamada.",
      solucion: `def extremos(lista):
    return lista[0], lista[-1]

print(extremos([4, 8, 15]))
print(extremos(["a"]))`,
      casos: [{}],
      revisar: "`-1` funciona con cualquier largo. No hace falta calcular `len(lista) - 1`.",
    },
    {
      nivel: "Intermedio", tema: "12.4", titulo: "Índices: buscar una posición",
      enunciado: "Escribe `posicion_de(lista, valor)`, que devuelve la primera posición donde está `valor` o `-1` si no está. Hazlo recorriendo por índice, sin `index` ni `find`. Prueba con `[5, 3, 8, 3]` buscando `3` y `9`.",
      sinUsar: ["index", "find"],
      solucion: `def posicion_de(lista, valor):
    encontrada = -1
    i = 0
    while i < len(lista) and encontrada == -1:
        if lista[i] == valor:
            encontrada = i
        i += 1
    return encontrada

print(posicion_de([5, 3, 8, 3], 3))
print(posicion_de([5, 3, 8, 3], 9))`,
      casos: [{}],
      revisar: "La condición revisa `i < len(lista)` antes de leer `lista[i]`, y el bucle termina al encontrarlo sin usar `break`.",
    },
    {
      nivel: "Intermedio", tema: "12.4", titulo: "Índices: mayor y menor con posición",
      enunciado: "Escribe `resumen(notas)`, que devuelve la posición de la nota mayor y la de la nota menor, sin `max`, `min` ni `index`. Si hay empate, vale la primera. Guarda el resultado en dos variables y muéstralas con `notas = [7, 10, 4, 10, 4]`.",
      sinUsar: ["max", "min", "index"],
      solucion: `def resumen(notas):
    mayor = 0
    menor = 0
    for i in range(1, len(notas)):
        if notas[i] > notas[mayor]:
            mayor = i
        if notas[i] < notas[menor]:
            menor = i
    return mayor, menor

notas = [7, 10, 4, 10, 4]
pos_mayor, pos_menor = resumen(notas)
print(pos_mayor, pos_menor)`,
      casos: [{}],
      revisar: "Guardar posiciones en lugar de valores permite saber dónde está cada nota y también cuánto vale.",
    },
    {
      nivel: "Avanzado", tema: "12.4", titulo: "Índices: rotar a la derecha",
      enunciado: "Escribe `rotar(lista, k)`, que devuelve una lista nueva con los elementos movidos `k` posiciones a la derecha; los que se salen vuelven al inicio. `k` puede ser mayor que el largo. Hazlo calculando cada posición con `%`, sin rebanadas. Prueba con `[1, 2, 3, 4, 5]` y `k` igual a 2 y a 7.",
      solucion: `def rotar(lista, k):
    nueva = []
    for i in range(len(lista)):
        nueva.append(lista[(i - k) % len(lista)])
    return nueva

print(rotar([1, 2, 3, 4, 5], 2))
print(rotar([1, 2, 3, 4, 5], 7))`,
      casos: [{}],
      revisar: "`%` mantiene el índice dentro de la lista. La función no modifica la lista original.",
    },
    ...PRACTICA[3],
  ],
};
