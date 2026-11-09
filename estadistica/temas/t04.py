"""Tema 4 · Probabilidad."""
from math import comb, perm

from lib import PROB, Tema, fmt, op

TEMA = t = Tema(4, "Probabilidad")

t.apartado("4.1", "Espacio muestral y eventos", ["Experimento aleatorio", "Espacio muestral", "Unión, intersección y complemento"])
t.apartado("4.2", "Técnicas de conteo", ["Regla de multiplicación", "Permutaciones", "Combinaciones"])
t.apartado("4.3", "Cálculo de probabilidades", ["Definición clásica", "Regla de la suma", "Complemento"])
t.apartado("4.4", "Condicional e independencia", ["P(B|A)", "Tablas de contingencia", "Independencia"])
t.apartado("4.5", "Probabilidad total y Bayes", ["Partición", "Probabilidad total", "Teorema de Bayes"])

t.formulas("Reglas", ["$P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$", "$P(A^c) = 1 - P(A)$", "$P(B|A) = P(A\\cap B)/P(A)$"])
t.formulas("Conteo", ["${}_nP_r = n!/(n-r)!$", "$\\binom{n}{r} = \\frac{n!}{r!(n-r)!}$"])
t.formulas("Bayes", ["$P(A) = \\sum P(B_i)P(A|B_i)$", "$P(B_r|A) = \\frac{P(B_r)P(A|B_r)}{\\sum P(B_i)P(A|B_i)}$"])

# ---------------- 4.1 ----------------
t.numerica("Fácil", "4.1", "Tamaño del espacio muestral",
    "Se lanza un dado y una moneda. Después, por separado, se lanzan tres monedas.",
    [("a) Número de resultados de dado y moneda", 12, 0), ("b) Número de resultados de tres monedas", 8, 0), ("c) En tres monedas, resultados con exactamente dos caras", 3, 0)],
    solucion="a) $6 \\times 2 = 12$. b) $2^3 = 8$. c) $\\{CCS, CSC, SCC\\}$: 3.")

t.opcion("Fácil", "4.1", "Excluyentes",
    "Se elige un estudiante al azar. ¿Qué par de eventos es mutuamente excluyente?",
    ["«Tiene 18 años» y «tiene 21 años»", "«Es de Ingeniería» y «trabaja»", "«Aprobó Cálculo» y «aprobó Física»", "«Es mujer» y «tiene beca»"], 0,
    solucion="Una persona no puede tener 18 y 21 años a la vez: no pueden ocurrir juntos. Los demás pares pueden ocurrir simultáneamente.")

# ---------------- 4.2 ----------------
t.numerica("Fácil", "4.2", "Cuenta las formas",
    "Resuelve cada conteo.",
    [("a) Placas con 3 letras (de 26) y 4 dígitos", 26**3 * 10**4, 0),
     ("b) Formas de elegir presidente, vicepresidente y secretario de un grupo de 12", perm(12, 3), 0),
     ("c) Formas de elegir un comité de 4 personas de un grupo de 12", comb(12, 4), 0)],
    solucion=f"a) $26^3 \\cdot 10^4 = {26**3*10**4:,}$. b) Importa el orden: ${{}}_{{12}}P_3 = 12\\cdot 11\\cdot 10 = {perm(12,3)}$. c) No importa: $\\binom{{12}}{{4}} = {comb(12,4)}$.".replace(",", " "))

t.opcion("Fácil", "4.2", "¿Orden o no?",
    "De 20 canciones, un DJ elige 5 para tocarlas en un orden determinado. El número de formas se calcula con:",
    ["${}_{20}P_5$, porque importa el orden", "$\\binom{20}{5}$, porque no importa el orden", "$20^5$", "$5!$"], 0,
    solucion="Tocar las mismas 5 canciones en otro orden es una lista distinta: es una permutación, ${}_{20}P_5 = 1\\,860\\,480$.")

# ---------------- 4.3 ----------------
p1 = comb(5, 2) * comb(10, 1) / comb(15, 3)
t.numerica("Intermedio", "4.3", "Selección de un jurado",
    "Un jurado de 3 personas se elige al azar entre 5 docentes y 10 estudiantes.",
    [("a) Probabilidad de que haya exactamente 2 docentes", p1, PROB),
     ("b) Probabilidad de que no haya docentes", comb(10, 3) / comb(15, 3), PROB),
     ("c) Probabilidad de que haya al menos un docente", 1 - comb(10, 3) / comb(15, 3), PROB)],
    solucion=f"$n(\\Omega) = \\binom{{15}}{{3}} = {comb(15,3)}$. a) $\\binom{{5}}{{2}}\\binom{{10}}{{1}}/{comb(15,3)} = {comb(5,2)*10}/{comb(15,3)} = {fmt(p1)}$. b) $\\binom{{10}}{{3}}/{comb(15,3)} = {fmt(comb(10,3)/comb(15,3))}$. c) Complemento: ${fmt(1 - comb(10,3)/comb(15,3))}$.")

