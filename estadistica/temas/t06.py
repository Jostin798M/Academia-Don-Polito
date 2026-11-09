"""Tema 6 · Modelos continuos."""
import numpy as np
from scipy import integrate, stats

from lib import PROB, TABLA, Tema, fmt, op

TEMA = t = Tema(6, "Modelos continuos")

t.apartado("6.1", "Función de densidad", ["Probabilidad como área", "E(X) y V(X) con integrales"])
t.apartado("6.2", "Uniforme continua", ["f(x) = 1/(b − a)", "Media y varianza"])
t.apartado("6.3", "Distribución normal", ["Estandarizar", "Tabla normal", "Percentiles"])
t.apartado("6.4", "Exponencial y gamma", ["Media β o tasa λ", "Falta de memoria", "Relación con Poisson"])
t.apartado("6.5", "Aproximación normal a la binomial", ["np ≥ 10 y n(1 − p) ≥ 10", "Corrección por continuidad"])
t.apartado("6.6", "t, ji-cuadrado y F", ["Lectura de tablas", "Grados de libertad"])

t.formulas("Continuas", ["$P(a\\le X\\le b) = \\int_a^b f(x)dx$", "$E(X) = \\int x f(x) dx$", "$V(X) = E(X^2) - \\mu^2$"])
t.formulas("Modelos", ["$U(a,b)$: $\\frac{a+b}{2}$, $\\frac{(b-a)^2}{12}$", "$Z = \\frac{X-\\mu}{\\sigma}$", "$P(X > x) = e^{-x/\\beta}$", "$G(\\alpha,\\beta)$: $\\alpha\\beta$, $\\alpha\\beta^2$"])
t.formulas("Binomial → normal", ["$\\mu = np$", "$\\sigma = \\sqrt{np(1-p)}$", "$P(a \\le X \\le b) \\approx P(a - 0.5 \\le Y \\le b + 0.5)$"])

# ---------------- 6.1 ----------------
f = lambda x: x / 8
t.numerica("Intermedio", "6.1", "Densidad triangular",
    "El tiempo (minutos) que tarda en imprimirse un trabajo tiene densidad $f(x) = x/8$ para $0 \\le x \\le 4$.",
    [("a) $P(X < 2)$", integrate.quad(f, 0, 2)[0], PROB), ("b) $P(1 < X < 3)$", integrate.quad(f, 1, 3)[0], PROB), ("c) $E(X)$", integrate.quad(lambda x: x * f(x), 0, 4)[0], PROB), ("d) $V(X)$", integrate.quad(lambda x: x * x * f(x), 0, 4)[0] - (8 / 3) ** 2, PROB)],
    solucion=f"a) $\\int_0^2 \\frac{{x}}{{8}}dx = \\frac{{4}}{{16}} = 0{{,}}25$. b) $\\frac{{9 - 1}}{{16}} = 0{{,}}5$. c) $\\int_0^4 \\frac{{x^2}}{{8}}dx = \\frac{{64}}{{24}} = {fmt(8/3)}$. d) $E(X^2) = \\int_0^4 \\frac{{x^3}}{{8}}dx = 8$; $V = 8 - (8/3)^2 = {fmt(8 - 64/9)}$.")

t.numerica("Intermedio", "6.1", "Encuentra la constante",
    "$f(x) = k(1 - x^2)$ para $0 \\le x \\le 1$ es una función de densidad.",
    [("a) Valor de $k$", 1.5, PROB), ("b) $P(X < 0{,}5)$", 1.5 * (0.5 - 0.5**3 / 3), PROB)],
    solucion=f"a) $\\int_0^1 (1 - x^2)dx = 2/3$, así que $k = 3/2$. b) $1{{,}}5\\,(0{{,}}5 - 0{{,}}5^3/3) = {fmt(1.5*(0.5 - 0.125/3))}$.")

