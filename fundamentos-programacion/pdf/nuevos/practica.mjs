import { leerCarpeta } from "./formato.mjs";

// Ejercicios de práctica para los temas que tenían poco o nada. Van al final de cada unidad: los códigos existentes no cambian.
export const PRACTICA = {
  1: [
    { nivel: "Fácil", tema: "1.2", titulo: "Operaciones sin variables", enunciado: "Sin crear variables, muestra en una línea cada una: la división entera de 17 entre 5, su residuo, 2 elevado a 5 y la división normal de 7 entre 2.",
      solucion: `print(17 // 5)\nprint(17 % 5)\nprint(2 ** 5)\nprint(7 / 2)`, casos: [{}], revisar: "Que distinga `/`, `//` y `%`, y use `**` para la potencia." },
    { nivel: "Fácil", tema: "1.1", titulo: "Reconocer tipos con type", enunciado: "Sin crear variables, muestra con `type()` el tipo de estos valores, uno por línea: `3`, `3.0`, `\"3\"` y `True`.",
      solucion: `print(type(3))\nprint(type(3.0))\nprint(type("3"))\nprint(type(True))`, casos: [{}], revisar: "Que note que `3.0` es float y `\"3\"` es texto." },
    { nivel: "Intermedio", tema: "1.4", titulo: "¿Qué tipo resulta?", enunciado: "Sin ejecutarlo, escribe lo que imprime este programa.", traza: true,
      solucion: `print(type(5 + 2.5))\nprint("ab" * 2)\nprint(True + True)\nprint(10 / 5)`, revisar: "Mezclar int y float da float, `*` repite texto, True vale 1 y `/` siempre da float." },
    { nivel: "Fácil", tema: "2.2", titulo: "Actualizar un saldo", enunciado: "Crea `saldo` con 100. Súmale 50, réstale 30 y duplícalo usando operadores abreviados. Muestra el saldo después de cada paso.",
      solucion: `saldo = 100\nsaldo += 50\nprint(saldo)\nsaldo -= 30\nprint(saldo)\nsaldo *= 2\nprint(saldo)`, casos: [{}], revisar: "Que use `+=`, `-=` y `*=`, sin escribir los resultados a mano." },
    { nivel: "Intermedio", tema: "2.2", titulo: "Intercambiar en una línea", enunciado: "Crea `primero` con `\"Ana\"` y `segundo` con `\"Luis\"`. Intercámbialos en una sola línea y muéstralos separados por ` - ` usando `sep`.",
      solucion: `primero = "Ana"\nsegundo = "Luis"\nprimero, segundo = segundo, primero\nprint(primero, segundo, sep=" - ")`, casos: [{}], revisar: "Que use asignación múltiple y el parámetro `sep`." },
    { nivel: "Fácil", tema: "3.1", titulo: "Convertir antes de operar", enunciado: "Crea `edad = \"19\"` y `precio = \"2.50\"` como textos. Muestra la edad más 1, el precio por 2 y el número 10 unido al texto `\"5\"`, cada uno en su línea.",
      solucion: `edad = "19"\nprecio = "2.50"\nprint(int(edad) + 1)\nprint(float(precio) * 2)\nprint(str(10) + "5")`, casos: [{}], revisar: "Que elija `int`, `float` o `str` según lo que necesita." },
    { nivel: "Fácil", tema: "3.1", titulo: "Recortar o redondear", enunciado: "Crea `nota = 7.86`. Muestra, uno por línea: la nota recortada con `int()`, redondeada al entero y redondeada a un decimal.",
      solucion: `nota = 7.86\nprint(int(nota))\nprint(round(nota))\nprint(round(nota, 1))`, casos: [{}], revisar: "Que vea que `int()` recorta y `round()` redondea." },
    { nivel: "Intermedio", tema: "3.2", titulo: "Etiqueta de precio", enunciado: "Crea `producto = \"Cuaderno\"`, `precio = 3.5` y `cantidad = 4`. Con una f-string, muestra `Cuaderno x 4: $14.00`, con el total a dos decimales.",
      solucion: `producto = "Cuaderno"\nprecio = 3.5\ncantidad = 4\nprint(f"{producto} x {cantidad}: \${precio * cantidad:.2f}")`, casos: [{}], revisar: "Que calcule dentro de la f-string y use `:.2f`." },
    { nivel: "Fácil", tema: "4.3", titulo: "Partes de una palabra", enunciado: "Crea `palabra = \"Programacion\"`. Muestra, uno por línea: la primera letra, la última con índice negativo, las cuatro primeras y la palabra al revés.",
      solucion: `palabra = "Programacion"\nprint(palabra[0])\nprint(palabra[-1])\nprint(palabra[:4])\nprint(palabra[::-1])`, casos: [{}], revisar: "Que use índices negativos y una rebanada con paso -1." },
    { nivel: "Intermedio", tema: "4.3", titulo: "Preguntar sobre un código", enunciado: "Crea `codigo = \"A123\"`. Muestra `True` o `False`, uno por línea: si todo el código son dígitos, si lo son los caracteres desde el segundo y si empieza con `A`.",
      solucion: `codigo = "A123"\nprint(codigo.isdigit())\nprint(codigo[1:].isdigit())\nprint(codigo.startswith("A"))`, casos: [{}], revisar: "Que los métodos `is…` respondan con un booleano, sin usar `if`." },
  ],
  2: [
    { nivel: "Fácil", tema: "6.2", titulo: "Aprobar con asistencia", enunciado: "Pide la nota y el porcentaje de asistencia. Muestra `Aprobado` si la nota es de al menos 6 y la asistencia de al menos 70; si no, `Reprobado`.",
      solucion: `nota = float(input("Nota: "))\nasistencia = int(input("Asistencia: "))\nif nota >= 6 and asistencia >= 70:\n    print("Aprobado")\nelse:\n    print("Reprobado")`, casos: [{ entradas: ["7", "80"] }, { entradas: ["7", "50"] }, { entradas: ["5", "90"] }], revisar: "Que combine las condiciones con `and`." },
    { nivel: "Intermedio", tema: "6.3", titulo: "Descuento por compra", enunciado: "Pide el total de una compra. Si es de 100 o más, el descuento es de 20 %; si es de 50 o más, de 10 %; si no, no hay. Muestra el total a pagar con dos decimales.",
      solucion: `total = float(input("Total: "))\nif total >= 100:\n    total = total * 0.8\nelif total >= 50:\n    total = total * 0.9\nprint(f"{total:.2f}")`, casos: [{ entradas: ["120"] }, { entradas: ["60"] }, { entradas: ["20"] }], revisar: "Que el orden de las condiciones vaya de mayor a menor." },
    { nivel: "Intermedio", tema: "7.2", titulo: "Dividir con cuidado", enunciado: "Pide dos textos. Si ambos son dígitos y el segundo no es cero, muestra la división con dos decimales. Si no, muestra `Datos no válidos`.",
      solucion: `a = input("Dividendo: ")\nb = input("Divisor: ")\nif a.isdigit() and b.isdigit() and int(b) != 0:\n    print(f"{int(a) / int(b):.2f}")\nelse:\n    print("Datos no válidos")`, casos: [{ entradas: ["7", "2"] }, { entradas: ["7", "0"] }, { entradas: ["siete", "2"] }, { entradas: ["7", "x"] }], revisar: "Que el orden aproveche el cortocircuito: `int(b)` solo se evalúa si `b` son dígitos." },
    { nivel: "Fácil", tema: "7.4", titulo: "Nombre del día con match", enunciado: "Pide un número. Con `match`, muestra `Lunes` para 1, `Martes` para 2, `Miércoles` para 3 y `Otro día` para cualquier otro valor.",
      solucion: `numero = int(input("Número: "))\nmatch numero:\n    case 1:\n        print("Lunes")\n    case 2:\n        print("Martes")\n    case 3:\n        print("Miércoles")\n    case _:\n        print("Otro día")`, casos: [{ entradas: ["1"] }, { entradas: ["3"] }, { entradas: ["9"] }], revisar: "Que use `case _` para los demás valores." },
    { nivel: "Fácil", tema: "9.2", titulo: "Contar con los dos bucles", enunciado: "Muestra los números del 1 al 4 con `for`, y después otra vez con `while`.",
      solucion: `for numero in range(1, 5):\n    print(numero)\n\nnumero = 1\nwhile numero <= 4:\n    print(numero)\n    numero += 1`, casos: [{}], exige: ["for", "while"], revisar: "Que el `while` inicialice, compare y actualice." },
    { nivel: "Intermedio", tema: "9.3", titulo: "Años hasta duplicar", enunciado: "Pide un capital. Cada año crece 10 %. Muestra cuántos años tarda en llegar al doble. Elige el bucle adecuado.",
      solucion: `capital = float(input("Capital: "))\nmeta = capital * 2\nanios = 0\nwhile capital < meta:\n    capital = capital * 1.1\n    anios += 1\nprint(anios)`, casos: [{ entradas: ["100"] }, { entradas: ["2500"] }], revisar: "`while` encaja porque no se sabe cuántas vueltas son." },
  ],
  3: [],
  4: [
    { nivel: "Intermedio", tema: "13.4", titulo: "Agenda desde el teclado", enunciado: "Pide dos veces un nombre y un teléfono. Guárdalos en un diccionario y muéstralo. Después muestra el teléfono de `Ana` o `Sin registro` si no está, usando `get`.",
      solucion: `agenda = {}\nnombre = input("Nombre: ")\nagenda[nombre] = input("Teléfono: ")\nnombre = input("Nombre: ")\nagenda[nombre] = input("Teléfono: ")\nprint(agenda)\nprint(agenda.get("Ana", "Sin registro"))`, casos: [{ entradas: ["Ana", "0991", "Luis", "0992"] }, { entradas: ["Eva", "0993", "Luis", "0992"] }], revisar: "Que agregue con `agenda[nombre]` y consulte con `get`." },
  ],
  5: [
    { nivel: "Fácil", tema: "15.1", titulo: "Estadísticas de un arreglo", permitir: ["numpy", "anidada"], enunciado: "Crea un arreglo con las notas `7, 9, 6, 8`. Muestra, uno por línea, su promedio, su máximo y la posición del máximo.",
      solucion: `import numpy as np\n\nnotas = np.array([7, 9, 6, 8])\nprint(notas.mean())\nprint(notas.max())\nprint(notas.argmax())`, casos: [{}], revisar: "Que use las funciones de NumPy y no un bucle." },
    { nivel: "Intermedio", tema: "15.2", titulo: "Filtrar temperaturas", permitir: ["numpy", "anidada"], enunciado: "Crea un arreglo con `28, 31, 25, 33, 30`. Muestra los valores mayores que 29 y, en otra línea, todos los valores convertidos a Fahrenheit (`c * 9 / 5 + 32`).",
      solucion: `import numpy as np\n\ntemperaturas = np.array([28, 31, 25, 33, 30])\nprint(temperaturas[temperaturas > 29])\nprint(temperaturas * 9 / 5 + 32)`, casos: [{}], revisar: "Que filtre con una condición y opere elemento a elemento." },
    { nivel: "Avanzado", tema: "15.4", titulo: "Resumen por filas y columnas", permitir: ["numpy", "anidada"], enunciado: "Crea una matriz con las filas `[10, 20, 30]` y `[5, 15, 25]`. Muestra, uno por línea: la suma de cada columna, la suma de cada fila y el valor de la fila 1, columna 2.",
      solucion: `import numpy as np\n\nmatriz = np.array([[10, 20, 30], [5, 15, 25]])\nprint(matriz.sum(axis=0))\nprint(matriz.sum(axis=1))\nprint(matriz[1, 2])`, casos: [{}], revisar: "`axis=0` resume columnas y `axis=1`, filas." },
  ],
};
// Más práctica de clase: se ofrece en Ejercicios sin ser obligatoria en la Ruta. Los marcados «diapositiva» van solo en las diapositivas.
for (const origen of [1, 2, 3, 4, 5]) PRACTICA[origen].push(...leerCarpeta("clase", origen).filter((e) => !e.diapositiva).map((e) => ({ ...e, masPractica: true })));
