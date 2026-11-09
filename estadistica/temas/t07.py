"""Tema 7 · Distribuciones conjuntas."""
import numpy as np
from scipy import integrate

from lib import PROB, Tema, fmt, op

TEMA = t = Tema(7, "Distribuciones conjuntas")

t.apartado("7.1", "Conjunta y marginales", ["f(x, y)", "Marginales f(x) y h(y)"])
t.apartado("7.2", "Condicionales", ["f(y | x)", "E(Y | X = x)"])
t.apartado("7.3", "Covarianza e independencia", ["E(XY)", "Cov y ρ", "f(x, y) = f(x)h(y)"])
t.apartado("7.4", "Combinaciones lineales", ["E(aX + bY)", "V(aX + bY)"])
t.apartado("7.5", "Caso continuo", ["Densidad conjunta", "Integral doble"])

t.formulas("Conjuntas", ["$f(x) = \\sum_y f(x,y)$", "$f(y|x) = f(x,y)/f(x)$", "$Cov = E(XY) - E(X)E(Y)$", "$\\rho = Cov/(\\sigma_X\\sigma_Y)$"])
t.formulas("Combinaciones", ["$E(aX+bY) = aE(X)+bE(Y)$", "$V(aX+bY) = a^2V(X)+b^2V(Y)+2ab\\,Cov$"])


def tabla_conjunta(P, xs, ys, nx="X", ny="Y"):
    return [[f"{nx} \\ {ny}", *map(str, ys)], *[[str(x), *[fmt(v, 2) for v in fila]] for x, fila in zip(xs, P)]]


def momentos(P, xs, ys):
    xs, ys = np.array(xs, float), np.array(ys, float)
    fx, hy = P.sum(1), P.sum(0)
    EX, EY = xs @ fx, ys @ hy
    EXY = xs @ P @ ys
    VX, VY = xs**2 @ fx - EX**2, ys**2 @ hy - EY**2
    return fx, hy, EX, EY, EXY, VX, VY, EXY - EX * EY


# Fallas de dos componentes de un auto en el primer año
P1 = np.array([[0.30, 0.10, 0.05], [0.15, 0.20, 0.05], [0.05, 0.05, 0.05]])
x1 = y1 = [0, 1, 2]
fx, hy, EX, EY, EXY, VX, VY, cov = momentos(P1, x1, y1)
tab1 = tabla_conjunta(P1, x1, y1)

t.numerica("Fácil", "7.1", "Lee la tabla conjunta",
    "$X$ = fallas eléctricas e $Y$ = fallas mecánicas de un auto en su primer año:",
    [("a) $P(X = 1, Y = 1)$", P1[1, 1], PROB), ("b) $P(X = Y)$", np.trace(P1), PROB), ("c) $P(X + Y \\le 1)$", P1[0, 0] + P1[0, 1] + P1[1, 0], PROB)],
    tabla=tab1,
    solucion="a) 0,20. b) $0{,}30 + 0{,}20 + 0{,}05 = 0{,}55$. c) $f(0,0) + f(0,1) + f(1,0) = 0{,}55$.")

t.numerica("Fácil", "7.1", "Marginales",
    "Con la misma tabla de fallas eléctricas ($X$) y mecánicas ($Y$):",
    [("a) $P(X = 0)$", fx[0], PROB), ("b) $P(Y = 2)$", hy[2], PROB), ("c) $E(X)$", EX, PROB), ("d) $E(Y)$", EY, PROB)],
    tabla=tab1,
    solucion=f"$f(x)$: {fmt(fx[0],2)}; {fmt(fx[1],2)}; {fmt(fx[2],2)}. $h(y)$: {fmt(hy[0],2)}; {fmt(hy[1],2)}; {fmt(hy[2],2)}. c) $E(X) = {fmt(EX)}$. d) $E(Y) = {fmt(EY)}$.")

t.numerica("Intermedio", "7.2", "Distribución condicional",
    "Con la tabla de fallas: si un auto tuvo exactamente 1 falla eléctrica ($X = 1$), ¿cómo se distribuye $Y$?",
    [("a) $P(Y = 0 \\mid X = 1)$", P1[1, 0] / fx[1], PROB), ("b) $P(Y \\ge 1 \\mid X = 1)$", (P1[1, 1] + P1[1, 2]) / fx[1], PROB), ("c) $E(Y \\mid X = 1)$", (np.array(y1) * P1[1]).sum() / fx[1], PROB)],
    tabla=tab1,
    solucion=f"$f(1) = {fmt(fx[1],2)}$. a) $0{{,}}15/0{{,}}40 = {fmt(P1[1,0]/fx[1])}$. b) $(0{{,}}20 + 0{{,}}05)/0{{,}}40 = {fmt(0.25/0.4)}$. c) $(0 \\cdot 0{{,}}15 + 1 \\cdot 0{{,}}20 + 2 \\cdot 0{{,}}05)/0{{,}}40 = {fmt(0.3/0.4)}$.")

