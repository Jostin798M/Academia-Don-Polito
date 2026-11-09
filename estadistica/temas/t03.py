"""Tema 3 · Gráficos y análisis exploratorio."""
import numpy as np

from lib import DESC, PROB, Tema, fmt, op
from temas.t02 import lineal, lista, percentil

TEMA = t = Tema(3, "Gráficos y análisis exploratorio")

t.apartado("3.1", "Histograma, polígono y ojiva", ["Forma de un histograma", "Lectura de una ojiva"])
t.apartado("3.2", "Diagrama de caja", ["Cinco números", "Atípicos con 1,5·RIC", "Comparar grupos"])
t.apartado("3.3", "Gráficos cualitativos", ["Barras y pastel", "Pareto", "Tallo y hojas"])
t.apartado("3.4", "Dispersión", ["Dirección, forma y fuerza", "Relacionar con r"])
t.apartado("3.5", "Análisis exploratorio", ["Resumen con Python", "Gráfico Q-Q"])

t.formulas("Diagrama de caja", ["$RIC = Q_3 - Q_1$", "$L_{inf} = Q_1 - 1.5\\,RIC$", "$L_{sup} = Q_3 + 1.5\\,RIC$"])

# ---------------- 3.1 ----------------
t.opcion("Fácil", "3.1", "Forma del histograma",
    "El histograma del tiempo que tardan los clientes en pagar sus facturas tiene un pico entre 5 y 10 días y una cola larga que llega hasta 60 días. La distribución es:",
    ["Asimétrica positiva: la media será mayor que la mediana", "Asimétrica negativa: la media será menor que la mediana", "Simétrica", "Uniforme"], 0,
    solucion="La cola larga está hacia los valores altos: asimetría positiva. Los pocos clientes que tardan mucho jalan la media hacia arriba, así que $\\bar{x} > Me$.")

oj = [["Límite superior", "Hᵢ"], ["20", "0,08"], ["30", "0,27"], ["40", "0,55"], ["50", "0,81"], ["60", "0,95"], ["70", "1,00"]]
t.numerica("Intermedio", "3.1", "Lee la ojiva",
    "Una ojiva del gasto semanal en comida (dólares) de 200 estudiantes pasa por estos puntos:",
    [("a) Proporción de estudiantes que gasta 40 dólares o menos", 0.55, PROB),
     ("b) Proporción que gasta más de 50 dólares", 1 - 0.81, PROB),
     ("c) Número de estudiantes que gasta entre 30 y 50 dólares", round((0.81 - 0.27) * 200), 0),
     ("d) Mediana aproximada, interpolando entre 30 y 40", 30 + (0.50 - 0.27) / (0.55 - 0.27) * 10, 0.05)],
    tabla=oj,
    solucion=f"a) 0,55. b) $1 - 0{{,}}81 = 0{{,}}19$. c) $(0{{,}}81 - 0{{,}}27)\\cdot 200 = 108$. d) La ojiva cruza 0,50 entre 30 (0,27) y 40 (0,55): $30 + \\frac{{0{{,}}50 - 0{{,}}27}}{{0{{,}}28}}\\cdot 10 = {fmt(30 + 0.23/0.28*10, 2)}$ dólares.")

# ---------------- 3.2 ----------------
s = [42, 47, 51, 45, 49, 53, 44, 48, 50, 46, 52, 88, 43, 47, 49]
q1, q2, q3 = percentil(s, 25), percentil(s, 50), percentil(s, 75)
ric = q3 - q1
t.numerica("Intermedio", "3.2", "Atípicos en las sesiones",
    f"Duración (minutos) de 15 sesiones de tutoría: {lista(s)}\nUsa la regla del curso para los cuartiles.",
    [("a) $Q_1$", q1, DESC, None, [lineal(s, 25)]), ("b) $Q_3$", q3, DESC, None, [lineal(s, 75)]),
     ("c) Límite superior $Q_3 + 1{,}5\\,RIC$", q3 + 1.5 * ric, DESC, None, [lineal(s, 75) + 1.5 * (lineal(s, 75) - lineal(s, 25))]),
     ("d) ¿Cuántos datos son atípicos?", sum(1 for v in s if v < q1 - 1.5 * ric or v > q3 + 1.5 * ric), 0)],
    solucion=f"Ordenados: {sorted(s)}. Posiciones 4, 8 y 12: $Q_1 = {fmt(q1)}$, $Me = {fmt(q2)}$, $Q_3 = {fmt(q3)}$. $RIC = {fmt(ric)}$. $L_{{sup}} = {fmt(q3)} + 1{{,}}5({fmt(ric)}) = {fmt(q3 + 1.5*ric)}$ y $L_{{inf}} = {fmt(q1 - 1.5*ric)}$. Solo 88 queda fuera: 1 atípico.")

