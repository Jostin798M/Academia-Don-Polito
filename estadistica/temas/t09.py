"""Tema 9 · Intervalos de confianza."""
import math

import numpy as np
from scipy import stats

from lib import PROB, Tema, fmt, op
from temas.t02 import lista

TEMA = t = Tema(9, "Intervalos de confianza")

t.apartado("9.1", "La idea de un intervalo", ["Margen de error", "Interpretación correcta"])
t.apartado("9.2", "Media de una población", ["σ conocida: z", "σ desconocida: t"])
t.apartado("9.3", "Tamaño de muestra", ["n para una media", "n para una proporción"])
t.apartado("9.4", "Proporción", ["p̂ ± z√(p̂q̂/n)"])
t.apartado("9.5", "Varianza", ["Intervalo con ji-cuadrado"])
t.apartado("9.6", "Dos poblaciones", ["μ₁ − μ₂", "Varianza combinada", "p₁ − p₂", "σ₁²/σ₂²"])

t.formulas("Una población", ["$\\bar{x} \\pm z_{\\alpha/2}\\sigma/\\sqrt{n}$", "$\\bar{x} \\pm t_{\\alpha/2,n-1}s/\\sqrt{n}$", "$\\hat{p} \\pm z_{\\alpha/2}\\sqrt{\\hat{p}(1-\\hat{p})/n}$", "$\\left(\\frac{(n-1)s^2}{\\chi^2_{\\alpha/2}}, \\frac{(n-1)s^2}{\\chi^2_{1-\\alpha/2}}\\right)$"])
t.formulas("Tamaño", ["$n = (z_{\\alpha/2}\\sigma/E)^2$", "$n = z_{\\alpha/2}^2\\hat{p}(1-\\hat{p})/E^2$"])
t.formulas("Dos poblaciones", ["$s_p^2 = \\frac{(n_1-1)s_1^2+(n_2-1)s_2^2}{n_1+n_2-2}$", "$(\\hat{p}_1-\\hat{p}_2) \\pm z\\sqrt{\\frac{\\hat{p}_1\\hat{q}_1}{n_1}+\\frac{\\hat{p}_2\\hat{q}_2}{n_2}}$"])

Z = {90: 1.645, 95: 1.96, 99: 2.576}
TOL = 0.02  # límites de intervalos: la tabla y el software difieren en el tercer decimal

# ---------------- 9.1 ----------------
t.opcion("Fácil", "9.1", "Interpreta el intervalo",
    "Un IC del 95 % para el tiempo medio de traslado de los estudiantes es (28,4; 33,1) minutos. ¿Qué afirmación es correcta?",
    ["Con 95 % de confianza, el tiempo medio de traslado de todos los estudiantes está entre 28,4 y 33,1 minutos",
     "El 95 % de los estudiantes tarda entre 28,4 y 33,1 minutos",
     "Hay 95 % de probabilidad de que la media muestral esté en el intervalo",
     "El 95 % de las muestras tendrán una media entre 28,4 y 33,1"], 0,
    solucion="El intervalo estima la media de la población, no los tiempos individuales; y la media muestral está siempre en el centro del intervalo. El 95 % habla del método: el 95 % de los intervalos así construidos contiene a $\\mu$.")

t.opcion("Fácil", "9.1", "Ancho del intervalo",
    "Con los mismos datos, si se pasa de 95 % a 99 % de confianza, el intervalo:",
    ["Se hace más ancho", "Se hace más angosto", "No cambia", "Se desplaza a la derecha"], 0,
    solucion="Para estar más seguros de atrapar a $\\mu$ hace falta un rango mayor: $z$ pasa de 1,96 a 2,576.")

# ---------------- 9.2 ----------------
e1 = Z[95] * 4.5 / math.sqrt(64)
t.numerica("Fácil", "9.2", "Media con σ conocida",
    "En una muestra de 64 focos, la vida media fue 812 horas. Por la ficha técnica, $\\sigma = 45$ horas. Construye un IC del 95 % para la vida media.",
    [("a) Margen de error", Z[95] * 45 / 8, 0.05), ("b) Límite inferior", 812 - Z[95] * 45 / 8, TOL * 5), ("c) Límite superior", 812 + Z[95] * 45 / 8, TOL * 5)],
    solucion=f"$E = 1{{,}}96 \\cdot 45/\\sqrt{{64}} = {fmt(1.96*45/8, 3)}$. IC: $({fmt(812 - 1.96*45/8, 2)};\\ {fmt(812 + 1.96*45/8, 2)})$ horas.")