t.numerica("Intermedio", "7.3", "Covarianza y correlación",
    "Con la tabla de fallas eléctricas ($X$) y mecánicas ($Y$):",
    [("a) $E(XY)$", EXY, PROB), ("b) $\\text{Cov}(X, Y)$", cov, PROB), ("c) $\\rho$", cov / np.sqrt(VX * VY), PROB)],
    tabla=tab1,
    solucion=f"a) $E(XY) = 1(0{{,}}20) + 2(0{{,}}05) + 2(0{{,}}05) + 4(0{{,}}05) = {fmt(EXY)}$. b) ${fmt(EXY)} - {fmt(EX)}({fmt(EY)}) = {fmt(cov)}$. c) $V(X) = {fmt(VX)}$, $V(Y) = {fmt(VY)}$; $\\rho = {fmt(cov/np.sqrt(VX*VY))}$.")

t.opcion("Intermedio", "7.3", "¿Son independientes?",
    "Con la tabla de fallas, ¿$X$ e $Y$ son independientes?",
    [f"No: $f(0,0) = 0{{,}}30$ pero $f(0)\\,h(0) = {fmt(fx[0]*hy[0])}$", "Sí, porque las marginales suman 1", "Sí, porque $\\text{Cov} > 0$", "No se puede saber sin las condicionales"], 0,
    tabla=tab1,
    solucion=f"Para ser independientes, $f(x,y) = f(x)h(y)$ en todas las celdas. En $(0,0)$: ${fmt(fx[0],2)} \\times {fmt(hy[0],2)} = {fmt(fx[0]*hy[0])} \\ne 0{{,}}30$. Son dependientes.")

P2 = np.outer([0.6, 0.4], [0.3, 0.5, 0.2])
t.opcion("Intermedio", "7.3", "Una tabla independiente",
    "En esta tabla, ¿$X$ e $Y$ son independientes?",
    ["Sí: cada celda es el producto de sus marginales", "No: las filas son distintas", "No: $\\text{Cov}$ no se puede calcular", "Sí, porque $X$ solo toma dos valores"], 0,
    tabla=tabla_conjunta(P2, [0, 1], [0, 1, 2]),
    solucion="Marginales: $f(x) = 0{,}6;\\ 0{,}4$ y $h(y) = 0{,}3;\\ 0{,}5;\\ 0{,}2$. Cada celda cumple $f(x,y) = f(x)h(y)$; por ejemplo $0{,}18 = 0{,}6 \\times 0{,}3$. Son independientes y su covarianza es 0.")

# ---------------- 7.4 ----------------
t.numerica("Intermedio", "7.4", "Costo de reparación",
    "Cada falla eléctrica cuesta 120 dólares y cada mecánica 300. Costo anual: $C = 120X + 300Y$, con la tabla de fallas.",
    [("a) $E(C)$", 120 * EX + 300 * EY, 0.01, "dólares"), ("b) $V(C)$", 120**2 * VX + 300**2 * VY + 2 * 120 * 300 * cov, 0.5), ("c) $\\sigma_C$", np.sqrt(120**2 * VX + 300**2 * VY + 2 * 120 * 300 * cov), 0.01, "dólares")],
    tabla=tab1,
    solucion=f"a) $120({fmt(EX)}) + 300({fmt(EY)}) = {fmt(120*EX + 300*EY, 2)}$. b) $120^2({fmt(VX)}) + 300^2({fmt(VY)}) + 2(120)(300)({fmt(cov)}) = {fmt(120**2*VX + 300**2*VY + 72000*cov, 2)}$. c) ${fmt(np.sqrt(120**2*VX + 300**2*VY + 72000*cov), 2)}$.")

t.numerica("Fácil", "7.4", "Suma de independientes",
    "El tiempo de la etapa A tiene media 20 min y desviación 4 min; el de la etapa B, media 35 min y desviación 3 min. Son independientes. $T = A + B$.",
    [("a) $E(T)$", 55, 0.001, "min"), ("b) $\\sigma_T$", 5, 0.001, "min"), ("c) $\\sigma$ de $A - B$", 5, 0.001, "min")],
    solucion="a) $20 + 35 = 55$. b) $V = 16 + 9 = 25$, $\\sigma = 5$. c) También $V(A - B) = 16 + 9 = 25$: las varianzas siempre se suman cuando son independientes.")

