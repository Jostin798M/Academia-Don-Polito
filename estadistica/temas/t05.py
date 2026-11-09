"""Tema 5 · Variables aleatorias y modelos discretos."""
from math import comb

import numpy as np
from scipy import stats

from lib import PROB, Tema, fmt, op

TEMA = t = Tema(5, "Variables aleatorias y modelos discretos")

t.apartado("5.1", "Variables aleatorias y f(x)", ["Discreta y continua", "f(x) y F(x)"])
t.apartado("5.2", "Valor esperado y varianza", ["E(X)", "V(X) = E(X²) − μ²", "E(aX + b)"])
t.apartado("5.3", "Binomial", ["Bernoulli", "Condiciones de la binomial", "E(X) = np"])
t.apartado("5.4", "Binomial negativa y geométrica", ["Ensayo del k-ésimo éxito", "Geométrica"])
t.apartado("5.5", "Poisson", ["Tasa λ por intervalo", "Aproximar la binomial"])
t.apartado("5.6", "Hipergeométrica", ["Sin reemplazo", "Elegir el modelo"])

t.formulas("Variable discreta", ["$E(X) = \\sum x f(x)$", "$V(X) = E(X^2) - \\mu^2$", "$F(x) = \\sum_{t\\le x} f(t)$"])
t.formulas("Modelos", ["$\\binom{n}{x}p^x(1-p)^{n-x}$", "$\\binom{x-1}{k-1}p^k(1-p)^{x-k}$", "$e^{-\\lambda}\\lambda^x/x!$", "$\\binom{M}{x}\\binom{N-M}{n-x}/\\binom{N}{n}$"])
t.formulas("Medias", ["$B$: $np$, $np(1-p)$", "$BN$: $k/p$, $k(1-p)/p^2$", "$P$: $\\lambda$, $\\lambda$"])

# ---------------- 5.1 ----------------
xs = [1, 2, 3, 4]
k = 1 / sum(xs)
t.numerica("Fácil", "5.1", "Encuentra la constante",
    "La variable $X$ toma los valores 1, 2, 3 y 4 con $f(x) = c\\,x$.",
    [("a) Valor de $c$", k, PROB), ("b) $P(X \\ge 3)$", (3 + 4) * k, PROB), ("c) $F(2)$", (1 + 2) * k, PROB)],
    solucion="La suma debe ser 1: $c(1 + 2 + 3 + 4) = 10c = 1$, así que $c = 0{,}1$. b) $0{,}3 + 0{,}4 = 0{,}7$. c) $0{,}1 + 0{,}2 = 0{,}3$.")

t.opcion("Fácil", "5.1", "Discreta o continua",
    "¿Cuál de estas variables aleatorias es discreta?",
    ["El número de mensajes que recibes en una hora", "El tiempo hasta que llega el bus", "La temperatura a mediodía", "El peso de un paquete"], 0,
    solucion="Los mensajes se cuentan: 0, 1, 2, … Las demás pueden tomar cualquier valor en un intervalo.")

# ---------------- 5.2 ----------------
xv = np.array([0, 1, 2, 3]); fv = np.array([0.30, 0.40, 0.20, 0.10])
E = (xv * fv).sum(); E2 = (xv**2 * fv).sum(); V = E2 - E**2
t.numerica("Intermedio", "5.2", "Errores por formulario",
    "$X$ = número de errores en un formulario llenado en línea:",
    [("a) $E(X)$", E, PROB), ("b) $E(X^2)$", E2, PROB), ("c) $V(X)$", V, PROB), ("d) Desviación estándar", np.sqrt(V), PROB)],
    tabla=[["x", "0", "1", "2", "3"], ["f(x)", "0,30", "0,40", "0,20", "0,10"]],
    solucion=f"a) $0 + 0{{,}}4 + 0{{,}}4 + 0{{,}}3 = {fmt(E)}$. b) $0 + 0{{,}}4 + 0{{,}}8 + 0{{,}}9 = {fmt(E2)}$. c) ${fmt(E2)} - {fmt(E)}^2 = {fmt(V)}$. d) ${fmt(np.sqrt(V))}$.")