d = [14.2, 15.8, 13.9, 16.4, 15.1, 14.7, 15.5, 16.0, 14.4, 15.2]
x = np.array(d); n = len(x); m = x.mean(); s = x.std(ddof=1); tc = stats.t.ppf(0.975, n - 1)
t.numerica("Intermedio", "9.2", "Media con σ desconocida",
    f"Rendimiento (km por litro) de 10 autos del mismo modelo: {lista(d)}\nSuponiendo normalidad, construye un IC del 95 % para el rendimiento medio.",
    [("a) $\\bar{x}$", m, 0.001), ("b) $s$", s, 0.001), ("c) Límite inferior", m - tc * s / math.sqrt(n), TOL), ("d) Límite superior", m + tc * s / math.sqrt(n), TOL)],
    solucion=f"a) {fmt(m)}. b) {fmt(s)}. $t_{{0{{,}}025;\\,9}} = 2{{,}}262$, $E = 2{{,}}262 \\cdot {fmt(s)}/\\sqrt{{10}} = {fmt(tc*s/math.sqrt(n))}$. IC: $({fmt(m - tc*s/math.sqrt(n), 3)};\\ {fmt(m + tc*s/math.sqrt(n), 3)})$.")

t.numerica("Intermedio", "9.2", "Al 90 % con resumen",
    "Una muestra de 20 bolsas tiene $\\bar{x} = 498{,}6$ g y $s = 4{,}2$ g (población normal). IC del 90 % para la media.",
    [("a) $t_{0{,}05;\\,19}$", stats.t.ppf(0.95, 19), 0.002), ("b) Límite inferior", 498.6 - stats.t.ppf(0.95, 19) * 4.2 / math.sqrt(20), TOL), ("c) Límite superior", 498.6 + stats.t.ppf(0.95, 19) * 4.2 / math.sqrt(20), TOL)],
    solucion=f"a) {fmt(stats.t.ppf(0.95,19), 3)}. $E = 1{{,}}729 \\cdot 4{{,}}2/\\sqrt{{20}} = {fmt(stats.t.ppf(0.95,19)*4.2/math.sqrt(20))}$. IC: $({fmt(498.6 - stats.t.ppf(0.95,19)*4.2/math.sqrt(20), 3)};\\ {fmt(498.6 + stats.t.ppf(0.95,19)*4.2/math.sqrt(20), 3)})$ g. Como 500 g está dentro, el llenado medio podría ser el nominal.")

# ---------------- 9.3 ----------------
t.numerica("Fácil", "9.3", "Tamaño para una media",
    "Se quiere estimar el tiempo medio de espera en una clínica con un error máximo de 2 minutos y 95 % de confianza. Un estudio piloto dio $\\sigma \\approx 9$ minutos.",
    [("$n$ mínimo", math.ceil((1.96 * 9 / 2) ** 2), 0)],
    solucion=f"$n = (1{{,}}96 \\cdot 9/2)^2 = {fmt((1.96*9/2)**2, 2)}$; se redondea hacia arriba: {math.ceil((1.96*9/2)**2)}.")

t.numerica("Intermedio", "9.3", "Tamaño para una proporción",
    "Una encuesta quiere estimar la proporción de hogares con mascota con un error de 4 puntos porcentuales al 95 %.",
    [("a) $n$ sin información previa ($\\hat{p} = 0{,}5$)", math.ceil(1.96**2 * 0.25 / 0.04**2), 0), ("b) $n$ si un estudio anterior dio $\\hat{p} = 0{,}2$", math.ceil(1.96**2 * 0.16 / 0.04**2), 0)],
    solucion=f"a) $1{{,}}96^2(0{{,}}25)/0{{,}}04^2 = {fmt(1.96**2*0.25/0.0016, 2)}$, así que {math.ceil(1.96**2*0.25/0.0016)}. b) $1{{,}}96^2(0{{,}}16)/0{{,}}0016 = {fmt(1.96**2*0.16/0.0016, 2)}$, así que {math.ceil(1.96**2*0.16/0.0016)}. Con información previa se necesita menos.")

# ---------------- 9.4 ----------------
ph = 72 / 300; ep = 1.96 * math.sqrt(ph * (1 - ph) / 300)
t.numerica("Fácil", "9.4", "Proporción de reclamos",
    "De 300 pedidos revisados, 72 tuvieron algún reclamo. IC del 95 % para la proporción de pedidos con reclamo.",
    [("a) $\\hat{p}$", ph, PROB), ("b) Límite inferior", ph - ep, 0.002), ("c) Límite superior", ph + ep, 0.002)],
    solucion=f"$\\hat{{p}} = 0{{,}}24$. $E = 1{{,}}96\\sqrt{{0{{,}}24(0{{,}}76)/300}} = {fmt(ep)}$. IC: $({fmt(ph-ep)};\\ {fmt(ph+ep)})$.")

