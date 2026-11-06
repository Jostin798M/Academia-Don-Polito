// Ejercicios de las hojas en PDF para los temas que tenían pocos. Sin NumPy, por decisión del curso.
import { readdirSync, readFileSync } from "node:fs";

// Formato de pdf/retos/tema-NN.txt: «=== Nivel | apartado | Título», el enunciado y las secciones
// «--- sol», «--- dado», «--- llamadas», «--- casos» (una línea por caso; entradas separadas por « | »), «--- rev» y «--- flags».
const EMPLEADOS = `nombre,area,ciudad,sueldo,anios,evaluacion
Ana,Sistemas,Guayaquil,1500,5,9
Luis,Ventas,Quito,900,2,7
Sofia,Sistemas,Quito,1800,8,8
Pedro,Ventas,Guayaquil,1100,4,5
Marta,Finanzas,Cuenca,1300,6,9
Jorge,Finanzas,Guayaquil,950,1,6
Eva,Ventas,Cuenca,1000,3,8
Raul,Sistemas,Guayaquil,1200,2,6
`;
const INICIO_CSV = `import pandas as pd\n\ndf = pd.read_csv("empleados.csv")\n`;
const CARPETA = new URL("../retos/", import.meta.url);

function leerRetos(archivo) {
  return readFileSync(new URL(archivo, CARPETA), "utf8").split(/^=== /m).slice(1).map((bloque) => {
    const [cabecera, ...resto] = bloque.split("\n");
    const [nivel, tema, titulo] = cabecera.split(" | ").map((x) => x.trim());
    const partes = resto.join("\n").split(/^--- (\w+)\n/m);
    const e = { nivel, tema, titulo, enunciado: partes[0].trim().replace(/\n/g, " ") };
    const seccion = {};
    for (let i = 1; i < partes.length; i += 2) seccion[partes[i]] = partes[i + 1].replace(/^\n+|\s+$/g, "");
    if (seccion.dado) e.dado = seccion.dado;
    if (seccion.llamadas) e.llamadas = seccion.llamadas;
    if (seccion.sol) e.solucion = seccion.sol;
    e.revisar = seccion.rev;
    e.casos = seccion.casos ? seccion.casos.split("\n").map((l) => ({ entradas: l.split(" | ") })) : [{}];
    for (const f of (seccion.flags ?? "").split(/\s+/).filter(Boolean)) {
      if (f.startsWith("permitir=")) e.permitir = f.slice(9).split(",");
      else if (f === "csv") {
        e.archivos = { "empleados.csv": EMPLEADOS };
        e.solucion = INICIO_CSV + e.solucion;
      } else e[f] = true;
    }
    if (!e.revisar || !e.titulo) throw new Error(`Reto incompleto en ${archivo}: ${cabecera}`);
    return e;
  });
}
const temario = JSON.parse(readFileSync(new URL("../../fuente/temario.json", import.meta.url), "utf8")).temas;
const retosDeOrigen = (origen) => readdirSync(CARPETA).filter((f) => temario.find((t) => t.n === Number(f.slice(5, 7)))?.origen === origen).flatMap(leerRetos);