# ---------------- 7.5 ----------------
f = lambda y, x: 6 * x * y**2
t.numerica("Avanzado", "7.5", "Densidad conjunta continua",
    "$f(x, y) = 6xy^2$ para $0 \\le x \\le 1$ y $0 \\le y \\le 1$.",
    [("a) $P(X < 0{,}5,\\ Y < 0{,}5)$", integrate.dblquad(f, 0, 0.5, 0, 0.5)[0], PROB), ("b) $E(X)$", integrate.dblquad(lambda y, x: x * f(y, x), 0, 1, 0, 1)[0], PROB), ("c) $E(XY)$", integrate.dblquad(lambda y, x: x * y * f(y, x), 0, 1, 0, 1)[0], PROB)],
    solucion=f"Marginales: $f_X(x) = 2x$ y $f_Y(y) = 3y^2$; como $f = f_X f_Y$, son independientes. a) $\\int_0^{{0,5}} 2x\\,dx \\int_0^{{0,5}} 3y^2\\,dy = 0{{,}}25 \\times 0{{,}}125 = {fmt(0.25*0.125)}$. b) $E(X) = 2/3 = {fmt(2/3)}$. c) $E(XY) = E(X)E(Y) = (2/3)(3/4) = 0{{,}}5$.")

# ---------------- Tareas ----------------
P3 = np.array([[0.10, 0.05, 0.00], [0.10, 0.25, 0.10], [0.05, 0.15, 0.20]])
m3 = momentos(P3, [1, 2, 3], [1, 2, 3])
t.numerica("Intermedio", "7.3", "Tarea: calificación de dos jueces",
    "Dos jueces califican los proyectos de una feria con 1, 2 o 3 estrellas. $X$ = estrellas del juez A, $Y$ = del juez B:",
    [("a) $E(X)$", m3[2], PROB), ("b) $\\text{Cov}(X, Y)$", m3[7], PROB), ("c) $\\rho$", m3[7] / np.sqrt(m3[5] * m3[6]), PROB), ("d) $P(X = Y)$", np.trace(P3), PROB)],
    tabla=tabla_conjunta(P3, [1, 2, 3], [1, 2, 3]),
    solucion=f"Marginales $f(x)$: {', '.join(fmt(v,2) for v in m3[0])}; $h(y)$: {', '.join(fmt(v,2) for v in m3[1])}. a) {fmt(m3[2])}. b) $E(XY) = {fmt(m3[4])}$, Cov $= {fmt(m3[7])}$. c) {fmt(m3[7]/np.sqrt(m3[5]*m3[6]))}. d) {fmt(np.trace(P3))}: los jueces coinciden en el 55 % de los proyectos.",
    tarea=True)

t.abierta("Intermedio", "7.3", "Tarea: interpreta la asociación",
    "Con los resultados de la tarea de los dos jueces, escribe un párrafo para los organizadores: ¿los jueces califican de forma parecida? Usa la correlación y la probabilidad de coincidir. ¿Son independientes sus calificaciones?",
    solucion="ρ positiva moderada-fuerte: cuando un juez da más estrellas, el otro también tiende a hacerlo; coinciden en el 55 % de los casos. No son independientes (por ejemplo, $f(1,3) = 0$ pero $f(1)h(3) > 0$).",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("numerica", "Si $E(X) = 2$, $E(Y) = 3$ y $E(XY) = 7$, ¿cuánto vale $\\text{Cov}(X, Y)$?", valor=1, margen=0)
t.pregunta("vf", "Si $\\text{Cov}(X, Y) = 0$, entonces $X$ e $Y$ son independientes.", correcta=False, comentario="La covarianza solo mide relación lineal. Independencia implica covarianza 0, pero no al revés.")
t.pregunta("numerica", "$V(X) = 4$, $V(Y) = 9$, $\\text{Cov}(X,Y) = 2$. ¿Cuánto vale $V(X + Y)$?", valor=17, margen=0)
t.pregunta("opcion", "Para obtener la marginal $f(x)$ de una tabla conjunta se:", opciones=op("Suman las probabilidades de cada fila", "Multiplican las filas por las columnas", "Divide cada celda para el total de su columna", "Toma la diagonal de la tabla"))
t.pregunta("numerica", "$X$ e $Y$ son independientes con $V(X) = 5$ y $V(Y) = 3$. ¿Cuánto vale $V(2X - Y)$?", valor=23, margen=0)
