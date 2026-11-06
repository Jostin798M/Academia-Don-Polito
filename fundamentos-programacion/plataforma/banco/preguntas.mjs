// Banco de preguntas de borrador, para revisar antes de usarlas en un examen real.
// `generar.mjs` ejecuta cada `codigoDado` y falla si la respuesta marcada no coincide con la salida real.
const op = (correcta, ...resto) => [{ texto: correcta, correcta: true }, ...resto.map((texto) => ({ texto }))];
const PROHIBIDO = ["break", "continue", "pass", "externas", "anidada", "dict_anidado"];

const PREGUNTAS = [
  { unidad: 1, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'print("25" + "5")', opciones: op("255", "30", "25 5", "Da un error"), verificar: true, comentarioIncorrecto: "Son textos: `+` los une." },
  { unidad: 1, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: "print(int(7.9))", opciones: op("7", "8", "7.9", "Da un error"), verificar: true, comentarioIncorrecto: "`int()` recorta los decimales, no redondea." },
  { unidad: 1, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'materia = "Python"\nprint(materia[1:4])', opciones: op("yth", "Pyt", "ytho", "Pyth"), verificar: true, comentarioIncorrecto: "El final de un corte no se incluye." },
  { unidad: 1, tipo: "multiple", enunciado: "¿Cuáles de estas operaciones cambian la lista original?", opciones: [{ texto: "lista.append(5)", correcta: true }, { texto: "lista.pop()", correcta: true }, { texto: "len(lista)" }, { texto: "sum(lista)" }] },
  { unidad: 1, tipo: "vf", enunciado: "`correo.lower()` cambia el contenido de la variable `correo` aunque no se guarde el resultado.", correcta: false, comentarioIncorrecto: "Los métodos de texto devuelven una cadena nueva." },
  { unidad: 1, tipo: "numerica", enunciado: "¿Qué número imprime este programa?", codigoDado: "notas = [7, 9, 6]\nprint(len(notas) + notas[-1])", valor: 9, verificar: true },
  { unidad: 1, tipo: "corta", enunciado: "¿Qué función convierte el texto `\"25\"` en el número entero 25? Escribe solo su nombre.", aceptadas: ["int", "int()"] },
  { unidad: 1, tipo: "emparejar", enunciado: "Empareja cada valor con su tipo.", pares: [{ izq: "5", der: "int" }, { izq: "5.0", der: "float" }, { izq: '"5"', der: "str" }, { izq: "True", der: "bool" }], distractores: ["list"] },
  { unidad: 2, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: "def multiplicar(a, b=2):\n    return a * b\n\nprint(multiplicar(3))", opciones: op("6", "3", "32", "Da un error"), verificar: true },
  { unidad: 2, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'def saludar():\n    print("hola")\n\nr = saludar()\nprint(r)', opciones: op("hola\nNone", "hola\nhola", "None", "hola"), verificar: true, comentarioIncorrecto: "Una función sin `return` devuelve `None`." },
  { unidad: 2, tipo: "vf", enunciado: "Según las reglas del curso, una función puede usar variables definidas fuera de ella si es más cómodo.", correcta: false },
  { unidad: 3, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: "total = 0\nfor i in range(1, 4):\n    total = total + i\nprint(total)", opciones: op("6", "10", "3", "4"), verificar: true, comentarioIncorrecto: "`range(1, 4)` produce 1, 2 y 3." },
  { unidad: 3, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: "i = 0\nwhile i < 3:\n    i = i + 2\nprint(i)", opciones: op("4", "3", "2", "Es un bucle infinito"), verificar: true },
  { unidad: 3, tipo: "multiple", enunciado: "¿Qué instrucciones no se deben usar según las reglas del curso?", opciones: [{ texto: "break", correcta: true }, { texto: "continue", correcta: true }, { texto: "pass", correcta: true }, { texto: "elif" }, { texto: "return" }] },
  { unidad: 4, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'd = {"a": 1}\nd["a"] = d.get("a", 0) + 1\nprint(d.get("b", 5) + d["a"])', opciones: op("7", "6", "2", "Da un error"), verificar: true },
  { unidad: 5, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'import pandas as pd\n\ndf = pd.DataFrame({"n": [1, 2, 3]})\nprint(len(df[df["n"] > 1]))', opciones: op("2", "3", "1", "Da un error"), verificar: true },
  {
    unidad: 1, tipo: "codigo",
    enunciado: "Lee por teclado un registro con el formato `nombre;nota`. Muestra el nombre en mayúsculas y, en otra línea, la nota con un punto adicional y un decimal. No uses `if` ni bucles.",
    prohibir: [...PROHIBIDO, "if", "for", "while", "def"],
    solucion: 'registro = input("Registro: ")\npartes = registro.split(";")\nprint(partes[0].upper())\nprint(f"{float(partes[1]) + 1:.1f}")',
    casos: [{ entradas: ["ana;8.5"] }, { entradas: ["Luis Paz;7"] }, { entradas: ["eva;0"] }],
  },
  {
    unidad: 3, tipo: "codigo",
    enunciado: "Implementa la función `contar_mayores(numeros, limite)` que retorna cuántos números de la lista son mayores que `limite`. Solo debes escribir la función.",
    prohibir: PROHIBIDO,
    solucion: "def contar_mayores(numeros, limite):\n    cantidad = 0\n    for numero in numeros:\n        if numero > limite:\n            cantidad = cantidad + 1\n    return cantidad",
    llamadas: "print(contar_mayores([1, 5, 8, 2], 3))\nprint(contar_mayores([], 3))\nprint(contar_mayores([3, 3], 3))\nprint(contar_mayores([-1, -5], -2))",
    casos: [{}],
  },
  {
    unidad: 4, tipo: "codigo",
    enunciado: "Implementa `contar_palabras(texto)` que recibe un texto sin signos y retorna un diccionario con cuántas veces aparece cada palabra en minúsculas. Solo debes escribir la función.",
    prohibir: PROHIBIDO,
    solucion: "def contar_palabras(texto):\n    conteo = {}\n    for palabra in texto.lower().split():\n        conteo[palabra] = conteo.get(palabra, 0) + 1\n    return conteo",
    llamadas: 'print(contar_palabras("el sol El mar"))\nprint(contar_palabras(""))\nprint(contar_palabras("hola"))',
    casos: [{}],
  },
  { unidad: 2, tipo: "ensayo", enunciado: "Explica con tus palabras la diferencia entre `print` y `return`, con un ejemplo." },
  { unidad: 4, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'notas = {"Ana": 8, "Luis": 6}\nnotas["Eva"] = 9\nprint(len(notas))', opciones: op("3", "2", "6", "Da un error"), verificar: true },
  { unidad: 4, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'd = {"a": 1, "b": 2}\ntotal = 0\nfor clave, valor in d.items():\n    total = total + valor\nprint(total)', opciones: op("3", "ab", "2", "Da un error"), verificar: true },
  { unidad: 4, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'conteo = {}\nfor letra in "oso":\n    conteo[letra] = conteo.get(letra, 0) + 1\nprint(conteo["o"])', opciones: op("2", "1", "3", "Da un error"), verificar: true },
  { unidad: 4, tipo: "vf", enunciado: "Acceder con `d[\"clave\"]` a una clave que no existe da `KeyError`, mientras que `d.get(\"clave\")` devuelve `None`.", correcta: true },
  { unidad: 4, tipo: "corta", enunciado: "¿Qué método de un diccionario permite recorrer claves y valores a la vez en un `for`? Escribe solo su nombre.", aceptadas: ["items", "items()", ".items()"] },
  { unidad: 5, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'import pandas as pd\n\ndf = pd.DataFrame({"nota": [8, 5, 9]})\ndf["doble"] = df["nota"] * 2\nprint(df["doble"].sum())', opciones: op("44", "22", "9", "Da un error"), verificar: true },
  { unidad: 5, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'import pandas as pd\n\ndf = pd.DataFrame({"g": ["a", "b", "a"], "v": [1, 2, 3]})\nprint(df.groupby("g")["v"].sum()["a"])', opciones: op("4", "1", "3", "6"), verificar: true },
  { unidad: 5, tipo: "vf", enunciado: "Para combinar dos condiciones en un filtro de Pandas se usa `&`, con cada condición entre paréntesis.", correcta: true },
  {
    unidad: 5, tipo: "codigo",
    enunciado: "Crea un DataFrame con las columnas `producto` (`A`, `B`, `C`) y `precio` (`10`, `25`, `40`). Muestra cuántos productos cuestan más de 20.",
    prohibir: PROHIBIDO,
    solucion: 'import pandas as pd\n\ndf = pd.DataFrame({"producto": ["A", "B", "C"], "precio": [10, 25, 40]})\nprint(len(df[df["precio"] > 20]))',
    casos: [{}],
  },
  { unidad: 1, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: "a = 5\nb = 9\na, b = b, a\nprint(a, b)", opciones: op("9 5", "5 9", "9 9", "Da un error"), verificar: true },
  { unidad: 1, tipo: "vf", enunciado: "En Python, el signo `=` compara dos valores.", correcta: false, comentarioIncorrecto: "`=` guarda un valor; `==` compara." },
  { unidad: 1, tipo: "vf", enunciado: "`input()` devuelve texto aunque el usuario escriba un número.", correcta: true },
  { unidad: 2, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'nota = 9\nif nota >= 6:\n    print("Aprobado")\nelif nota >= 9:\n    print("Excelente")\nelse:\n    print("Reprobado")', opciones: op("Aprobado", "Excelente", "Aprobado\nExcelente", "Reprobado"), verificar: true, comentarioIncorrecto: "`elif` se detiene en la primera condición verdadera." },
  { unidad: 2, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: "edad = 20\nmatricula = False\nprint(not matricula and edad > 30)", opciones: op("False", "True", "None", "Da un error"), verificar: true },
  { unidad: 2, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'x = 0\nprint(x != 0 and 10 / x > 1)', opciones: op("False", "True", "0", "Da un error"), verificar: true, comentarioIncorrecto: "Por cortocircuito, la segunda parte no se evalúa." },
  { unidad: 2, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: 'nota = 5\nprint("Sí" if nota >= 6 else "No")', opciones: op("No", "Sí", "5", "Da un error"), verificar: true },
  { unidad: 1, tipo: "vf", enunciado: "Una tupla se puede modificar con `append`.", correcta: false, comentarioIncorrecto: "Las tuplas son inmutables." },
  { unidad: 2, tipo: "vf", enunciado: "Para pedir datos hasta que el usuario escriba `FIN`, lo natural es usar `while`.", correcta: true },
  { unidad: 2, tipo: "multiple", enunciado: "¿En qué casos es natural usar `for`?", opciones: [{ texto: "Recorrer una lista completa", correcta: true }, { texto: "Repetir una acción 10 veces", correcta: true }, { texto: "Pedir una contraseña hasta que sea correcta" }, { texto: "Repetir hasta que el usuario elija salir" }] },
  { unidad: 5, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: "import numpy as np\n\na = np.array([1, 2, 3])\nprint(a * 2)", opciones: op("[2 4 6]", "[1, 2, 3, 1, 2, 3]", "[1 2 3 1 2 3]", "Da un error"), verificar: true },
  { unidad: 5, tipo: "opcion", enunciado: "¿Qué imprime este programa?", codigoDado: "import numpy as np\n\nm = np.array([[1, 2], [3, 4]])\nprint(m.sum(axis=0))", opciones: op("[4 6]", "[3 7]", "10", "Da un error"), verificar: true, comentarioIncorrecto: "`axis=0` resume cada columna." },
];

// Tema de cada pregunta, en el mismo orden. La unidad se corrige aquí: las de funciones son de la Unidad 3 y las de bucles, de la 2.
const TEMAS = [1, 3, 4, 8, 4, 8, 3, 1, 12, 12, 12, 10, 11, 11, 13, 16, 5, 12, 14, 12, 13, 14, 14, 13, 14, 16, 16, 16, 16, 2, 2, 5, 6, 6, 7, 7, 8, 9, 9, 15, 15];
const UNIDAD_DE_TEMA = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2, 7: 2, 8: 1, 9: 2, 10: 2, 11: 2, 12: 3, 13: 4, 14: 4, 15: 5, 16: 5 };
if (TEMAS.length !== PREGUNTAS.length) throw new Error(`Hay ${PREGUNTAS.length} preguntas y ${TEMAS.length} temas`);
export const BANCO = PREGUNTAS.map((q, i) => ({ ...q, tema: TEMAS[i], unidad: UNIDAD_DE_TEMA[TEMAS[i]] }));
