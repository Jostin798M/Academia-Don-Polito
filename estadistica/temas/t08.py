"""Tema 8 · Distribuciones muestrales y teorema del límite central."""
import numpy as np
from scipy import stats

from lib import PROB, TABLA, Tema, fmt, op

TEMA = t = Tema(8, "Distribuciones muestrales y TLC")

t.apartado("8.1", "Distribuciones muestrales", ["El estimador es aleatorio", "Error estándar"])
t.apartado("8.2", "Media muestral", ["E(X̄) = μ", "σ/√n", "Población finita"])
t.apartado("8.3", "Teorema del límite central", ["n > 30", "Medias y totales"])
t.apartado("8.4", "Proporción muestral", ["√(p(1 − p)/n)", "Condiciones"])
t.apartado("8.5", "Diferencia de medias", ["Dos muestras independientes"])
t.apartado("8.6", "t, ji-cuadrado y F", ["(X̄ − μ)/(S/√n)", "(n − 1)S²/σ²"])

t.formulas("Media y proporción", ["$\\bar{X} \\sim N(\\mu, \\sigma/\\sqrt{n})$", "$Z = \\frac{\\bar{X}-\\mu}{\\sigma/\\sqrt{n}}$", "$\\sigma_{\\hat{p}} = \\sqrt{p(1-p)/n}$", "$\\sqrt{\\frac{N-n}{N-1}}$"])
t.formulas("Otros", ["$\\sigma_{\\bar{X}_1-\\bar{X}_2} = \\sqrt{\\sigma_1^2/n_1 + \\sigma_2^2/n_2}$", "$T = \\frac{\\bar{X}-\\mu}{S/\\sqrt{n}}$", "$\\chi^2 = \\frac{(n-1)S^2}{\\sigma^2}$"])

# ---------------- 8.1 / 8.2 ----------------
t.numerica("Fácil", "8.2", "Error estándar",
    "Una población tiene $\\sigma = 20$.",
    [("a) Error estándar de $\\bar{X}$ con $n = 25$", 20 / 5, 0.0001), ("b) Con $n = 100$", 20 / 10, 0.0001), ("c) ¿Por cuánto se multiplica $n$ para reducir el error estándar a la cuarta parte?", 16, 0)],
    solucion="a) $20/5 = 4$. b) $20/10 = 2$. c) El error baja con $\\sqrt{n}$: para dividirlo para 4 hay que multiplicar $n$ por 16.")

t.opcion("Fácil", "8.1", "¿Qué es aleatorio?",
    "Se quiere estimar el gasto medio $\\mu$ de los clientes de un local con una muestra de 50. Antes de tomar la muestra, ¿qué es una variable aleatoria?",
    ["$\\bar{X}$, porque depende de qué clientes salgan en la muestra", "$\\mu$, porque no se conoce", "$n = 50$", "$\\sigma$"], 0,
    solucion="$\\mu$ es un número fijo aunque desconocido. Lo que varía de muestra a muestra es $\\bar{X}$, y por eso tiene una distribución muestral.")

t.numerica("Intermedio", "8.2", "Población finita",
    "Una empresa tiene 400 empleados cuyo salario tiene $\\sigma = 180$ dólares. Se toma una muestra de 80 empleados sin reemplazo.",
    [("a) Factor de corrección $\\sqrt{(N - n)/(N - 1)}$", np.sqrt(320 / 399), PROB), ("b) Error estándar corregido", 180 / np.sqrt(80) * np.sqrt(320 / 399), 0.01, "dólares")],
    solucion=f"$n/N = 20\\,\\% > 5\\,\\%$: se corrige. a) $\\sqrt{{320/399}} = {fmt(np.sqrt(320/399))}$. b) $\\frac{{180}}{{\\sqrt{{80}}}} \\times {fmt(np.sqrt(320/399))} = {fmt(180/np.sqrt(80)*np.sqrt(320/399), 2)}$.")