cajas = [["Cuartil", "Nacional", "Internacional"], ["Q₁", "180", "95"], ["Mediana", "310", "160"], ["Q₃", "520", "240"]]
t.opcion("Intermedio", "3.2", "Compara dos mercados",
    "Los cuartiles de los ingresos (miles de dólares) de las películas de una productora son los de la tabla. ¿Qué conclusión está bien sustentada?",
    ["Son más populares en el mercado nacional: su mediana (310) y su Q₁ (180) superan a los del internacional (160 y 95)",
     "Son más populares en el internacional, porque su RIC es menor",
     "No se puede comparar sin la media",
     "Son igual de populares, porque los dos mercados tienen tres cuartiles"], 0,
    tabla=cajas,
    solucion="Para comparar el centro se usan los cuartiles: la mediana nacional (310) duplica la internacional (160), e incluso el $Q_1$ nacional supera a la mediana internacional. El RIC habla de la variabilidad, no de cuál mercado tiene ingresos mayores.")

t.numerica("Fácil", "3.2", "Variabilidad con el RIC",
    "Con los mismos cuartiles de los ingresos (miles de dólares):",
    [("a) RIC del mercado nacional", 520 - 180, 0), ("b) RIC del mercado internacional", 240 - 95, 0)],
    tabla=cajas,
    solucion="a) $520 - 180 = 340$. b) $240 - 95 = 145$. El mercado nacional tiene mayor variabilidad en el 50 % central de los ingresos.")

# ---------------- 3.3 ----------------
causas = [("Falla de batería", 46), ("Pantalla rota", 30), ("Software", 14), ("Puerto de carga", 6), ("Otros", 4)]
tot = sum(c for _, c in causas)
t.numerica("Fácil", "3.3", "Pareto de reparaciones",
    "Motivos de 100 reparaciones de celulares en un taller:",
    [("a) Porcentaje acumulado de las dos primeras causas", (46 + 30) / tot * 100, 0.05, "%"),
     ("b) ¿Cuántas causas hacen falta para superar el 80 %?", 3, 0)],
    tabla=[["Causa", "Reparaciones"], *[[c, n] for c, n in causas]],
    solucion="Ordenadas de mayor a menor, los acumulados son 46 %, 76 %, 90 %, 96 % y 100 %. a) 76 %. b) Con tres causas se llega a 90 %: hacen falta 3.")

t.opcion("Fácil", "3.3", "Elige el gráfico",
    "Quieres mostrar cómo se reparte el presupuesto de un hogar entre 4 rubros (vivienda, comida, transporte, otros). Un gráfico adecuado y el menos adecuado son:",
    ["Adecuado: pastel; menos adecuado: histograma", "Adecuado: histograma; menos adecuado: barras", "Adecuado: dispersión; menos adecuado: pastel", "Adecuado: ojiva; menos adecuado: pastel"], 0,
    solucion="Son partes de un todo con pocas categorías: el pastel (o barras) funciona. Un histograma es para una variable cuantitativa continua, no para categorías.")

tallo = [["Tallo", "Hojas"], ["5", "2 7 8"], ["6", "0 3 3 5 9"], ["7", "1 2 4 4 4 8"], ["8", "0 5 6"], ["9", "3"]]
vals = [52, 57, 58, 60, 63, 63, 65, 69, 71, 72, 74, 74, 74, 78, 80, 85, 86, 93]
t.numerica("Intermedio", "3.3", "Lee el tallo y hojas",
    "Notas de un examen (sobre 100) en un diagrama de tallo y hojas (tallo = decenas, hoja = unidades):",
    [("a) Número de estudiantes", len(vals), 0), ("b) Moda", 74, 0), ("c) Mediana", float(np.median(vals)), DESC)],
    tabla=tallo,
    solucion=f"Datos: {vals}. a) {len(vals)}. b) 74 aparece tres veces. c) $n = 18$: promedio de los datos 9 y 10, $(71 + 72)/2 = {fmt(np.median(vals))}$.")

# ---------------- 3.4 ----------------
t.opcion("Fácil", "3.4", "Gráfico y coeficiente",
    "Tres gráficos de dispersión tienen correlaciones 0,95, 0,40 y −0,85. El gráfico P muestra puntos que bajan casi en línea recta. ¿Cuál es su correlación?",
    ["−0,85", "0,95", "0,40", "0"], 0,
    solucion="Bajan (dirección negativa) y casi en línea recta (fuerza alta): −0,85.")

t.opcion("Intermedio", "3.4", "Relación curva",
    "Un gráfico de dispersión muestra una U perfecta: $y$ baja y luego sube con $x$. El coeficiente de correlación de Pearson será:",
    ["Cercano a 0, aunque las variables están muy relacionadas", "Cercano a 1", "Cercano a −1", "Exactamente 1"], 0,
    solucion="$r$ solo mide relación lineal. En una U, la parte que baja y la que sube se compensan y $r \\approx 0$, aunque $y$ depende por completo de $x$.")

