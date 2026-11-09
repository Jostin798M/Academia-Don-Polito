"""Tema 2 · Medidas descriptivas."""
import numpy as np

from lib import DESC, PROB, Tema, fmt, op

TEMA = t = Tema(2, "Medidas descriptivas")

t.apartado("2.1", "Tendencia central", ["Media", "Mediana", "Moda"])
t.apartado("2.2", "Dispersión", ["Rango", "Varianza y desviación", "Coeficiente de variación"])
t.apartado("2.3", "Posición", ["Cuartiles, deciles y percentiles", "Regla k(n+1)/100"])
t.apartado("2.4", "Datos agrupados", ["Media con marcas de clase", "Mediana y moda interpoladas"])
t.apartado("2.5", "Forma", ["Asimetría", "Curtosis"])
t.apartado("2.6", "Covarianza y correlación", ["Covarianza", "Coeficiente r", "Interpretación"])

t.formulas("Centro y dispersión", ["$\\bar{x} = \\frac{1}{n}\\sum x_i$", "$s^2 = \\frac{1}{n-1}\\sum (x_i-\\bar{x})^2$", "$CV = s/\\bar{x}$"])
t.formulas("Posición", ["$\\text{pos}(P_k) = k(n+1)/100$", "$P_k = x_{(i)} + d(x_{(i+1)} - x_{(i)})$"])
t.formulas("Agrupados", ["$\\bar{x} = \\frac{1}{n}\\sum f_i m_i$", "$Me = L_i + \\frac{n/2 - F_{i-1}}{f_i} a_i$", "$Mo = L_i + \\frac{f_i - f_{i-1}}{(f_i-f_{i-1}) + (f_i-f_{i+1})} a_i$"])
t.formulas("Bivariadas", ["$S_{xy} = \\frac{1}{n-1}\\sum (x_i-\\bar{x})(y_i-\\bar{y})$", "$r = S_{xy}/(S_x S_y)$"])


def percentil(datos, k):
    """Regla del curso: posición k(n+1)/100 con interpolación lineal."""
    x = sorted(datos)
    n = len(x)
    pos = k * (n + 1) / 100
    i = int(pos)
    if i < 1:
        return x[0]
    if i >= n:
        return x[-1]
    return x[i - 1] + (pos - i) * (x[i] - x[i - 1])


def lineal(datos, k):
    return float(np.quantile(datos, k / 100))


def lista(datos):
    return "`" + "  ".join(f"{v:g}" for v in datos) + "`"


# ---------------- 2.1 ----------------
p = [12, 15, 11, 18, 15, 22, 14, 15, 19, 13, 16]
xp = np.array(p)
t.numerica("Fácil", "2.1", "Centro de los pedidos",
    f"Número de pedidos que recibió una pizzería en 11 noches: {lista(p)}",
    [("a) Media", xp.mean(), DESC), ("b) Mediana", np.median(xp), DESC), ("c) Moda", 15, 0)],
    solucion=f"a) $\\bar{{x}} = {xp.sum()}/11 = {fmt(xp.mean(), 4)}$. b) Ordenados, el dato 6 es la mediana: ${np.median(xp):g}$. c) 15 aparece 3 veces.")

d = [380, 410, 395, 420, 405, 2950, 400, 415]
xd = np.array(d)
t.numerica("Intermedio", "2.1", "Arriendos con un valor extremo",
    f"Arriendo mensual (dólares) de 8 departamentos de una misma zona: {lista(d)}",
    [("a) Media", xd.mean(), DESC), ("b) Mediana", np.median(xd), DESC)],
    solucion=f"a) $\\bar{{x}} = {xd.sum()}/8 = {fmt(xd.mean(), 2)}$. b) Ordenados, los centrales son 405 y 410: $Me = 407{{,}}5$. La media queda muy arriba por el departamento de 2950: aquí la mediana describe mejor el arriendo típico.")

t.opcion("Fácil", "2.1", "Qué medida reportar",
    "Para describir el arriendo típico de esos 8 departamentos (uno cuesta 2950 y el resto entre 380 y 420), conviene reportar:",
    ["La mediana, porque no se deja arrastrar por el valor extremo", "La media, porque usa todos los datos", "La moda, porque es la más fácil", "El rango"], 0,
    solucion="Un solo valor extremo sube la media hasta 721,88, cuando 7 de los 8 arriendos están por debajo de 420. La mediana, 407,5, representa mejor el caso típico.")