# ---------------- 8.3 ----------------
t.numerica("Intermedio", "8.3", "Peso de las porciones",
    "El peso de las porciones de un restaurante tiene media 350 g y desviación 8 g. Se pesan 49 porciones.",
    [("a) Error estándar", 8 / 7, PROB), ("b) $P(\\bar{X} < 348)$", stats.norm.cdf(348, 350, 8 / 7), TABLA), ("c) $P(348 < \\bar{X} < 352)$", stats.norm.cdf(352, 350, 8 / 7) - stats.norm.cdf(348, 350, 8 / 7), TABLA)],
    solucion=f"Por el TLC ($n = 49 > 30$): $\\bar{{X}} \\approx N(350;\\ {fmt(8/7)})$. b) $z = -1{{,}}75$: {fmt(stats.norm.cdf(-1.75))}. c) $P(-1{{,}}75 < Z < 1{{,}}75) = {fmt(stats.norm.cdf(1.75) - stats.norm.cdf(-1.75))}$.")

t.numerica("Intermedio", "8.3", "Capacidad de un montacargas",
    "Un montacargas con capacidad de 1000 kg lleva 36 cajas. El peso de cada caja tiene media 26 kg y desviación 6 kg.",
    [("a) Media del peso total", 36 * 26, 0.001, "kg"), ("b) Desviación del peso total", 6 * 6, 0.001, "kg"), ("c) $P$(el peso total supera 1000 kg)", stats.norm.sf(1000, 936, 36), TABLA)],
    solucion=f"$T = $ suma de 36 pesos: $\\mu_T = 36(26) = 936$ y $\\sigma_T = 6\\sqrt{{36}} = 36$. c) $z = (1000 - 936)/36 = 1{{,}}78$: $P = {fmt(stats.norm.sf(1.78))}$.")

t.opcion("Intermedio", "8.3", "¿Cuándo se usa el TLC?",
    "La población de tiempos de reparación es muy asimétrica y $\\sigma$ es conocida. ¿En cuál caso se puede usar $N(\\mu, \\sigma/\\sqrt{n})$ para $\\bar{X}$?",
    ["Con $n = 45$, por el teorema del límite central", "Con $n = 8$, porque $\\sigma$ es conocida", "Nunca, porque la población no es normal", "Solo si $n = N$"], 0,
    solucion="Si la población no es normal, la normalidad de $\\bar{X}$ viene del TLC, que necesita $n$ grande ($n > 30$ en el curso). Con $n = 8$ no se puede asegurar.")

# ---------------- 8.4 ----------------
sp = np.sqrt(0.6 * 0.4 / 150)
t.numerica("Intermedio", "8.4", "Intención de voto",
    "El 60 % de los estudiantes apoya un cambio de horario. Se encuesta a 150.",
    [("a) Error estándar de $\\hat{p}$", sp, PROB), ("b) $P(\\hat{p} < 0{,}55)$", stats.norm.cdf(0.55, 0.6, sp), TABLA), ("c) $P$(el apoyo en la muestra supera el 65 %)", stats.norm.sf(0.65, 0.6, sp), TABLA)],
    solucion=f"$np = 90$ y $n(1-p) = 60$: aproximación normal válida. a) $\\sqrt{{0{{,}}6(0{{,}}4)/150}} = {fmt(sp)}$. b) $z = {fmt((0.55-0.6)/sp, 2)}$: {fmt(stats.norm.cdf(0.55,0.6,sp))}. c) $z = {fmt((0.65-0.6)/sp, 2)}$: {fmt(stats.norm.sf(0.65,0.6,sp))}.")

# ---------------- 8.5 ----------------
sd = np.sqrt(25 / 36 + 36 / 40)
t.numerica("Intermedio", "8.5", "Dos sucursales",
    "En la sucursal A, el monto de compra tiene media 45 y desviación 5 dólares; en la B, media 42 y desviación 6. Se toman 36 compras de A y 40 de B.",
    [("a) Desviación de $\\bar{X}_A - \\bar{X}_B$", sd, PROB), ("b) $P(\\bar{X}_A - \\bar{X}_B > 4)$", stats.norm.sf(4, 3, sd), TABLA), ("c) $P(\\bar{X}_A < \\bar{X}_B)$", stats.norm.cdf(0, 3, sd), TABLA)],
    solucion=f"a) $\\sqrt{{25/36 + 36/40}} = {fmt(sd)}$. b) $z = (4 - 3)/{fmt(sd)} = {fmt(1/sd, 2)}$: {fmt(stats.norm.sf(4,3,sd))}. c) $z = -3/{fmt(sd)} = {fmt(-3/sd, 2)}$: {fmt(stats.norm.cdf(0,3,sd))}.")

