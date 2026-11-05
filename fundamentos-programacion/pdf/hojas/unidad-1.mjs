// Hoja de ejercicios de la Unidad 1. Ejercicios originales, al estilo de las evaluaciones del curso.
// `casos` son las ejecuciones: la primera se muestra como ejemplo y todas deben terminar sin error.
// `traza`: el estudiante predice la salida. `depurar`: `dado` debe fallar y `solucion` corrige el código.

export const HOJA = {
  unidad: 1,
  titulo: "Variables y Tipos de Datos",
  colores: ["#123a8f", "#0e7490"],
  prohibir: ["def", "if", "for", "while", "comprehension", "break", "continue", "pass"],
  indicacion: "Resuelve sin `if`, sin bucles y sin funciones propias: se ven en las siguientes unidades. Todos los problemas se pueden resolver con lo visto en la Unidad 1.",
  referencia: [
    ["Conversión", ["int(x)", "float(x)", "str(x)", "bool(x)", "type(x)", "input(mensaje)"]],
    ["Cadenas", ["c.strip()", "c.lower()", "c.upper()", "c.replace(a, b)", "c.split(sep)", "sep.join(lista)", "c.count(x)", "c[i]", "c[ini:fin]", "len(c)"]],
    ["Listas", ["l.append(x)", "l.remove(x)", "l.pop()", "l.pop(i)", "l.insert(i, x)", "l[i] = x", "l.index(x)", "l.count(x)", "x in l", "l[i]", "l[ini:fin]", "len(l)", "sum(l)", "max(l)", "min(l)"]],
    ["random", ["seed(n)", "randint(a, b)", "choice(l)", "choices(l, k=n)", "sample(l, n)", "shuffle(l)"]],
    ["f-strings", ['f"{x}"', 'f"{x:.2f}"', 'f"{a + b}"']],
  ],
  ejercicios: [
    {
      nivel: "Fácil", tema: "1.1", titulo: "Ficha de estudiante",
      enunciado: "Crea cuatro variables con estos datos de una estudiante: nombre `Carla`, edad `20`, promedio `8.4` y becada `False`. Muestra cada valor junto a su tipo.",
      solucion: `nombre = "Carla"
edad = 20
promedio = 8.4
becada = False

print(nombre, type(nombre))
print(edad, type(edad))
print(promedio, type(promedio))
print(becada, type(becada))`,
      casos: [{}],
      revisar: "Que `becada` sea un booleano y no el texto \"False\", y que los nombres sean descriptivos.",
    },
    {
      nivel: "Fácil", tema: "1.3 y 1.4", titulo: "Total de una compra",
      enunciado: "Pide por teclado el precio unitario y la cantidad de un producto. Muestra el total y el total con 10 % de descuento, ambos con dos decimales.",
      solucion: `precio = float(input("Precio unitario: "))
cantidad = int(input("Cantidad: "))

total = precio * cantidad
con_descuento = total * 0.9

print(f"Total: {total:.2f}")
print(f"Con 10% de descuento: {con_descuento:.2f}")`,
      casos: [{ entradas: ["3.50", "4"] }, { entradas: ["12.25", "3"] }],
      revisar: "Que convierta ambas entradas. Si no convierte el precio, el error aparece al multiplicar o al dar formato.",
    },
    {
      nivel: "Fácil", tema: "1.5", titulo: "Limpiar un texto",
      enunciado: "A partir de `ciudad = \"   GuAyAqUiL   \"`, quita los espacios de los extremos y pasa el texto a minúsculas. Muestra el texto limpio, su versión en mayúsculas, su longitud, cuántas letras `a` tiene y el texto con cada `a` reemplazada por `4`.",
      solucion: `ciudad = "   GuAyAqUiL   "
limpia = ciudad.strip().lower()

print(limpia)
print(limpia.upper())
print(len(limpia))
print(limpia.count("a"))
print(limpia.replace("a", "4"))`,
      casos: [{}],
      revisar: "Que guarde el resultado de `strip` y `lower`: los métodos no cambian la cadena original.",
    },
    {
      nivel: "Fácil", tema: "1.6", titulo: "Lista de notas",
      enunciado: "Parte de `notas = [7, 9, 6, 10]`. Muestra la primera nota, la última y la cantidad de notas. Luego agrega un `8`, elimina el `6` y muestra la lista resultante y su promedio con un decimal.",
      solucion: `notas = [7, 9, 6, 10]

print(notas[0], notas[-1], len(notas))

notas.append(8)
notas.remove(6)
promedio = sum(notas) / len(notas)

print(notas)
print(f"Promedio: {promedio:.1f}")`,
      casos: [{}],
      revisar: "Que use `notas[-1]` o `len(notas) - 1`, y no una posición escrita a mano que deje de servir si cambia la lista.",
    },
    {
      nivel: "Intermedio", tema: "1.4 y 1.6", titulo: "Cambiar el formato de una fecha",
      enunciado: "Recibes por teclado una fecha con el formato `año-mes-día`. Muéstrala como `día/mes/año` y luego indica qué año será dentro de un año.",
      solucion: `fecha = input("Fecha: ")
partes = fecha.split("-")

print(f"{partes[2]}/{partes[1]}/{partes[0]}")
print("Año siguiente:", int(partes[0]) + 1)`,
      casos: [{ entradas: ["2026-03-27"] }, { entradas: ["2025-12-05"] }],
      revisar: "Que el mes y el día conserven el cero inicial: por eso se muestran como texto y solo se convierte el año.",
    },
    {
      nivel: "Intermedio", tema: "1.3, 1.4 y 1.6", titulo: "Procesar un registro",
      enunciado: "Un sistema entrega cada registro con el formato `nombre;nota;ciudad`. Lee un registro por teclado y muestra una frase con los tres datos, con la nota a un decimal. Después muestra la nota con un punto adicional.",
      solucion: `registro = input("Registro: ")
partes = registro.split(";")

nombre = partes[0]
nota = float(partes[1])
ciudad = partes[2]

print(f"{nombre} vive en {ciudad} y tiene {nota:.1f}")
print(f"Con un punto adicional: {nota + 1:.1f}")`,
      casos: [{ entradas: ["Ana Torres;8.5;Guayaquil"] }, { entradas: ["Luis Paz;7;Quito"] }],
      revisar: "Que convierta la nota antes de sumar y que separe con `;`.",
    },
    {
      nivel: "Intermedio", tema: "1.5 y 1.7", titulo: "Contar una palabra exacta",
      enunciado: "Dada la frase `Cada pythonista aprende Python con calma. Python es simple, y aprender python es útil.`, quita los puntos y las comas, y pásala a minúsculas. Muestra cuántas palabras tiene y cuántas veces aparece exactamente la palabra `python`. La palabra `pythonista` no debe contarse.",
      solucion: `frase = "Cada pythonista aprende Python con calma. Python es simple, y aprender python es útil."

limpia = frase.replace(".", "").replace(",", "").lower()
palabras = limpia.split()

print(len(palabras))
print(palabras.count("python"))`,
      casos: [{}],
      revisar: "`limpia.count(\"python\")` da 4 porque también cuenta `pythonista`. Hay que contar en la lista de palabras.",
    },
    {
      nivel: "Intermedio", tema: "1.5 y 1.6", titulo: "¿Qué imprime?",
      enunciado: "Sin ejecutarlo, escribe lo que imprime este programa. Después compruébalo en tu computadora.",
      traza: true,
      solucion: `dato = "25"
numero = int(dato) + 5
repetido = dato * 2

valores = [numero, repetido]
valores.append(len(repetido))
ultimo = valores.pop()

print(numero, repetido)
print(valores, ultimo)
print(numero / 2, repetido[1:3])`,
      casos: [{}],
      revisar: "Puntos clave: `\"25\" * 2` repite el texto, `/` siempre da un decimal y el final de un corte no se incluye.",
    },
    {
      nivel: "Intermedio", tema: "1.8", titulo: "Sorteo de exposiciones",
      enunciado: "Usa `random.seed(10)` para que el resultado sea reproducible. Con la lista `Ana`, `Luis`, `Marta`, `Pedro` y `Sofía`, haz estas elecciones en este orden: dos personas distintas para exponer; un tema de la lista `listas`, `cadenas` y `f-strings`; y una duración entre 5 y 10 minutos. Muestra todo en una frase.",
      solucion: `import random

random.seed(10)
personas = ["Ana", "Luis", "Marta", "Pedro", "Sofía"]
temas = ["listas", "cadenas", "f-strings"]

elegidas = random.sample(personas, 2)
tema = random.choice(temas)
minutos = random.randint(5, 10)

print(f"{elegidas[0]} y {elegidas[1]} exponen {tema} durante {minutos} minutos")`,
      casos: [{}],
      revisar: "Que use `sample`, no `choices`: `choices` podría elegir dos veces a la misma persona. Si cambia el orden de las llamadas, el resultado será distinto aunque esté bien resuelto.",
    },
    {
      nivel: "Avanzado", tema: "1.3, 1.4 y 1.6", titulo: "Generar un usuario",
      enunciado: "Pide un nombre completo de cuatro palabras en minúsculas y un año de nacimiento. Genera un usuario con la inicial del primer nombre, el primer apellido y los dos últimos dígitos del año.",
      solucion: `nombre_completo = input("Nombre completo: ")
anio = input("Año de nacimiento: ")

partes = nombre_completo.split()
usuario = partes[0][0] + partes[2] + anio[-2:]

print(f"Usuario: {usuario}")`,
      casos: [{ entradas: ["maria fernanda lopez vera", "2008"] }, { entradas: ["luis alberto paz rios", "1999"] }],
      revisar: "Que el año se trabaje como texto: con un entero no se puede usar `[-2:]`.",
    },
    {
      nivel: "Avanzado", tema: "1.3, 1.4 y 1.6", titulo: "Renovar un código de producto",
      enunciado: "Los productos tienen un código `CATEGORIA-serie-año`, por ejemplo `LAP-42-2026`. Lee un código y muestra la categoría en minúsculas, la serie y el año como números, y un código nuevo con la misma categoría, la serie aumentada en 1 y el año siguiente.",
      solucion: `codigo = input("Código: ")
partes = codigo.split("-")

categoria = partes[0]
serie = int(partes[1])
anio = int(partes[2])

print(categoria.lower(), serie, anio)
nuevo = "-".join([categoria, str(serie + 1), str(anio + 1)])
print(f"Código nuevo: {nuevo}")`,
      casos: [{ entradas: ["LAP-42-2026"] }, { entradas: ["MON-7-2025"] }],
      revisar: "Hay dos conversiones: a número para sumar y de vuelta a texto para `join`, que solo acepta cadenas.",
    },
    {
      nivel: "Avanzado", tema: "1.3 y 1.6", titulo: "Mover elementos al inicio",
      enunciado: "Lee un entero `k` mayor que 0 y menor que el tamaño de `valores = [10, 20, 30, 40, 50]`. Crea una lista nueva con los últimos `k` elementos al inicio, sin cambiar la original, usando cortes. Muestra ambas listas.",
      solucion: `valores = [10, 20, 30, 40, 50]
k = int(input("k: "))

nueva = valores[-k:] + valores[:-k]

print(nueva)
print(valores)`,
      casos: [{ entradas: ["2"] }, { entradas: ["4"] }],
      revisar: "`valores[-k:]` toma el final y `valores[:-k]` el resto. Verifica con más de un valor de `k`.",
    },
    {
      nivel: "Avanzado", tema: "Toda la unidad", titulo: "Corregir un programa",
      enunciado: "Este programa tiene cinco errores. Reescríbelo corregido para que muestre `Total: 37.50`, luego `10` y luego `Hola ANA`. Explica cada corrección. Cuidado: no todos los errores hacen que Python se detenga.",
      depurar: true,
      dado: `precio = "12.5"
cantidad = 3
total = precio * Cantidad
print(f"Total: {total:.2f}")

notas = [8, 9, 7]
notas.append[10]
print(notas[4])

nombre = "ana"
nombre.upper()
print(f"Hola {nombre}")`,
      solucion: `precio = float("12.5")
cantidad = 3
total = precio * cantidad
print(f"Total: {total:.2f}")

notas = [8, 9, 7]
notas.append(10)
print(notas[3])

nombre = "ana"
nombre = nombre.upper()
print(f"Hola {nombre}")`,
      casos: [{}],
      esperada: "Total: 37.50\n10\nHola ANA\n",
      revisar: "Errores: `precio` es texto, `Cantidad` con mayúscula, `append` con corchetes, índice 4 fuera de rango y `upper()` sin guardar. El último no da error: solo se ve en la salida.",
    },
    {
      nivel: "Fácil", tema: "1.5", titulo: "Índices: posiciones de una palabra",
      enunciado: "Pide una palabra por teclado. Muestra, cada uno en su línea: la primera letra, la última (con índice negativo), la penúltima, la letra del centro (posición `len(palabra) // 2`) y la palabra al revés.",
      solucion: `palabra = input("Palabra: ")
print(palabra[0])
print(palabra[-1])
print(palabra[-2])
print(palabra[len(palabra) // 2])
print(palabra[::-1])`,
      casos: [{ entradas: ["programa"] }, { entradas: ["espol"] }],
      revisar: "Que use `-1` y `-2` en lugar de contar a mano, y `//` porque un índice debe ser entero.",
    },
    {
      nivel: "Fácil", tema: "1.6", titulo: "Índices: leer y cambiar una lista",
      enunciado: "A partir de `notas = [7, 9, 6, 10, 8]`: muestra la primera y la última nota; cambia la segunda nota por `5` y la última por `9`; muestra la lista resultante y la suma de las notas de las posiciones 1, 2 y 3 usando una rebanada.",
      solucion: `notas = [7, 9, 6, 10, 8]
print(notas[0], notas[-1])
notas[1] = 5
notas[-1] = 9
print(notas)
print(sum(notas[1:4]))`,
      casos: [{}],
      revisar: "La segunda nota está en la posición 1. En `notas[1:4]` el 4 no se incluye.",
    },
    {
      nivel: "Intermedio", tema: "1.6", titulo: "Índices: intercambiar posiciones",
      enunciado: "Pide por teclado una lista de nombres separados por comas y dos posiciones `a` y `b`. Intercambia los elementos de esas posiciones y muestra la lista resultante unida con ` - `. Las posiciones siempre existen.",
      solucion: `nombres = input("Nombres: ").split(",")
a = int(input("Posición a: "))
b = int(input("Posición b: "))
guardado = nombres[a]
nombres[a] = nombres[b]
nombres[b] = guardado
print(" - ".join(nombres))`,
      casos: [{ entradas: ["Ana,Luis,Marta,Pedro", "0", "3"] }, { entradas: ["Ana,Luis,Marta", "1", "2"] }],
      revisar: "Que convierta las posiciones a `int`. Sin la variable auxiliar se pierde uno de los dos valores.",
    },
    {
      nivel: "Intermedio", tema: "1.5", titulo: "Índices: partes de una cédula",
      enunciado: "Pide un número de cédula de 10 dígitos. Con índices y rebanadas muestra: `Provincia:` con los dos primeros dígitos, `Tercer dígito:`, `Secuencia:` con los dígitos de las posiciones 3 a 8, y `Verificador:` con el último. Usa rebanadas, no `split`.",
      solucion: `cedula = input("Cédula: ")
print(f"Provincia: {cedula[:2]}")
print(f"Tercer dígito: {cedula[2]}")
print(f"Secuencia: {cedula[3:9]}")
print(f"Verificador: {cedula[-1]}")`,
      casos: [{ entradas: ["0912345678"] }, { entradas: ["1718293045"] }],
      revisar: "El tercer dígito está en la posición 2. Para llegar hasta la posición 8, la rebanada termina en 9.",
    },
    {
      nivel: "Avanzado", tema: "1.5 y 1.6", titulo: "Índices: rebanadas con salto",
      enunciado: "A partir de `dias = [\"lun\", \"mar\", \"mie\", \"jue\", \"vie\", \"sab\", \"dom\"]`, muestra con rebanadas: los días en posición par, los días en posición impar, los tres últimos, la lista al revés y, por último, una lista con el fin de semana seguido de los tres primeros días.",
      solucion: `dias = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"]
print(dias[::2])
print(dias[1::2])
print(dias[-3:])
print(dias[::-1])
print(dias[-2:] + dias[:3])`,
      casos: [{}],
      revisar: "Una rebanada crea otra lista, por eso se pueden sumar. `dias` no cambia en ningún momento.",
    },
    {
      nivel: "Avanzado", tema: "1.5 y 1.6", titulo: "Índices: ¿qué imprime?",
      enunciado: "Sin ejecutarlo, escribe lo que imprime este programa. Sigue con cuidado qué posición ocupa cada elemento después de cada cambio.",
      traza: true,
      solucion: `datos = [10, 20, 30, 40, 50]
datos[1] = datos[-1] + 1
datos.pop(2)
print(datos, datos[2])
palabra = "fundamentos"
print(palabra[3:7], palabra[-3:], palabra[1:8:3])
datos.insert(1, len(palabra))
print(datos[:2], datos[-2:])`,
      casos: [{}],
      revisar: "Después de `pop(2)`, los elementos siguientes se recorren una posición hacia la izquierda.",
    },
  ],
};