t.numerica("Fácil", "4.3", "Regla de la suma",
    "En una ciudad, el 45 % de los hogares tiene internet fijo, el 80 % tiene plan de datos móviles y el 38 % tiene ambos.",
    [("a) $P$(internet fijo o datos móviles)", 0.45 + 0.80 - 0.38, PROB), ("b) $P$(ninguno de los dos)", 1 - (0.45 + 0.80 - 0.38), PROB), ("c) $P$(solo internet fijo)", 0.45 - 0.38, PROB)],
    solucion="a) $0{,}45 + 0{,}80 - 0{,}38 = 0{,}87$. b) $1 - 0{,}87 = 0{,}13$. c) $0{,}45 - 0{,}38 = 0{,}07$.")

# ---------------- 4.4 ----------------
t.numerica("Intermedio", "4.4", "Actividad física y deporte",
    "El 70 % de los estudiantes hace actividad física al menos tres veces por semana ($F$), el 50 % participa en deportes organizados ($D$) y el 40 % hace ambas cosas.",
    [("a) $P(D \\mid F)$", 0.4 / 0.7, PROB), ("b) $P(F \\mid D)$", 0.4 / 0.5, PROB), ("c) $P(F)\\,P(D)$, para revisar independencia", 0.35, PROB)],
    solucion=f"a) $0{{,}}40/0{{,}}70 = {fmt(0.4/0.7)}$. b) $0{{,}}40/0{{,}}50 = 0{{,}}8$. c) $0{{,}}35 \\ne 0{{,}}40 = P(F \\cap D)$: no son independientes.")

tab = [["Turno", "Satisfecho", "No satisfecho"], ["Mañana", 84, 16], ["Tarde", 66, 34], ["Noche", 30, 20]]
t.numerica("Intermedio", "4.4", "Tabla de satisfacción",
    "Encuesta a 250 clientes de un supermercado según el turno en que compran:",
    [("a) $P$(satisfecho)", 180 / 250, PROB), ("b) $P$(satisfecho | noche)", 30 / 50, PROB), ("c) $P$(noche | satisfecho)", 30 / 180, PROB), ("d) $P$(tarde y no satisfecho)", 34 / 250, PROB)],
    tabla=tab,
    solucion=f"Totales: mañana 100, tarde 100, noche 50; satisfechos 180. a) $180/250 = 0{{,}}72$. b) $30/50 = 0{{,}}6$. c) $30/180 = {fmt(30/180)}$. d) $34/250 = 0{{,}}136$.")

t.opcion("Intermedio", "4.4", "¿Son independientes?",
    "Con la tabla de satisfacción por turno, ¿«comprar en la mañana» y «estar satisfecho» son independientes?",
    ["No: $P$(satisfecho | mañana) = 0,84 es distinta de $P$(satisfecho) = 0,72", "Sí, porque los dos eventos pueden ocurrir juntos", "Sí: $P$(mañana) = 0,4 y $P$(satisfecho) = 0,72", "No se puede saber sin más datos"], 0,
    tabla=tab,
    solucion="Si fueran independientes, saber que compró en la mañana no cambiaría la probabilidad de estar satisfecho. Pero $84/100 = 0{,}84 \\ne 0{,}72$: los clientes de la mañana están más satisfechos que el promedio.")

pa, pb = 0.6, 0.3
t.numerica("Fácil", "4.4", "Eventos independientes",
    "Dos sistemas de alarma funcionan de forma independiente. El primero detecta un intruso con probabilidad 0,6 y el segundo con probabilidad 0,3.",
    [("a) Probabilidad de que ambos lo detecten", pa * pb, PROB), ("b) Probabilidad de que al menos uno lo detecte", 1 - (1 - pa) * (1 - pb), PROB)],
    solucion=f"a) Independientes: $0{{,}}6 \\times 0{{,}}3 = {fmt(pa*pb)}$. b) $1 - P(\\text{{ninguno}}) = 1 - 0{{,}}4 \\times 0{{,}}7 = {fmt(1 - 0.4*0.7)}$.")

# ---------------- 4.5 ----------------
pr = [0.45, 0.35, 0.20]; pd = [0.04, 0.06, 0.10]
tot = sum(a * b for a, b in zip(pr, pd))
t.numerica("Intermedio", "4.5", "Proveedores de una tienda",
    "Una tienda compra laptops a tres proveedores: A (45 %), B (35 %) y C (20 %). Llegan con fallas el 4 %, 6 % y 10 % de sus equipos, respectivamente.",
    [("a) Probabilidad de que una laptop llegue con fallas", tot, PROB), ("b) Si llegó con fallas, probabilidad de que sea de C", pr[2] * pd[2] / tot, PROB), ("c) Si llegó con fallas, probabilidad de que sea de A", pr[0] * pd[0] / tot, PROB)],
    solucion=f"a) $0{{,}}45(0{{,}}04) + 0{{,}}35(0{{,}}06) + 0{{,}}20(0{{,}}10) = {fmt(tot)}$. b) $0{{,}}020/{fmt(tot)} = {fmt(pr[2]*pd[2]/tot)}$. c) $0{{,}}018/{fmt(tot)} = {fmt(pr[0]*pd[0]/tot)}$.")