# ---------------- 2.2 ----------------
c = [4.2, 5.1, 3.8, 6.0, 4.9, 5.5, 4.4]
xc = np.array(c)
t.numerica("Fácil", "2.2", "Dispersión del consumo",
    f"Consumo de agua (m³) de 7 departamentos en una semana: {lista(c)}",
    [("a) Rango", xc.max() - xc.min(), DESC), ("b) Varianza muestral $s^2$", xc.var(ddof=1), 0.0005), ("c) Desviación estándar $s$", xc.std(ddof=1), 0.0005), ("d) Coeficiente de variación, en %", xc.std(ddof=1) / xc.mean() * 100, 0.05, "%")],
    solucion=f"$\\bar{{x}} = {fmt(xc.mean())}$. a) $6{{,}}0 - 3{{,}}8 = 2{{,}}2$. b) $s^2 = {fmt(((xc-xc.mean())**2).sum())}/6 = {fmt(xc.var(ddof=1))}$. c) $s = {fmt(xc.std(ddof=1))}$. d) $CV = {fmt(xc.std(ddof=1)/xc.mean()*100, 2)}\\,\\%$.")

t.numerica("Intermedio", "2.2", "Compara la variabilidad",
    "La línea A llena botellas con media 500 ml y desviación 4 ml. La línea B llena galones con media 3785 ml y desviación 22 ml.",
    [("a) CV de la línea A, en %", 4 / 500 * 100, 0.01, "%"), ("b) CV de la línea B, en %", 22 / 3785 * 100, 0.01, "%")],
    solucion=f"a) $4/500 = {fmt(0.8, 2)}\\,\\%$. b) $22/3785 = {fmt(22/3785*100, 2)}\\,\\%$. La línea B es relativamente más precisa, aunque su desviación en mililitros sea mayor.")

t.opcion("Fácil", "2.2", "Población o muestra",
    "Una empresa tiene exactamente 12 vendedores y registra las ventas de los 12. Para la varianza de las ventas de **sus** vendedores se divide para:",
    ["$N = 12$, porque son todos los vendedores (población)", "$n - 1 = 11$, siempre", "$n + 1 = 13$", "No importa: da lo mismo"], 0,
    solucion="Son todos los elementos de interés, no una muestra para estimar algo más grande: se calcula la varianza poblacional, dividiendo para $N$.")

# ---------------- 2.3 ----------------
q = [52, 61, 47, 70, 58, 66, 49, 73, 55, 64, 60, 68]
t.numerica("Intermedio", "2.3", "Cuartiles de un examen",
    f"Puntajes de 12 estudiantes en un examen: {lista(q)}\nCalcula con la regla del curso, posición $k(n+1)/100$.",
    [("a) Posición de $Q_1$", 25 * 13 / 100, 0.001), ("b) $Q_1$", percentil(q, 25), DESC, None, [lineal(q, 25)]), ("c) $Q_3$", percentil(q, 75), DESC, None, [lineal(q, 75)]), ("d) Rango intercuartílico", percentil(q, 75) - percentil(q, 25), DESC, None, [lineal(q, 75) - lineal(q, 25)])],
    solucion=f"Ordenados: {sorted(q)}. a) $25 \\cdot 13/100 = 3{{,}}25$. b) $Q_1 = 52 + 0{{,}}25(55 - 52) = {fmt(percentil(q,25))}$. c) Posición $9{{,}}75$: $Q_3 = 66 + 0{{,}}75(68 - 66) = {fmt(percentil(q,75))}$. d) $RIC = {fmt(percentil(q,75)-percentil(q,25))}$.")

dd = [3.1, 4.7, 2.8, 5.9, 3.6, 4.1, 6.3, 3.3, 5.2, 4.4, 2.5, 4.9, 3.8, 5.6, 4.0]
t.numerica("Intermedio", "2.3", "Percentil 90 y decil 3",
    f"Tiempo (minutos) de 15 entregas a domicilio: {lista(dd)}",
    [("a) $P_{90}$", percentil(dd, 90), DESC, None, [lineal(dd, 90)]), ("b) $D_3$", percentil(dd, 30), DESC, None, [lineal(dd, 30)])],
    solucion=f"Ordenados: {sorted(dd)}. a) Posición $90 \\cdot 16/100 = 14{{,}}4$: entre el 14.º y el 15.º dato, $P_{{90}} = {fmt(percentil(dd,90))}$. b) $D_3 = P_{{30}}$, posición $4{{,}}8$: ${fmt(percentil(dd,30))}$.")