# ---------------- 6.2 ----------------
t.numerica("Fácil", "6.2", "Espera del bus",
    "El bus pasa cada 15 minutos y llegas a la parada en un momento cualquiera. Tu espera es $X \\sim U(0, 15)$.",
    [("a) $P$(esperar más de 10 minutos)", 5 / 15, PROB), ("b) $E(X)$", 7.5, 0.001), ("c) Desviación estándar", 15 / np.sqrt(12), PROB)],
    solucion=f"a) $5/15 = {fmt(1/3)}$. b) $(0 + 15)/2 = 7{{,}}5$. c) $\\sqrt{{15^2/12}} = {fmt(15/np.sqrt(12))}$.")

# ---------------- 6.3 ----------------
N = stats.norm(170, 8)
t.numerica("Fácil", "6.3", "Estaturas",
    "La estatura de los estudiantes varones sigue $N(170;\\ 8)$ cm. Usa la tabla normal.",
    [("a) $P(X < 180)$", N.cdf(180), TABLA), ("b) $P(X > 162)$", N.sf(162), TABLA), ("c) $P(165 < X < 175)$", N.cdf(175) - N.cdf(165), 0.005)],
    solucion=f"a) $z = 1{{,}}25$: ${fmt(N.cdf(180))}$. b) $z = -1$: $1 - 0{{,}}1587 = {fmt(N.sf(162))}$. c) $z = \\pm 0{{,}}625 \\approx \\pm 0{{,}}63$: ${fmt(N.cdf(175) - N.cdf(165))}$ (con tabla, alrededor de 0,4714).")

N2 = stats.norm(72, 9)
t.numerica("Intermedio", "6.3", "Puntaje para la beca",
    "Las notas de un examen de admisión siguen $N(72;\\ 9)$. La universidad da beca al 10 % con mejor nota y pide nivelación al 15 % más bajo.",
    [("a) Nota mínima para la beca", N2.ppf(0.90), 0.1), ("b) Nota bajo la cual se pide nivelación", N2.ppf(0.15), 0.1)],
    solucion=f"a) $z = 1{{,}}28$: $72 + 1{{,}}28(9) = {fmt(72 + 1.28*9, 2)}$ (con software, {fmt(N2.ppf(0.9), 2)}). b) $z = -1{{,}}04$: $72 - 1{{,}}04(9) = {fmt(72 - 1.04*9, 2)}$.")

t.numerica("Avanzado", "6.3", "Ajusta la máquina",
    "Una máquina llena bolsas de arroz con desviación estándar de 15 g. ¿En qué media hay que calibrarla para que solo el 2 % de las bolsas tenga menos de 1000 g?",
    [("Media μ", 1000 + stats.norm.ppf(0.98) * 15, 0.15, "g")],
    solucion=f"Se pide $P(X < 1000) = 0{{,}}02$: $z = -2{{,}}05$. Entonces $1000 = \\mu - 2{{,}}05(15)$ y $\\mu = {fmt(1000 + 2.05*15, 2)}$ g (con software, {fmt(1000 + stats.norm.ppf(0.98)*15, 2)}).")

t.opcion("Fácil", "6.3", "Lee la z",
    "Un estudiante obtuvo $z = -1{,}5$ en un examen. Esto significa que:",
    ["Su nota está 1,5 desviaciones estándar por debajo de la media", "Sacó 1,5 puntos menos que la media", "Está en el percentil 15", "Reprobó"], 0,
    solucion="$z$ mide la distancia a la media en desviaciones estándar; el signo negativo indica que está por debajo.")

# ---------------- 6.4 ----------------
E = stats.expon(scale=5)
t.numerica("Fácil", "6.4", "Vida de un foco",
    "La vida de un foco LED (en miles de horas) es exponencial con media $\\beta = 5$.",
    [("a) $P$(dura más de 8 mil horas)", E.sf(8), PROB), ("b) $P$(falla antes de 2 mil horas)", E.cdf(2), PROB), ("c) Mediana", E.median(), 0.001, "miles de horas")],
    solucion=f"a) $e^{{-8/5}} = {fmt(E.sf(8))}$. b) $1 - e^{{-2/5}} = {fmt(E.cdf(2))}$. c) $5\\ln 2 = {fmt(E.median())}$.")