t.numerica("Intermedio", "5.2", "Ganancia de un puesto",
    "Un puesto de jugos vende $X$ jugos por hora con $E(X) = 12$ y $\\sigma_X = 3$. Cada jugo deja 1,50 dólares y el puesto paga 4 dólares por hora. Ganancia por hora: $G = 1{,}5X - 4$.",
    [("a) $E(G)$", 1.5 * 12 - 4, 0.001, "dólares"), ("b) $\\sigma_G$", 1.5 * 3, 0.001, "dólares")],
    solucion="a) $E(G) = 1{,}5(12) - 4 = 14$. b) $\\sigma_G = |1{,}5| \\cdot 3 = 4{,}5$: restar 4 no cambia la dispersión.")

# ---------------- 5.3 ----------------
B = stats.binom(10, 0.3)
t.numerica("Fácil", "5.3", "Encuesta telefónica",
    "El 30 % de las personas contactadas acepta responder una encuesta. Se llama a 10 personas. $X$ = número que acepta.",
    [("a) $P(X = 3)$", B.pmf(3), PROB), ("b) $P(X \\le 2)$", B.cdf(2), PROB), ("c) $P(X \\ge 5)$", B.sf(4), PROB), ("d) $E(X)$", B.mean(), 0.001)],
    solucion=f"$X \\sim B(10;\\ 0{{,}}3)$. a) $\\binom{{10}}{{3}}(0{{,}}3)^3(0{{,}}7)^7 = {fmt(B.pmf(3))}$. b) ${fmt(B.cdf(2))}$. c) $1 - P(X \\le 4) = {fmt(B.sf(4))}$. d) $10(0{{,}}3) = 3$.")

B2 = stats.binom(8, 0.9)
t.numerica("Intermedio", "5.3", "Paneles solares",
    "Cada uno de los 8 paneles de un techo funciona después de una tormenta con probabilidad 0,9, de forma independiente. El sistema produce suficiente energía si funcionan al menos 7.",
    [("a) Probabilidad de que el sistema produzca suficiente energía", B2.sf(6), PROB), ("b) Desviación estándar del número de paneles que funcionan", B2.std(), PROB)],
    solucion=f"$X \\sim B(8;\\ 0{{,}}9)$. a) $P(X = 7) + P(X = 8) = {fmt(B2.pmf(7))} + {fmt(B2.pmf(8))} = {fmt(B2.sf(6))}$. b) $\\sqrt{{8(0{{,}}9)(0{{,}}1)}} = {fmt(B2.std())}$.")

t.opcion("Intermedio", "5.3", "¿Es binomial?",
    "¿En cuál situación $X$ **no** sigue una distribución binomial?",
    ["$X$ = número de cartas rojas al sacar 5 de una baraja de 52 sin devolverlas", "$X$ = número de caras en 20 lanzamientos de una moneda", "$X$ = número de clientes, de 15 atendidos, que compran un seguro con probabilidad 0,2 cada uno", "$X$ = número de respuestas correctas al adivinar 10 preguntas de 4 opciones"], 0,
    solucion="Al sacar sin devolver, la probabilidad de roja cambia en cada extracción: no es constante ni hay independencia. Es hipergeométrica.")

# ---------------- 5.4 ----------------
k_, p_ = 2, 0.25
t.numerica("Intermedio", "5.4", "Pozos de exploración",
    "Una empresa encuentra petróleo en el 25 % de los pozos que perfora, de forma independiente. $X$ = número del pozo en que encuentra petróleo por **segunda** vez.",
    [("a) $P(X = 5)$", comb(4, 1) * p_**2 * (1 - p_)**3, PROB), ("b) $E(X)$", k_ / p_, 0.001), ("c) $V(X)$", k_ * (1 - p_) / p_**2, 0.001)],
    solucion=f"$X \\sim BN(2;\\ 0{{,}}25)$. a) $\\binom{{4}}{{1}}(0{{,}}25)^2(0{{,}}75)^3 = {fmt(comb(4,1)*p_**2*(1-p_)**3)}$. b) $2/0{{,}}25 = 8$ pozos. c) $2(0{{,}}75)/0{{,}}25^2 = 24$.")