ph2 = 0.58; ep2 = 2.576 * math.sqrt(ph2 * (1 - ph2) / 500)
t.numerica("Intermedio", "9.4", "Encuesta al 99 %",
    "En una encuesta a 500 personas, el 58 % aprueba una ordenanza. IC del 99 %.",
    [("a) Límite inferior", ph2 - ep2, 0.002), ("b) Límite superior", ph2 + ep2, 0.002)],
    solucion=f"$E = 2{{,}}576\\sqrt{{0{{,}}58(0{{,}}42)/500}} = {fmt(ep2)}$. IC: $({fmt(ph2-ep2)};\\ {fmt(ph2+ep2)})$. Todo el intervalo está sobre 0,5: hay evidencia de que la mayoría la aprueba.")

# ---------------- 9.5 ----------------
n5, s5 = 15, 0.8
c_d, c_i = stats.chi2.ppf(0.975, 14), stats.chi2.ppf(0.025, 14)
t.numerica("Intermedio", "9.5", "Precisión de una máquina",
    "En 15 piezas, el diámetro tuvo $s = 0{,}8$ mm (población normal). IC del 95 % para $\\sigma^2$ y para $\\sigma$.",
    [("a) Límite inferior de $\\sigma^2$", 14 * s5**2 / c_d, 0.005), ("b) Límite superior de $\\sigma^2$", 14 * s5**2 / c_i, 0.005), ("c) Límite superior de $\\sigma$", math.sqrt(14 * s5**2 / c_i), 0.005)],
    solucion=f"$\\chi^2_{{0{{,}}025;\\,14}} = {fmt(c_d, 3)}$ y $\\chi^2_{{0{{,}}975;\\,14}} = {fmt(c_i, 3)}$. IC de $\\sigma^2$: $(14 \\cdot 0{{,}}64/{fmt(c_d,3)};\\ 14 \\cdot 0{{,}}64/{fmt(c_i,3)}) = ({fmt(14*0.64/c_d)};\\ {fmt(14*0.64/c_i)})$. IC de $\\sigma$: $({fmt(math.sqrt(14*0.64/c_d))};\\ {fmt(math.sqrt(14*0.64/c_i))})$ mm.")

# ---------------- 9.6 ----------------
n1, m1, s1, n2, m2, s2 = 12, 34.5, 4.1, 14, 30.2, 3.8
sp2 = ((n1 - 1) * s1**2 + (n2 - 1) * s2**2) / (n1 + n2 - 2); tc2 = stats.t.ppf(0.975, n1 + n2 - 2); e = tc2 * math.sqrt(sp2 * (1 / n1 + 1 / n2))
t.numerica("Intermedio", "9.6", "Dos fertilizantes",
    "Con el fertilizante A, 12 parcelas rindieron en promedio 34,5 qq ($s = 4{,}1$); con el B, 14 parcelas rindieron 30,2 qq ($s = 3{,}8$). Suponiendo poblaciones normales con varianzas iguales, IC del 95 % para $\\mu_A - \\mu_B$.",
    [("a) $s_p$", math.sqrt(sp2), 0.002), ("b) Límite inferior", m1 - m2 - e, TOL), ("c) Límite superior", m1 - m2 + e, TOL)],
    solucion=f"a) $s_p^2 = (11 \\cdot 4{{,}}1^2 + 13 \\cdot 3{{,}}8^2)/24 = {fmt(sp2)}$, $s_p = {fmt(math.sqrt(sp2))}$. $t_{{0{{,}}025;\\,24}} = {fmt(tc2, 3)}$. $E = {fmt(tc2,3)} \\cdot {fmt(math.sqrt(sp2))}\\sqrt{{1/12 + 1/14}} = {fmt(e)}$. IC: $(4{{,}}3 \\pm {fmt(e)}) = ({fmt(4.3-e, 3)};\\ {fmt(4.3+e, 3)})$: no contiene el 0; A rinde más.")