prev, sens, esp = 0.02, 0.98, 0.95
pp = prev * sens + (1 - prev) * (1 - esp)
t.numerica("Avanzado", "4.5", "Detector de fraude",
    "El 2 % de las transacciones con tarjeta son fraudulentas. Un sistema marca como sospechosas el 98 % de las fraudulentas y el 5 % de las legítimas.",
    [("a) Probabilidad de que una transacción sea marcada", pp, PROB), ("b) Si fue marcada, probabilidad de que sea fraude", prev * sens / pp, PROB), ("c) Si no fue marcada, probabilidad de que sea fraude", prev * (1 - sens) / (1 - pp), 0.00005)],
    solucion=f"a) $0{{,}}02(0{{,}}98) + 0{{,}}98(0{{,}}05) = {fmt(pp)}$. b) $0{{,}}0196/{fmt(pp)} = {fmt(prev*sens/pp)}$. c) $0{{,}}02(0{{,}}02)/(1 - {fmt(pp)}) = {fmt(prev*(1-sens)/(1-pp), 5)}$.")

t.abierta("Intermedio", "4.5", "Interpreta el resultado de Bayes",
    "En el detector de fraude, solo cerca del 29 % de las transacciones marcadas son realmente fraude. Explica a la gerencia por qué ocurre esto aunque el sistema detecta el 98 % de los fraudes, y qué sugerirías.",
    solucion="El fraude es raro (2 %): aunque el sistema solo marca el 5 % de las legítimas, ese 5 % de un grupo enorme produce más marcas falsas que las verdaderas. Sugerencias: una segunda verificación para las marcadas, o mejorar la especificidad del sistema.")

# ---------------- Tareas ----------------
t.numerica("Intermedio", "4.4", "Tarea: tabla de un estudio de hábitos",
    "En una encuesta a 400 estudiantes, 240 desayunan todos los días; de ellos, 180 aprobaron todas sus materias. De los que no desayunan todos los días, 90 aprobaron todas.",
    [("a) $P$(aprobó todas)", (180 + 90) / 400, PROB), ("b) $P$(aprobó todas | desayuna)", 180 / 240, PROB), ("c) $P$(desayuna | aprobó todas)", 180 / 270, PROB)],
    solucion=f"Aprobaron todas: $180 + 90 = 270$. a) $270/400 = 0{{,}}675$. b) $180/240 = 0{{,}}75$. c) $180/270 = {fmt(180/270)}$.",
    tarea=True)

t.abierta("Intermedio", "4.4", "Tarea: ¿hay relación?",
    "Con los datos de la encuesta de desayuno, analiza con un procedimiento probabilístico si desayunar y aprobar todas las materias son independientes. Interpreta y comenta si esto prueba que desayunar causa mejores notas.",
    solucion="$P(A) = 0{,}675$ y $P(A \\mid D) = 0{,}75$: no son independientes; aprobar es más frecuente entre quienes desayunan. No prueba causalidad: pueden influir otros factores como los horarios o el nivel socioeconómico.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("numerica", "Si $P(A) = 0{,}5$, $P(B) = 0{,}4$ y $P(A \\cap B) = 0{,}2$, ¿cuánto vale $P(A \\cup B)$?", valor=0.7, margen=0.0001)
t.pregunta("vf", "Si $A$ y $B$ son mutuamente excluyentes y ambos tienen probabilidad positiva, entonces son independientes.", correcta=False, comentario="Si ocurre uno, el otro ya no puede ocurrir: saberlo cambia su probabilidad. No son independientes.")
t.pregunta("numerica", "¿Cuántos comités de 2 personas se pueden formar con 7 personas?", valor=comb(7, 2), margen=0)
t.pregunta("opcion", "Con $P(A) = 0{,}3$, $P(B) = 0{,}5$ y $P(A \\cap B) = 0{,}15$, los eventos son:", opciones=op("Independientes", "Mutuamente excluyentes", "Dependientes", "Complementarios"))
t.pregunta("numerica", "$P(B) = 0{,}4$ y $P(A \\cap B) = 0{,}1$. ¿Cuánto vale $P(A \\mid B)$?", valor=0.25, margen=0.0001)
t.pregunta("opcion", "La probabilidad total $P(A) = \\sum P(B_i)P(A|B_i)$ exige que los eventos $B_i$:", opciones=op("Formen una partición del espacio muestral", "Sean independientes entre sí", "Tengan la misma probabilidad", "Sean subconjuntos de A"))