t.numerica("Intermedio", "6.4", "Fallas de un servidor",
    "Un servidor presenta en promedio 3 fallas por día (Poisson). $T$ = tiempo, en horas, hasta la próxima falla.",
    [("a) Tiempo medio entre fallas, en horas", 8, 0.001, "horas"), ("b) $P(T > 12\\text{ horas})$", np.exp(-12 / 8), PROB), ("c) Si ya pasaron 6 horas sin fallas, $P$(pasan 12 horas más sin fallas)", np.exp(-12 / 8), PROB)],
    solucion=f"Tasa: 3 por 24 horas, $\\lambda = 1/8$ por hora. a) $\\beta = 8$ horas. b) $e^{{-12/8}} = {fmt(np.exp(-1.5))}$. c) Por la falta de memoria, la misma: ${fmt(np.exp(-1.5))}$.")

G = stats.gamma(a=2, scale=3)
t.numerica("Avanzado", "6.4", "Tiempo hasta la segunda llegada",
    "Las llegadas a una ventanilla son Poisson con un promedio de 1 cada 3 minutos. El tiempo hasta la **segunda** llegada sigue una gamma con $\\alpha = 2$ y $\\beta = 3$.",
    [("a) $E(X)$", G.mean(), 0.001, "minutos"), ("b) $V(X)$", G.var(), 0.001), ("c) $P(X \\le 6)$", G.cdf(6), PROB)],
    solucion=f"a) $\\alpha\\beta = 6$. b) $\\alpha\\beta^2 = 18$. c) Equivale a que lleguen al menos 2 clientes en 6 minutos (Poisson con $\\lambda = 2$): $1 - e^{{-2}}(1 + 2) = {fmt(G.cdf(6))}$.")

# ---------------- 6.5 ----------------
n, p = 400, 0.3; mu = n * p; sd = np.sqrt(n * p * (1 - p))
t.numerica("Intermedio", "6.5", "Aproxima con la normal",
    "El 30 % de los usuarios de una app activa las notificaciones. Se eligen 400 usuarios. Usa la aproximación normal con corrección por continuidad.",
    [("a) Media $\\mu$", mu, 0.001), ("b) Desviación $\\sigma$", sd, PROB), ("c) $P(X \\ge 130)$", stats.norm(mu, sd).sf(129.5), TABLA), ("d) $P(110 \\le X \\le 125)$", stats.norm(mu, sd).cdf(125.5) - stats.norm(mu, sd).cdf(109.5), TABLA)],
    solucion=f"$np = 120$ y $n(1-p) = 280$: la aproximación sirve. a) 120. b) $\\sqrt{{84}} = {fmt(sd)}$. c) $P(Y \\ge 129{{,}}5)$, $z = {fmt((129.5-mu)/sd, 2)}$: ${fmt(stats.norm(mu,sd).sf(129.5))}$. d) $P(109{{,}}5 \\le Y \\le 125{{,}}5)$: ${fmt(stats.norm(mu,sd).cdf(125.5) - stats.norm(mu,sd).cdf(109.5))}$.")

t.opcion("Fácil", "6.5", "Corrección por continuidad",
    "Con la aproximación normal, $P(X < 40)$ para una binomial se calcula como:",
    ["$P(Y \\le 39{,}5)$", "$P(Y \\le 40{,}5)$", "$P(Y < 40)$", "$P(Y \\le 39)$"], 0,
    solucion="$X < 40$ significa $X \\le 39$, y el entero 39 llega hasta 39,5: $P(Y \\le 39{,}5)$.")

t.opcion("Fácil", "6.5", "¿Se puede aproximar?",
    "¿En cuál caso es adecuada la aproximación normal a la binomial según la regla del curso?",
    ["$n = 200$, $p = 0{,}1$", "$n = 50$, $p = 0{,}05$", "$n = 30$, $p = 0{,}9$", "$n = 15$, $p = 0{,}5$"], 0,
    solucion="$200(0{,}1) = 20$ y $200(0{,}9) = 180$: ambos al menos 10. En los otros casos alguno de $np$ o $n(1-p)$ es menor que 10.")