# ---------------- 3.5 ----------------
t.opcion("Intermedio", "3.5", "Lee el gráfico Q-Q",
    "En un gráfico Q-Q normal, los puntos siguen la recta en el centro, pero en el extremo derecho se van muy por encima de ella. Esto sugiere:",
    ["Una cola derecha más pesada que la normal (asimetría positiva)", "Datos perfectamente normales", "Una cola izquierda pesada", "Que la media es negativa"], 0,
    solucion="Los cuantiles altos de los datos son mayores que los de la normal: hay valores grandes más extremos de lo esperado, una cola derecha pesada.")

t.abierta("Intermedio", "3.5", "Escribe el análisis exploratorio",
    "Con el diagrama de caja de los tiempos de respuesta de los servidores A y B del apunte (A: Q₁ = 122, Me = 128, Q₃ = 135, un atípico en 210; B: Q₁ = 147, Me = 153, Q₃ = 160, sin atípicos), redacta un párrafo de análisis exploratorio para el área de sistemas: centro, variabilidad, atípicos y recomendación.",
    solucion="A responde más rápido (mediana 128 frente a 153; el Q₃ de A es menor que el Q₁ de B). Ambos tienen RIC = 13 ms, misma variabilidad central. A presentó un atípico de 210 ms que conviene investigar (saturación o error). Recomendación: preferir A, revisando el origen del atípico.")

# ---------------- Tareas ----------------
tt = [12, 15, 14, 18, 13, 16, 15, 17, 14, 35, 16, 13, 15, 14, 19, 2]
t.numerica("Intermedio", "3.2", "Tarea: caja y atípicos",
    f"Minutos de retraso de 16 vuelos: {lista(tt)}\nUsa la regla del curso.",
    [("a) $Q_1$", percentil(tt, 25), DESC, None, [lineal(tt, 25)]), ("b) $Q_3$", percentil(tt, 75), DESC, None, [lineal(tt, 75)]),
     ("c) $L_{inf}$", percentil(tt, 25) - 1.5 * (percentil(tt, 75) - percentil(tt, 25)), DESC, None, [lineal(tt, 25) - 1.5 * (lineal(tt, 75) - lineal(tt, 25))]),
     ("d) ¿Cuántos atípicos hay?", sum(1 for v in tt if v < percentil(tt, 25) - 1.5 * (percentil(tt, 75) - percentil(tt, 25)) or v > percentil(tt, 75) + 1.5 * (percentil(tt, 75) - percentil(tt, 25))), 0)],
    solucion=f"Ordenados: {sorted(tt)}. Posición de $Q_1$: 4,25; de $Q_3$: 12,75. $Q_1 = {fmt(percentil(tt,25))}$, $Q_3 = {fmt(percentil(tt,75))}$. Límites: {fmt(percentil(tt,25) - 1.5*(percentil(tt,75)-percentil(tt,25)))} y {fmt(percentil(tt,75) + 1.5*(percentil(tt,75)-percentil(tt,25)))}. Atípicos: 2 y 35.",
    tarea=True)

t.abierta("Avanzado", "3.5", "Tarea: análisis exploratorio con datos propios",
    "Recolecta al menos 25 datos de una variable cuantitativa de tu entorno (por ejemplo, tiempo de traslado de tus compañeros) junto con una variable cualitativa para formar dos grupos. Presenta: tabla de frecuencias, histograma, diagramas de caja por grupo, medidas de centro y dispersión, atípicos y una conclusión de 5 a 8 líneas. Puedes usar Python.",
    solucion="Se evalúa: datos suficientes y bien descritos; gráficos adecuados; medidas correctas; uso de la regla de atípicos; conclusión que compare grupos con cuartiles y contexto.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("opcion", "En un diagrama de caja, la caja representa:", opciones=op("El 50 % central de los datos", "El 25 % de los datos", "Todos los datos sin atípicos", "La media ± una desviación"))
t.pregunta("numerica", "Si $Q_1 = 20$ y $Q_3 = 32$, ¿cuál es el límite superior para atípicos?", valor=32 + 1.5 * 12, margen=0)
t.pregunta("vf", "En una ojiva, la curva puede bajar si una clase tiene pocos datos.", correcta=False, comentario="La ojiva acumula: nunca baja.")
t.pregunta("opcion", "La mediana está muy cerca de $Q_1$ y el bigote superior es mucho más largo que el inferior. La distribución es:", opciones=op("Asimétrica positiva", "Asimétrica negativa", "Simétrica", "Bimodal"))
t.pregunta("opcion", "Para mostrar qué pocas causas explican la mayoría de los reclamos, se usa:", opciones=op("Diagrama de Pareto", "Histograma", "Gráfico Q-Q", "Diagrama de dispersión"))
t.pregunta("multiple", "¿Qué gráficos son adecuados para una variable cuantitativa continua?", opciones=[{"texto": "Histograma", "correcta": True}, {"texto": "Diagrama de caja", "correcta": True}, {"texto": "Ojiva", "correcta": True}, {"texto": "Gráfico de pastel"}])