export const HOJAS_NUEVAS = {
  1: [
    { nivel: "Intermedio", tema: "1.2", titulo: "Cambio en monedas", enunciado: "Sin crear variables, para 287 centavos muestra uno por línea: cuántas monedas de 50 caben, los centavos que sobran, y cuántas de 10 caben en lo que sobra.",
      solucion: `print(287 // 50)\nprint(287 % 50)\nprint(287 % 50 // 10)`, casos: [{}], revisar: "Que encadene `%` y `//` respetando el orden de las operaciones." },
    { nivel: "Avanzado", tema: "1.4", titulo: "Predice cada resultado", enunciado: "Sin ejecutarlo, escribe lo que imprime este programa.", traza: true,
      solucion: `print(2 + 3 * 4)\nprint(-7 // 2)\nprint("7" * 2)\nprint(bool("False"))\nprint(True + 1.5)`, revisar: "Prioridad, `//` con negativos, repetir texto, texto no vacío y bool con float." },
    { nivel: "Intermedio", tema: "2.2", titulo: "Rotar tres variables", enunciado: "Crea `a = 1`, `b = 2` y `c = 3`. En una sola línea, haz que `a` tome el valor de `b`, `b` el de `c` y `c` el de `a`. Muéstralas separadas por comas con `sep`.",
      solucion: `a = 1\nb = 2\nc = 3\na, b, c = b, c, a\nprint(a, b, c, sep=",")`, casos: [{}], revisar: "Que use asignación múltiple, sin variable auxiliar." },
    { nivel: "Avanzado", tema: "2.3", titulo: "Corrige la ficha", enunciado: "Este programa falla. Corrígelo para que muestre la edad del próximo año.", depurar: true,
      dado: `edad = "19"\nedad += 1\nprint(edad)`, solucion: `edad = 19\nedad += 1\nprint(edad)`, casos: [{}], revisar: "El valor era texto: no se puede sumar un entero." },
    { nivel: "Avanzado", tema: "3.2", titulo: "Promedio con formato", enunciado: "Crea tres notas como textos: `\"7.5\"`, `\"8\"` y `\"9.25\"`. Muestra `Promedio: 8.25`, calculado y con dos decimales.",
      solucion: `n1 = "7.5"\nn2 = "8"\nn3 = "9.25"\npromedio = (float(n1) + float(n2) + float(n3)) / 3\nprint(f"Promedio: {promedio:.2f}")`, casos: [{}], revisar: "Que convierta con `float` y use paréntesis." },
    { nivel: "Avanzado", tema: "4.3", titulo: "Palabra del medio", enunciado: "Crea `texto = \"programar\"`. Muestra su letra central y, en otra línea, el texto sin la primera ni la última letra, en mayúsculas.",
      solucion: `texto = "programar"\nprint(texto[len(texto) // 2])\nprint(texto[1:-1].upper())`, casos: [{}], revisar: "Que calcule el centro con `//`." },
    { nivel: "Intermedio", tema: "5.1", titulo: "Saludo limpio", enunciado: "Pide un nombre, que puede llegar con espacios y en cualquier forma, y una edad. Muestra `Hola, Ana. El próximo año tendrás 20.`.",
      solucion: `nombre = input("Nombre: ").strip().capitalize()\nedad = int(input("Edad: "))\nprint(f"Hola, {nombre}. El próximo año tendrás {edad + 1}.")`, casos: [{ entradas: ["  aNA ", "19"] }, { entradas: ["luis", "30"] }], revisar: "Que limpie al recibir y convierta la edad." },
    { nivel: "Avanzado", tema: "5.2", titulo: "Duración de una película", enunciado: "Pide una duración con el formato `h:mm`. Muéstrala en minutos y luego el texto `Termina con X minutos de la última hora`, con la parte de minutos.",
      solucion: `duracion = input("Duración: ")\npartes = duracion.split(":")\nprint(int(partes[0]) * 60 + int(partes[1]))\nprint(f"Termina con {int(partes[1])} minutos de la última hora")`, casos: [{ entradas: ["2:15"] }, { entradas: ["1:05"] }], revisar: "Que separe con `split` y convierta cada parte." },
  ],
  2: [
    { nivel: "Intermedio", tema: "7.2", titulo: "Correo válido", enunciado: "Pide un correo. Quita los espacios y pásalo a minúsculas. Si termina en `espol.edu.ec` y contiene una sola `@`, muestra `Válido`; si no, `No válido`.",
      solucion: `correo = input("Correo: ").strip().lower()\nif correo.endswith("espol.edu.ec") and correo.count("@") == 1:\n    print("Válido")\nelse:\n    print("No válido")`, casos: [{ entradas: [" ANA@espol.edu.ec "] }, { entradas: ["ana@gmail.com"] }, { entradas: ["a@@espol.edu.ec"] }], revisar: "Que normalice antes de comparar." },
    { nivel: "Avanzado", tema: "7.4", titulo: "Calculadora con match", enunciado: "Pide dos números y una operación (`+`, `-`, `/`). Usa `match`. Si es `/` y el divisor es 0, muestra `No se puede`. Con otra operación, `No existe`. Muestra el resultado con un decimal.",
      solucion: `a = float(input("A: "))\nb = float(input("B: "))\nop = input("Operación: ")\nmatch op:\n    case "+":\n        print(f"{a + b:.1f}")\n    case "-":\n        print(f"{a - b:.1f}")\n    case "/":\n        if b == 0:\n            print("No se puede")\n        else:\n            print(f"{a / b:.1f}")\n    case _:\n        print("No existe")`, casos: [{ entradas: ["6", "4", "+"] }, { entradas: ["6", "0", "/"] }, { entradas: ["6", "4", "%"] }], revisar: "Que el `if` dentro del `case` proteja la división." },
    { nivel: "Intermedio", tema: "9.2", titulo: "Primer múltiplo", enunciado: "Pide una lista de números separados por comas y un divisor. Muestra la posición del primer múltiplo del divisor, o `-1` si no hay. Detente al encontrarlo, sin `break`.",
      solucion: `numeros = input("Números: ").split(",")\ndivisor = int(input("Divisor: "))\ni = 0\nwhile i < len(numeros) and int(numeros[i]) % divisor != 0:\n    i += 1\nif i < len(numeros):\n    print(i)\nelse:\n    print(-1)`, casos: [{ entradas: ["7,9,12,15", "3"] }, { entradas: ["7,11", "5"] }], revisar: "Que el índice se compruebe antes de usarlo." },
    { nivel: "Avanzado", tema: "9.3", titulo: "Elige y justifica", enunciado: "Pide un número `n`. Muestra la suma de 1 a `n` con el bucle que corresponda y, después, cuántas veces hay que dividir `n` entre 2 (división entera) para llegar a 0, con el otro bucle.",
      solucion: `n = int(input("n: "))\nsuma = 0\nfor i in range(1, n + 1):\n    suma += i\nprint(suma)\nveces = 0\nwhile n > 0:\n    n = n // 2\n    veces += 1\nprint(veces)`, casos: [{ entradas: ["5"] }, { entradas: ["16"] }], exige: ["for", "while"], revisar: "`for` si se sabe cuántas vueltas son; `while` si depende de una condición." },
  ],
  3: [
  ],
  4: [
    { nivel: "Avanzado", tema: "13.4", titulo: "Unir dos listas de precios", enunciado: "Crea `productos = [\"pan\", \"leche\"]` y `precios = [1, 2]`. Forma un diccionario con `zip`. Haz una copia, cambia en ella `pan` a 5 y muestra ambos para ver que el original no cambió.",
      solucion: `productos = ["pan", "leche"]\nprecios = [1, 2]\noriginal = dict(zip(productos, precios))\ncopia = dict(original)\ncopia["pan"] = 5\nprint(original)\nprint(copia)`, casos: [{}], revisar: "Que copie con `dict()` y no con `=`." },
  ],
  5: [
  ],
};
for (const origen of [1, 2, 3, 4, 5]) HOJAS_NUEVAS[origen].push(...retosDeOrigen(origen));
