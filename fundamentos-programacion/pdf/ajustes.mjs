// Adaptación de cada unidad para el estudiante. Las páginas de `paginas/` están escritas para el profesor.
// Cada cambio exige que el texto original exista exactamente una vez: si la fuente cambia, la guía falla
// en lugar de salir con frases para el profesor.

export const UNIDADES = {
  1: {
    colores: ["#123a8f", "#0e7490"],
    quitar: [
      "**Nota de secuencia:** todavía no se han visto condicionales, bucles ni funciones, así que los ejemplos son lineales. Cada concepto se usa solo después de explicarlo.",
    ],
    cambiar: [
      [
        "**Error frecuente:** nombres como `x` o `dato1`. Comparar en clase `a = b * c` con `total = precio_unitario * cantidad`.",
        "**Error frecuente:** usar nombres como `x` o `dato1`. Compara `a = b * c` con `total = precio_unitario * cantidad`: el segundo se entiende sin más explicación.",
      ],
      [
        "Lectura desde teclado, para mostrar en vivo:",
        "Para leer un número desde el teclado, se convierte lo que devuelve `input()`. Pruébalo en tu computadora, porque aquí no hay salida fija:",
      ],
      [
        "`seed` fija la secuencia para que un ejemplo dé siempre lo mismo, útil para corregir ejercicios.",
        "`seed` fija la secuencia para que un ejemplo dé siempre lo mismo, útil para comprobar resultados.",
      ],
      ["**Diferencias que suelen preguntar:**", "**Diferencias que conviene recordar:**"],
      [
        "**Actividad integradora:** a partir de `\"  juan perez  \"`, generar el correo `juan.perez@espol.edu.ec` y mostrarlo en una frase con f-string.",
        "**Reto integrador:** a partir de `\"  juan perez  \"`, genera el correo `juan.perez@espol.edu.ec` y muéstralo en una frase con f-string.",
      ],
    ],
  },
  3: {
    colores: ["#5b21b6", "#a21caf"],
    quitar: [
      "**Nota de secuencia:** ya se conocen las condicionales y los bucles de la Unidad 2, así que las funciones pueden usarlos. Una función da nombre a lo que antes eran varias líneas sueltas.",
    ],
    cambiar: [
      ["**Prompt de la web para este momento:**", "**Prueba este prompt:**"],
      [
        "hacer que el estudiante crea que entendió sin haberlo hecho.",
        "hacerte creer que entendiste sin haberlo hecho.",
      ],
      ["**Regla práctica para el aula:**", "**Regla práctica:**"],
      [
        "**Actividad:** los estudiantes piden la misma función con el prompt vago y con el claro, comparan los resultados y buscan un caso en el que falle.",
        "**Practica:** pide la misma función con el prompt vago y con el claro, compara los resultados y busca un caso en el que falle.",
      ],
    ],
  },
  2: {
    colores: ["#92400e", "#b91c1c"],
    quitar: [],
    cambiar: [
      ["se acepta solo si el estudiante entiende cómo funciona.", "se acepta solo si entiendes cómo funciona."],
      [
        "**Forma de comprobarlo en una evaluación:** pedir que reescriba su comprehension como un `for` normal. Si no puede, aún no la entiende.",
        "**Compruébalo:** reescribe tu comprehension como un `for` normal. Si no puedes, aún no la entiendes.",
      ],
      [
        "En clase, el mismo programa con el teclado:",
        "El mismo programa, leyendo del teclado. Pruébalo en tu computadora, porque aquí no hay salida fija:",
      ],
    ],
  },
  4: {
    colores: ["#065f46", "#0f766e"],
    quitar: [],
    cambiar: [
      [
        "**Actividad:** contar cuántas veces aparece cada letra en el nombre del estudiante.",
        "**Practica:** cuenta cuántas veces aparece cada letra en tu nombre.",
      ],
    ],
  },
  5: {
    colores: ["#0f172a", "#1d4ed8"],
    // Por ahora la guía va sin NumPy: los temas siguientes se renumeran.
    quitarSecciones: ["5.1 Introducción a NumPy", "5.2 Operaciones con vectores"],
    quitar: ["- Operar con vectores sin escribir bucles.\n"],
    cambiar: [
      [
        "analizar datos con NumPy y Pandas: cargar,",
        "analizar datos con Pandas: cargar,",
      ],
      [
        "**Preparación:** en Google Colab ya están instaladas. En una instalación local, se instalan con `pip install numpy pandas`.",
        "**Preparación:** en Google Colab, Pandas ya está instalado. En una instalación local, se instala con `pip install pandas`.",
      ],
      ["import pandas as pd\nimport numpy as np\n\nnotas = pd.Series", "import pandas as pd\n\nnotas = pd.Series"],
      ["print(df)\n\ndesde_arreglo = pd.Series(np.array([1.5, 2.5]))\nprint(desde_arreglo)\n", "print(df)\n"],
      ["1   Luis     9\n0    1.5\n1    2.5\ndtype: float64\n", "1   Luis     9\n"],
      [
        "**Actividad integradora:** con un CSV de la clase, responder a tres preguntas: ¿cuál es el promedio por carrera?, ¿cuántos aprobaron?, ¿quiénes son los tres mejores?",
        "**Practica:** crea un CSV con nombre, carrera y nota, y responde a tres preguntas: ¿cuál es el promedio por carrera?, ¿cuántos aprobaron?, ¿quiénes son los tres mejores?",
      ],
    ],
  },
};