t.numerica("Fácil", "5.4", "Primer acierto",
    "Un jugador de básquet encesta un tiro libre con probabilidad 0,7. $X$ = número del tiro en que encesta por primera vez.",
    [("a) $P(X = 3)$", 0.3**2 * 0.7, PROB), ("b) $P(X \\le 2)$", 0.7 + 0.3 * 0.7, PROB), ("c) $E(X)$", 1 / 0.7, PROB)],
    solucion=f"Geométrica. a) $(0{{,}}3)^2(0{{,}}7) = {fmt(0.063)}$. b) $0{{,}}7 + 0{{,}}3(0{{,}}7) = 0{{,}}91$. c) $1/0{{,}}7 = {fmt(1/0.7)}$ tiros.")

# ---------------- 5.5 ----------------
P1 = stats.poisson(3)
t.numerica("Fácil", "5.5", "Mensajes a soporte",
    "A una mesa de ayuda llegan en promedio 3 mensajes cada 10 minutos.",
    [("a) $P$(exactamente 2 mensajes en 10 minutos)", P1.pmf(2), PROB), ("b) $P$(ningún mensaje en 10 minutos)", P1.pmf(0), PROB), ("c) $P$(más de 5 mensajes en 20 minutos)", stats.poisson(6).sf(5), PROB)],
    solucion=f"a) $\\lambda = 3$: $e^{{-3}}3^2/2! = {fmt(P1.pmf(2))}$. b) $e^{{-3}} = {fmt(P1.pmf(0))}$. c) En 20 minutos $\\lambda = 6$: $1 - P(X \\le 5) = {fmt(stats.poisson(6).sf(5))}$.")

t.numerica("Intermedio", "5.5", "Averías y costos",
    "Una repetidora presenta en promedio 2 averías cada 100 horas. Cada intervención cuesta 60 dólares.",
    [("a) $P$(ninguna avería en 50 horas)", stats.poisson(1).pmf(0), PROB), ("b) $P$(al menos 3 averías en 150 horas)", stats.poisson(3).sf(2), PROB), ("c) Costo esperado en 500 horas", 60 * 10, 0.01, "dólares")],
    solucion=f"a) $\\lambda = 1$: $e^{{-1}} = {fmt(np.exp(-1))}$. b) $\\lambda = 3$: $1 - P(X \\le 2) = {fmt(stats.poisson(3).sf(2))}$. c) En 500 horas se esperan 10 averías: $60 \\times 10 = 600$ dólares.")

t.numerica("Intermedio", "5.5", "Aproxima con Poisson",
    "El 0,5 % de los envíos de una empresa de mensajería se extravía. En un día salen 400 envíos.",
    [("a) $\\lambda$ de la aproximación", 400 * 0.005, 0.0001), ("b) $P$(se extravían exactamente 2), con Poisson", stats.poisson(2).pmf(2), PROB), ("c) $P$(se extravían exactamente 2), con la binomial exacta", stats.binom(400, 0.005).pmf(2), PROB)],
    solucion=f"a) $\\lambda = np = 2$. b) $e^{{-2}}2^2/2! = {fmt(stats.poisson(2).pmf(2))}$. c) ${fmt(stats.binom(400,0.005).pmf(2))}$: casi igual, porque $n$ es grande y $p$ pequeño.")

# ---------------- 5.6 ----------------
H = stats.hypergeom(M=15, n=4, N=3)
t.numerica("Intermedio", "5.6", "Auditoría de facturas",
    "De 15 facturas, 4 tienen errores. Un auditor revisa 3 elegidas al azar, sin reemplazo.",
    [("a) $P$(exactamente 1 con error)", H.pmf(1), PROB), ("b) $P$(ninguna con error)", H.pmf(0), PROB), ("c) $E(X)$", H.mean(), PROB)],
    solucion=f"a) $\\binom{{4}}{{1}}\\binom{{11}}{{2}}/\\binom{{15}}{{3}} = {4*comb(11,2)}/{comb(15,3)} = {fmt(H.pmf(1))}$. b) $\\binom{{11}}{{3}}/\\binom{{15}}{{3}} = {fmt(H.pmf(0))}$. c) $3 \\cdot 4/15 = 0{{,}}8$.")