# ---------------- 8.6 ----------------
t.numerica("Intermedio", "8.6", "Estadístico t",
    "Una población normal tiene $\\mu = 120$. Una muestra de 25 tiene $\\bar{x} = 124$ y $s = 10$.",
    [("a) Valor de $t$", (124 - 120) / (10 / 5), 0.0001), ("b) Grados de libertad", 24, 0), ("c) $P(T > t)$", stats.t.sf(2, 24), 0.002)],
    solucion=f"a) $t = (124 - 120)/(10/5) = 2$. b) $n - 1 = 24$. c) Con 24 gl, $P(T > 2) = {fmt(stats.t.sf(2,24))}$: entre 0,025 y 0,05 según la tabla.")

t.numerica("Avanzado", "8.6", "Estadístico ji-cuadrado",
    "El llenado de una máquina tiene $\\sigma^2 = 9$ (población normal). Con una muestra de 15 envases, ¿qué tan probable es obtener $s^2 > 14$?",
    [("a) Valor de $\\chi^2$", 14 * 14 / 9, 0.001), ("b) $P(S^2 > 14)$", stats.chi2.sf(14 * 14 / 9, 14), 0.002)],
    solucion=f"a) $\\chi^2 = (15 - 1)(14)/9 = {fmt(14*14/9)}$, con 14 gl. b) ${fmt(stats.chi2.sf(14*14/9, 14))}$.")

# ---------------- Tareas ----------------
t.numerica("Intermedio", "8.3", "Tarea: tiempo de carga de una página",
    "El tiempo de carga de una página web tiene media 2,4 s y desviación 0,9 s (asimétrica). Se miden 64 cargas.",
    [("a) $P(\\bar{X} > 2{,}6)$", stats.norm.sf(2.6, 2.4, 0.9 / 8), TABLA), ("b) Valor que $\\bar{X}$ supera solo el 5 % de las veces", 2.4 + stats.norm.ppf(0.95) * 0.9 / 8, 0.005, "s")],
    solucion=f"$\\bar{{X}} \\approx N(2{{,}}4;\\ 0{{,}}1125)$. a) $z = 1{{,}}78$: {fmt(stats.norm.sf(2.6,2.4,0.1125))}. b) $2{{,}}4 + 1{{,}}645(0{{,}}1125) = {fmt(2.4 + 1.645*0.1125, 3)}$ s.",
    tarea=True)

t.abierta("Intermedio", "8.3", "Tarea: explica el TLC",
    "Explica con tus palabras a un compañero por qué el promedio de 40 tiempos de espera tiene forma de campana aunque los tiempos individuales tienen una cola larga a la derecha. Incluye qué pasa con la dispersión cuando aumenta $n$ y un ejemplo numérico.",
    solucion="Al promediar, los valores altos y bajos se compensan; la distribución de $\\bar{X}$ se concentra en $\\mu$ con error estándar $\\sigma/\\sqrt{n}$ y, por el TLC, tiende a la normal para $n$ grande. Los datos individuales conservan su forma.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("numerica", "Una población tiene $\\sigma = 12$. ¿Cuál es el error estándar de $\\bar{X}$ con $n = 36$?", valor=2, margen=0)
t.pregunta("vf", "El teorema del límite central dice que, con $n$ grande, los datos de la muestra tienen distribución normal.", correcta=False, comentario="Es la distribución de la media muestral la que se aproxima a la normal, no la de los datos.")
t.pregunta("opcion", "Si se cuadruplica el tamaño de la muestra, el error estándar de $\\bar{X}$:", opciones=op("Se reduce a la mitad", "Se reduce a la cuarta parte", "No cambia", "Se duplica"))
t.pregunta("numerica", "Con $p = 0{,}5$ y $n = 100$, ¿cuánto vale $\\sigma_{\\hat{p}}$?", valor=0.05, margen=0.0001)
t.pregunta("opcion", "Para una media con población normal y $\\sigma$ desconocida se usa:", opciones=op("La t de Student con $n - 1$ gl", "La normal estándar siempre", "La ji-cuadrado", "La F"))