p1, p2 = 45 / 150, 28 / 140
se = math.sqrt(p1 * (1 - p1) / 150 + p2 * (1 - p2) / 140)
t.numerica("Intermedio", "9.6", "Dos campañas",
    "Con la campaña por correo, 45 de 150 clientes renovaron su plan; con la campaña por mensajes, 28 de 140. IC del 95 % para $p_1 - p_2$.",
    [("a) Límite inferior", p1 - p2 - 1.96 * se, 0.002), ("b) Límite superior", p1 - p2 + 1.96 * se, 0.002)],
    solucion=f"$\\hat{{p}}_1 = 0{{,}}30$, $\\hat{{p}}_2 = 0{{,}}20$. Error estándar $= {fmt(se)}$. IC: $0{{,}}10 \\pm 1{{,}}96({fmt(se)}) = ({fmt(0.1-1.96*se)};\\ {fmt(0.1+1.96*se)})$: no contiene el 0, el correo funcionó mejor.")

t.opcion("Intermedio", "9.6", "¿Contiene el cero?",
    "Un IC del 95 % para $\\mu_1 - \\mu_2$ resultó $(-2{,}3;\\ 5{,}1)$. Se concluye que:",
    ["No hay evidencia de que las medias sean distintas, porque el intervalo contiene el 0", "La media 1 es mayor", "La media 2 es mayor", "Las varianzas son iguales"], 0,
    solucion="El 0 es un valor plausible para la diferencia: los datos son compatibles con medias iguales.")

# ---------------- Tareas ----------------
dt = [8.2, 7.5, 9.1, 8.8, 7.9, 8.4, 9.5, 8.0, 7.7, 8.6, 9.0, 8.3]
xt = np.array(dt); mt, st = xt.mean(), xt.std(ddof=1); tt = stats.t.ppf(0.975, 11)
t.numerica("Intermedio", "9.2", "Tarea: horas de batería",
    f"Duración (horas) de la batería de 12 celulares con uso intensivo: {lista(dt)}\nSuponiendo normalidad, construye IC del 95 % para la media y para la desviación estándar.",
    [("a) Límite inferior de μ", mt - tt * st / math.sqrt(12), TOL), ("b) Límite superior de μ", mt + tt * st / math.sqrt(12), TOL),
     ("c) Límite inferior de σ", math.sqrt(11 * st**2 / stats.chi2.ppf(0.975, 11)), 0.005), ("d) Límite superior de σ", math.sqrt(11 * st**2 / stats.chi2.ppf(0.025, 11)), 0.005)],
    solucion=f"$\\bar{{x}} = {fmt(mt)}$, $s = {fmt(st)}$. Media: $({fmt(mt - tt*st/math.sqrt(12), 3)};\\ {fmt(mt + tt*st/math.sqrt(12), 3)})$. $\\sigma$: $({fmt(math.sqrt(11*st**2/stats.chi2.ppf(0.975,11)))};\\ {fmt(math.sqrt(11*st**2/stats.chi2.ppf(0.025,11)))})$.",
    tarea=True)

t.abierta("Intermedio", "9.6", "Tarea: informe con intervalos",
    "Con los datos de la campaña por correo y por mensajes, redacta un informe breve para el área comercial: intervalo para cada proporción, intervalo para la diferencia, conclusión y una recomendación. Explica qué significa el 95 % en lenguaje sencillo.",
    solucion="Correo: (0,227; 0,373); mensajes: (0,134; 0,266); diferencia (0,005; 0,195) aprox. El correo tiene mayor tasa de renovación. El 95 % significa que el método acierta en 95 de cada 100 muestras.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("numerica", "¿Cuál es el valor crítico $z_{\\alpha/2}$ para un 90 % de confianza? (3 decimales)", valor=1.645, margen=0.001)
t.pregunta("vf", "Si se cuadruplica el tamaño de la muestra, el margen de error se reduce a la mitad.", correcta=True)
t.pregunta("opcion", "Para un IC de la media con $n = 15$, población normal y $\\sigma$ desconocida, se usa:", opciones=op("$t$ con 14 grados de libertad", "$z = 1{,}96$", "$\\chi^2$ con 14 gl", "$t$ con 15 grados de libertad"))
t.pregunta("numerica", "IC del 95 % para μ con $\\bar{x} = 50$, $\\sigma = 10$, $n = 100$: ¿cuál es el límite superior?", valor=51.96, margen=0.01)
t.pregunta("opcion", "Un IC del 95 % para $\\sigma_1^2/\\sigma_2^2$ es $(0{,}6;\\ 2{,}8)$. Se concluye:", opciones=op("Es razonable suponer varianzas iguales", "La varianza 1 es mayor", "La varianza 2 es mayor", "Las medias son iguales"))
t.pregunta("numerica", "¿Qué tamaño de muestra (entero) se necesita para estimar una proporción con error 0,05 al 95 %, sin información previa?", valor=385, margen=0)