t.opcion("Intermedio", "5.6", "Elige el modelo",
    "Un call center recibe en promedio 18 llamadas por hora. Se quiere la probabilidad de recibir más de 25 llamadas en una hora. El modelo adecuado es:",
    ["Poisson con λ = 18", "Binomial con n = 18", "Hipergeométrica", "Binomial negativa con k = 25"], 0,
    solucion="Se cuentan eventos en un intervalo de tiempo con una tasa promedio: Poisson, $\\lambda = 18$.")

# ---------------- Tareas ----------------
B3 = stats.binom(20, 0.12)
t.numerica("Intermedio", "5.3", "Tarea: control de calidad",
    "El 12 % de las piezas de una línea tiene un defecto leve. Se inspeccionan 20 piezas. El lote se rechaza si hay más de 3 defectuosas.",
    [("a) $P$(rechazar el lote)", B3.sf(3), PROB), ("b) Número esperado de defectuosas", B3.mean(), 0.001), ("c) $P$(ninguna defectuosa)", B3.pmf(0), PROB)],
    solucion=f"$X \\sim B(20;\\ 0{{,}}12)$. a) $1 - P(X \\le 3) = {fmt(B3.sf(3))}$. b) $2{{,}}4$. c) $0{{,}}88^{{20}} = {fmt(B3.pmf(0))}$.",
    tarea=True)

t.numerica("Avanzado", "5.5", "Tarea: dimensiona el personal",
    "A una ventanilla llegan en promedio 5 clientes cada 15 minutos. Se asigna un segundo cajero si en 15 minutos llegan más de 7 clientes.",
    [("a) $P$(hace falta el segundo cajero en un periodo de 15 minutos)", stats.poisson(5).sf(7), PROB), ("b) $P$(llegan entre 3 y 6 clientes, inclusive)", stats.poisson(5).cdf(6) - stats.poisson(5).cdf(2), PROB)],
    solucion=f"$\\lambda = 5$. a) $1 - P(X \\le 7) = {fmt(stats.poisson(5).sf(7))}$. b) $F(6) - F(2) = {fmt(stats.poisson(5).cdf(6) - stats.poisson(5).cdf(2))}$.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("numerica", "$X \\sim B(5;\\ 0{,}5)$. ¿Cuánto vale $P(X = 0)$? (5 decimales)", valor=0.5**5, margen=0.00001)
t.pregunta("numerica", "Si $E(X) = 4$ y $E(X^2) = 20$, ¿cuánto vale $V(X)$?", valor=4, margen=0)
t.pregunta("opcion", "En una Poisson con $\\lambda = 6$, la varianza es:", opciones=op("6", "36", "$\\sqrt{6}$", "3"))
t.pregunta("vf", "En la binomial negativa del curso, $X$ puede tomar el valor 0.", correcta=False, comentario="$X$ es el número del ensayo del k-ésimo éxito: su menor valor es k.")
t.pregunta("emparejar", "Empareja cada situación con su modelo.", pares=[{"izq": "Defectuosas en 10 piezas, p = 0,05", "der": "Binomial"}, {"izq": "Llamadas en 1 hora, 7 en promedio", "der": "Poisson"}, {"izq": "Intentos hasta el 3.er acierto", "der": "Binomial negativa"}, {"izq": "Mujeres al elegir 4 de un grupo de 9", "der": "Hipergeométrica"}], distractores=["Uniforme continua"])
t.pregunta("numerica", "Llegan 2 autos por minuto a un peaje (Poisson). ¿Cuál es el número esperado de autos en 5 minutos?", valor=10, margen=0)