# ---------------- 2.4 ----------------
L = np.array([20, 30, 40, 50, 60]); f = np.array([8, 15, 22, 10, 5]); a = 10; m = L + 5; n = f.sum(); F = np.cumsum(f)
media = (f * m).sum() / n; var = (f * (m - media) ** 2).sum() / (n - 1)
med = 40 + (n / 2 - 23) / 22 * 10
mo = 40 + (22 - 15) / ((22 - 15) + (22 - 10)) * 10
q3 = 40 + (0.75 * n - 23) / 22 * 10
tab = [["Peso (kg)", "fᵢ"], ["[20, 30)", 8], ["[30, 40)", 15], ["[40, 50)", 22], ["[50, 60)", 10], ["[60, 70)", 5]]
t.numerica("Intermedio", "2.4", "Paquetes en una bodega",
    "Peso de 60 paquetes recibidos en una bodega:",
    [("a) Media", media, DESC), ("b) Mediana", med, DESC), ("c) Moda", mo, DESC), ("d) Desviación estándar", np.sqrt(var), 0.01)],
    tabla=tab,
    solucion=f"Marcas 25, 35, …, 65. a) $\\bar{{x}} = {(f*m).sum()}/60 = {fmt(media)}$. b) $n/2 = 30$ cae en $[40, 50)$ con $F_{{i-1}} = 23$: $Me = 40 + \\frac{{30 - 23}}{{22}}\\cdot 10 = {fmt(med)}$. c) $Mo = 40 + \\frac{{7}}{{7 + 12}}\\cdot 10 = {fmt(mo)}$. d) $s^2 = {fmt(var)}$, $s = {fmt(np.sqrt(var))}$.")

t.numerica("Avanzado", "2.4", "Tercer cuartil agrupado",
    "Con la misma tabla de los 60 paquetes, calcula $Q_3$ interpolando dentro de su clase.",
    [("$Q_3$", q3, DESC)],
    tabla=tab,
    solucion=f"$3n/4 = 45$. La acumulada pasa de 23 a 45 en $[40, 50)$: $Q_3 = 40 + \\frac{{45 - 23}}{{22}}\\cdot 10 = {fmt(q3)}$. Justo el límite superior de la clase, porque 45 coincide con $F_3$.")

# ---------------- 2.5 ----------------
t.opcion("Fácil", "2.5", "Lee la asimetría",
    "En una distribución, la media es 54, la mediana 48 y la moda 45. La distribución es:",
    ["Asimétrica positiva (cola a la derecha)", "Asimétrica negativa (cola a la izquierda)", "Simétrica", "Bimodal"], 0,
    solucion="$Mo < Me < \\bar{x}$: algunos valores altos jalan la media hacia arriba. Es una asimetría positiva.")

t.numerica("Fácil", "2.5", "Coeficiente de Pearson",
    "Un conjunto de datos tiene $\\bar{x} = 72$, $Me = 75$ y $s = 9$. Calcula el coeficiente de asimetría $A_s = 3(\\bar{x} - Me)/s$.",
    [("$A_s$", 3 * (72 - 75) / 9, 0.001)],
    solucion="$A_s = 3(72 - 75)/9 = -1$. Negativo: la cola larga está hacia los valores bajos.")

# ---------------- 2.6 ----------------
xs = np.array([10, 15, 20, 25, 30, 35]); ys = np.array([42, 38, 35, 30, 28, 22])
t.numerica("Intermedio", "2.6", "Precio y unidades vendidas",
    "Precio (dólares) y unidades vendidas en 6 semanas:",
    [("a) Covarianza $S_{xy}$", np.cov(xs, ys, ddof=1)[0, 1], 0.01), ("b) Coeficiente de correlación $r$", np.corrcoef(xs, ys)[0, 1], 0.0006)],
    tabla=[["Precio (x)", "Unidades (y)"], *[[int(a_), int(b_)] for a_, b_ in zip(xs, ys)]],
    solucion=f"$\\bar{{x}} = {fmt(xs.mean())}$, $\\bar{{y}} = {fmt(ys.mean())}$. a) $S_{{xy}} = {fmt(((xs-xs.mean())*(ys-ys.mean())).sum())}/5 = {fmt(np.cov(xs,ys,ddof=1)[0,1])}$. b) $S_x = {fmt(xs.std(ddof=1))}$, $S_y = {fmt(ys.std(ddof=1))}$; $r = {fmt(np.corrcoef(xs,ys)[0,1])}$: relación lineal negativa muy fuerte.")