# ---------------- 6.6 ----------------
t.numerica("Fácil", "6.6", "Lee las tablas",
    "Busca en las tablas (o calcula) los valores críticos.",
    [("a) $t_{0{,}025;\\,15}$ (2,5 % a la derecha)", stats.t.ppf(0.975, 15), 0.002), ("b) $\\chi^2_{0{,}05;\\,10}$ (5 % a la derecha)", stats.chi2.ppf(0.95, 10), 0.002), ("c) $\\chi^2_{0{,}95;\\,10}$ (95 % a la derecha)", stats.chi2.ppf(0.05, 10), 0.002)],
    solucion=f"a) {fmt(stats.t.ppf(0.975,15), 3)}. b) {fmt(stats.chi2.ppf(0.95,10), 3)}. c) {fmt(stats.chi2.ppf(0.05,10), 3)}.")

t.opcion("Fácil", "6.6", "t frente a la normal",
    "Al aumentar los grados de libertad, la distribución t de Student:",
    ["Se parece cada vez más a la normal estándar", "Se vuelve asimétrica", "Tiene colas cada vez más pesadas", "Solo toma valores positivos"], 0,
    solucion="Con más grados de libertad, la t pierde sus colas pesadas y se acerca a $N(0, 1)$. Por eso $t_{0{,}025}$ baja hacia 1,96.")

# ---------------- Tareas ----------------
N3 = stats.norm(3.2, 0.4)
t.numerica("Intermedio", "6.3", "Tarea: peso de recién nacidos",
    "El peso de los recién nacidos de un hospital sigue $N(3{,}2;\\ 0{,}4)$ kg. Se considera bajo peso menos de 2,5 kg.",
    [("a) Proporción con bajo peso", N3.cdf(2.5), TABLA), ("b) Proporción entre 3 y 4 kg", N3.cdf(4) - N3.cdf(3), TABLA), ("c) Peso que supera el 90 % de los recién nacidos", N3.ppf(0.9), 0.01, "kg")],
    solucion=f"a) $z = -1{{,}}75$: ${fmt(N3.cdf(2.5))}$. b) $z = -0{{,}}5$ y $2$: ${fmt(N3.cdf(4) - N3.cdf(3))}$. c) $3{{,}}2 + 1{{,}}28(0{{,}}4) = {fmt(3.2+1.28*0.4, 3)}$ kg.",
    tarea=True)

t.abierta("Intermedio", "6.5", "Tarea: ¿se puede aproximar?",
    "Una aerolínea vende 220 boletos para un avión de 210 asientos, porque el 6 % de los pasajeros no se presenta. Plantea la variable, verifica si se puede usar la aproximación normal y estima la probabilidad de que se presenten más pasajeros que asientos. Interpreta.",
    solucion=f"$X$ = pasajeros que se presentan, $B(220;\\ 0{{,}}94)$: $np = 206{{,}}8$, $n(1-p) = 13{{,}}2 \\ge 10$. $\\mu = 206{{,}}8$, $\\sigma = {fmt(np.sqrt(220*0.94*0.06))}$. $P(X \\ge 211) \\approx P(Y \\ge 210{{,}}5) = {fmt(stats.norm(206.8, np.sqrt(220*0.94*0.06)).sf(210.5))}$.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("numerica", "$X \\sim U(2, 10)$. ¿Cuánto vale $P(X > 7)$?", valor=3 / 8, margen=0.0001)
t.pregunta("numerica", "$X \\sim N(50, 5)$. ¿Qué valor de $z$ corresponde a $x = 58$?", valor=1.6, margen=0.0001)
t.pregunta("vf", "En una variable continua, $P(X = 3) = 0$.", correcta=True)
t.pregunta("opcion", "La exponencial con media 10 tiene varianza:", opciones=op("100", "10", "$\\sqrt{10}$", "1/10"))
t.pregunta("opcion", "Con la aproximación normal, $P(X \\ge 25)$ se calcula como:", opciones=op("$P(Y \\ge 24{,}5)$", "$P(Y \\ge 25{,}5)$", "$P(Y > 25)$", "$P(Y \\le 24{,}5)$"))
t.pregunta("vf", "La distribución ji-cuadrado es simétrica.", correcta=False, comentario="Solo toma valores positivos y tiene cola a la derecha.")