t.opcion("Fácil", "2.6", "Interpreta r",
    "Entre la edad de un auto y su precio de reventa se obtuvo $r = -0{,}72$. Según la escala del curso:",
    ["Relación lineal negativa fuerte", "Relación lineal negativa muy fuerte", "Relación débil", "La edad causa la caída del precio, con certeza"], 0,
    solucion="$|r| = 0{,}72$ está entre 0,60 y 0,79: fuerte, y el signo dice que a más edad, menor precio. Que exista correlación no prueba causalidad por sí sola.")

t.abierta("Intermedio", "2.6", "Correlación y causalidad",
    "En varias ciudades, el número de heladerías y el número de ahogamientos tienen $r = 0{,}85$. Un periodista concluye que las heladerías provocan ahogamientos. Explica el error y propone una explicación.",
    solucion="Una correlación alta no prueba causalidad. Hay una tercera variable, el calor o la temporada de playa, que aumenta a la vez las ventas de helado (y la cantidad de heladerías abiertas) y la cantidad de personas que se bañan. Las dos variables se mueven juntas por esa causa común.")

# ---------------- Tareas ----------------
tr = [18.5, 22.0, 19.5, 25.0, 21.0, 30.5, 20.0, 23.5, 19.0, 24.0]
xt = np.array(tr)
t.numerica("Intermedio", "2.3", "Tarea: resumen de cinco números",
    f"Temperatura máxima (°C) de 10 días: {lista(tr)}\nUsa la regla del curso para los cuartiles.",
    [("a) Media", xt.mean(), DESC), ("b) Desviación estándar", xt.std(ddof=1), 0.001), ("c) $Q_1$", percentil(tr, 25), DESC, None, [lineal(tr, 25)]), ("d) Mediana", np.median(xt), DESC), ("e) $Q_3$", percentil(tr, 75), DESC, None, [lineal(tr, 75)])],
    solucion=f"Ordenados: {sorted(tr)}. a) {fmt(xt.mean())}. b) {fmt(xt.std(ddof=1))}. c) Posición 2,75: {fmt(percentil(tr,25))}. d) {fmt(np.median(xt))}. e) Posición 8,25: {fmt(percentil(tr,75))}.",
    tarea=True)

t.abierta("Intermedio", "2.5", "Tarea: elige y justifica",
    "Para los sueldos de una empresa, la media es 1450 dólares y la mediana 980. Escribe un párrafo para el sindicato que explique cuál de los dos valores representa mejor el sueldo de un trabajador típico y por qué, mencionando la forma de la distribución.",
    solucion="Media muy por encima de la mediana: asimetría positiva por unos pocos sueldos altos (gerencia). La mediana, 980, es el sueldo que divide a los trabajadores en dos mitades y representa mejor al típico.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("opcion", "Los datos 3, 5, 5, 7, 30 tienen:", opciones=op("Media 10 y mediana 5", "Media 5 y mediana 10", "Media y mediana iguales a 5", "Media 10 y mediana 7"))
t.pregunta("numerica", "Calcula la varianza muestral de 2, 4, 6, 8 (dos decimales).", valor=np.var([2, 4, 6, 8], ddof=1), margen=0.01)
t.pregunta("vf", "Si se suma 5 a todos los datos, la desviación estándar aumenta en 5.", correcta=False, comentario="Sumar una constante desplaza los datos, pero no cambia qué tan separados están: $s$ no cambia.")
t.pregunta("vf", "Si se multiplican todos los datos por 3, la varianza se multiplica por 9.", correcta=True)
t.pregunta("numerica", "Con $n = 19$ datos ordenados, ¿en qué posición está $P_{60}$ según la regla $k(n+1)/100$?", valor=12, margen=0)
t.pregunta("opcion", "Un coeficiente de correlación $r = 0{,}05$ indica:", opciones=op("Relación lineal muy débil o nula", "Relación lineal fuerte", "Que las variables son independientes con certeza", "Una relación causal pequeña"))
t.pregunta("emparejar", "Empareja cada medida con lo que describe.", pares=[{"izq": "Mediana", "der": "Centro resistente a atípicos"}, {"izq": "Coeficiente de variación", "der": "Dispersión relativa a la media"}, {"izq": "Rango intercuartílico", "der": "Dispersión del 50 % central"}, {"izq": "Coeficiente de correlación", "der": "Relación lineal entre dos variables"}], distractores=["Frecuencia acumulada"])
