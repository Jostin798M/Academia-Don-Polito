"""Tema 11 · Regresión lineal simple."""
import numpy as np
from scipy import stats

from lib import Tema, fmt, op

TEMA = t = Tema(11, "Regresión lineal simple")

t.apartado("11.1", "El modelo", ["Y = β₀ + β₁x + ε", "Supuestos"])
t.apartado("11.2", "Mínimos cuadrados", ["b₁ = Sxy/Sxx", "Interpretar b₀ y b₁"])
t.apartado("11.3", "Ajuste y ANOVA", ["R²", "SCT = SCR + SCE", "F"])
t.apartado("11.4", "Inferencia sobre la pendiente", ["t = b₁/ee(b₁)", "IC de β₁"])
t.apartado("11.5", "Estimación y predicción", ["IC de la media", "Intervalo de predicción"])
t.apartado("11.6", "Supuestos y diagnóstico", ["Residuos", "Q-Q de residuos"])

t.formulas("Recta", ["$b_1 = S_{xy}/S_{xx}$", "$b_0 = \\bar{y} - b_1\\bar{x}$", "$R^2 = SCR/SCT$", "$s^2 = SCE/(n-2)$"])
t.formulas("Inferencia", ["$t = b_1/(s/\\sqrt{S_{xx}})$", "$\\hat{y}_0 \\pm t\\,s\\sqrt{\\frac{1}{n}+\\frac{(x_0-\\bar{x})^2}{S_{xx}}}$", "$\\hat{y}_0 \\pm t\\,s\\sqrt{1+\\frac{1}{n}+\\frac{(x_0-\\bar{x})^2}{S_{xx}}}$"])


def regresion(x, y):
    x, y = np.array(x, float), np.array(y, float)
    n = len(x); xm, ym = x.mean(), y.mean()
    Sxx = ((x - xm) ** 2).sum(); Sxy = ((x - xm) * (y - ym)).sum(); SCT = ((y - ym) ** 2).sum()
    b1 = Sxy / Sxx; b0 = ym - b1 * xm
    SCE = ((y - b0 - b1 * x) ** 2).sum(); SCR = SCT - SCE
    s = np.sqrt(SCE / (n - 2))
    return dict(n=n, xm=xm, ym=ym, Sxx=Sxx, Sxy=Sxy, SCT=SCT, SCR=SCR, SCE=SCE, b0=b0, b1=b1, s=s, R2=SCR / SCT, ee1=s / np.sqrt(Sxx))


def tabla_xy(nx, ny, x, y):
    return [[nx, ny], *[[f"{a:g}", f"{b:g}"] for a, b in zip(x, y)]]


# Horas de estudio y nota del examen
xh = [1, 2, 2, 3, 4, 5, 5, 6, 7, 8]
yh = [52, 58, 61, 63, 70, 72, 76, 79, 85, 88]
R = regresion(xh, yh)
tab = tabla_xy("Horas de estudio", "Nota", xh, yh)

t.opcion("Fácil", "11.1", "Variable respuesta",
    "Se quiere predecir el consumo de energía de una casa a partir de su área en m². En la regresión, la variable respuesta $Y$ es:",
    ["El consumo de energía", "El área", "El número de casas", "El error ε"], 0,
    solucion="Se predice el consumo a partir del área: el consumo es la respuesta $Y$ y el área, la explicativa $x$.")

t.numerica("Intermedio", "11.2", "Ajusta la recta",
    "Horas de estudio y nota de 10 estudiantes:",
    [("a) $S_{xx}$", R["Sxx"], 0.01), ("b) $S_{xy}$", R["Sxy"], 0.01), ("c) Pendiente $b_1$", R["b1"], 0.002), ("d) Intercepto $b_0$", R["b0"], 0.01)],
    tabla=tab,
    solucion=f"$\\bar{{x}} = {fmt(R['xm'])}$, $\\bar{{y}} = {fmt(R['ym'])}$. $S_{{xx}} = {fmt(R['Sxx'])}$, $S_{{xy}} = {fmt(R['Sxy'])}$. $b_1 = {fmt(R['b1'])}$ y $b_0 = {fmt(R['ym'])} - {fmt(R['b1'])}({fmt(R['xm'])}) = {fmt(R['b0'])}$.")

t.opcion("Fácil", "11.2", "Interpreta la pendiente",
    f"Con la recta $\\hat{{y}} = {fmt(R['b0'], 2)} + {fmt(R['b1'], 2)}x$ (nota según horas de estudio), la pendiente significa:",
    [f"Por cada hora adicional de estudio, la nota aumenta en promedio {fmt(R['b1'], 2)} puntos", f"Un estudiante que no estudia saca {fmt(R['b1'], 2)}", "Las horas explican la nota en un 100 %", f"La nota media es {fmt(R['b1'], 2)}"], 0,
    tabla=tab,
    solucion="La pendiente es el cambio promedio de $Y$ por cada unidad de $x$.")

t.numerica("Fácil", "11.2", "Predice con la recta",
    "Una recta de regresión entre la temperatura ($x$, °C) y las ventas de helados ($y$, unidades) es $\\hat{y} = -120 + 9{,}5x$.",
    [("a) Ventas estimadas con 30 °C", -120 + 9.5 * 30, 0.001, "unidades"), ("b) Residuo de un día con 30 °C y 160 ventas", 160 - (-120 + 9.5 * 30), 0.001)],
    solucion="a) $-120 + 9{,}5(30) = 165$. b) $e = 160 - 165 = -5$: ese día se vendió menos que lo estimado.")

t.numerica("Intermedio", "11.3", "R² y error típico",
    "Con los datos de horas de estudio y nota:",
    [("a) $SCE$", R["SCE"], 0.05), ("b) $R^2$", R["R2"], 0.001), ("c) $s$", R["s"], 0.005)],
    tabla=tab,
    solucion=f"$SCT = {fmt(R['SCT'])}$, $SCE = {fmt(R['SCE'])}$, $SCR = {fmt(R['SCR'])}$. $R^2 = {fmt(R['R2'])}$: el {fmt(R['R2']*100, 1)} % de la variación de la nota se explica por las horas de estudio. $s = \\sqrt{{SCE/8}} = {fmt(R['s'])}$.")

t.numerica("Intermedio", "11.3", "Completa la tabla ANOVA",
    "En una regresión simple con $n = 22$ se obtuvo $SCR = 480$ y $SCT = 680$.",
    [("a) $SCE$", 200, 0.001), ("b) $CME$", 200 / 20, 0.001), ("c) $F$", 480 / 10, 0.001), ("d) $R^2$", 480 / 680, 0.0005)],
    solucion="a) $680 - 480 = 200$. b) $200/20 = 10$. c) $CMR = 480/1$; $F = 480/10 = 48$. d) $480/680 = 0{,}7059$.")

tt = R["b1"] / R["ee1"]
t.numerica("Intermedio", "11.4", "¿Es significativa la pendiente?",
    "Con los datos de horas de estudio y nota, prueba $H_0: \\beta_1 = 0$ con α = 0,05.",
    [("a) $ee(b_1)$", R["ee1"], 0.002), ("b) Estadístico $t$", tt, 0.05), ("c) Límite inferior del IC 95 % de $\\beta_1$", R["b1"] - stats.t.ppf(0.975, 8) * R["ee1"], 0.01), ("d) Límite superior", R["b1"] + stats.t.ppf(0.975, 8) * R["ee1"], 0.01)],
    tabla=tab,
    solucion=f"$ee(b_1) = {fmt(R['s'])}/\\sqrt{{{fmt(R['Sxx'])}}} = {fmt(R['ee1'])}$. $t = {fmt(tt, 2)}$, crítico 2,306: se rechaza $H_0$. IC: ${fmt(R['b1'])} \\pm 2{{,}}306({fmt(R['ee1'])})$.")

t.opcion("Intermedio", "11.4", "Lee la salida de software",
    "Una salida de regresión muestra para la pendiente: coeficiente 0,85, error estándar 0,52, t = 1,63, valor p = 0,12. Con α = 0,05:",
    ["No hay evidencia de relación lineal significativa entre las variables", "La relación es significativa porque la pendiente es positiva", "El modelo explica el 85 % de la variación", "Se rechaza $H_0: \\beta_1 = 0$"], 0,
    solucion="Valor p = 0,12 > 0,05: no se rechaza $H_0$. La pendiente estimada es positiva, pero no se distingue de 0 con estos datos.")

x0 = 4.5
y0 = R["b0"] + R["b1"] * x0
tc = stats.t.ppf(0.975, 8)
sm = R["s"] * np.sqrt(1 / R["n"] + (x0 - R["xm"]) ** 2 / R["Sxx"])
sp = R["s"] * np.sqrt(1 + 1 / R["n"] + (x0 - R["xm"]) ** 2 / R["Sxx"])
t.numerica("Avanzado", "11.5", "Estima y predice",
    "Con los datos de horas de estudio y nota, para estudiantes que estudian 4,5 horas:",
    [("a) $\\hat{y}_0$", y0, 0.01), ("b) Límite superior del IC 95 % de la nota media", y0 + tc * sm, 0.03), ("c) Límite superior del intervalo de predicción del 95 %", y0 + tc * sp, 0.03)],
    tabla=tab,
    solucion=f"$\\hat{{y}}_0 = {fmt(y0)}$. IC de la media: ${fmt(y0)} \\pm 2{{,}}306({fmt(sm)})$ = $({fmt(y0-tc*sm, 2)};\\ {fmt(y0+tc*sm, 2)})$. Predicción: ${fmt(y0)} \\pm 2{{,}}306({fmt(sp)})$ = $({fmt(y0-tc*sp, 2)};\\ {fmt(y0+tc*sp, 2)})$, más ancho.")

t.opcion("Fácil", "11.5", "¿Qué intervalo usar?",
    "Un estudiante quiere saber entre qué valores estará **su** nota si estudia 6 horas. Debe usar:",
    ["El intervalo de predicción", "El intervalo de confianza para la media", "El IC de la pendiente", "El $R^2$"], 0,
    solucion="Es un individuo, no el promedio de todos los que estudian 6 horas: intervalo de predicción.")

t.opcion("Intermedio", "11.6", "Lee los residuos",
    "En el gráfico de residuos frente a valores ajustados, los residuos forman un embudo: cerca de 0 para valores bajos de $\\hat{y}$ y cada vez más dispersos para valores altos. Esto indica:",
    ["Que la varianza del error no es constante", "Que la relación no es lineal", "Que los errores no son normales", "Que el modelo es perfecto"], 0,
    solucion="La dispersión de los residuos crece con $\\hat{y}$: falla el supuesto de varianza constante (homocedasticidad).")

t.abierta("Intermedio", "11.6", "Correlación no es causa en regresión",
    "Un estudio encuentra $R^2 = 0{,}81$ entre el número de bomberos enviados a un incendio y los daños en dólares. Un concejal propone enviar menos bomberos para reducir los daños. Explica el error.",
    solucion="La regresión muestra asociación, no causalidad. Hay una tercera variable, el tamaño del incendio, que aumenta tanto los bomberos enviados como los daños.")

# ---------------- Tareas ----------------
xa = [20, 25, 30, 35, 40, 45, 50, 55]
ya = [180, 205, 235, 248, 280, 302, 320, 352]
Ra = regresion(xa, ya)
t.numerica("Intermedio", "11.3", "Tarea: área y precio de departamentos",
    "Área (m²) y arriendo mensual (dólares) de 8 departamentos:",
    [("a) $b_1$", Ra["b1"], 0.002), ("b) $b_0$", Ra["b0"], 0.05), ("c) $R^2$", Ra["R2"], 0.001), ("d) Arriendo estimado para 42 m²", Ra["b0"] + Ra["b1"] * 42, 0.05, "dólares")],
    tabla=tabla_xy("Área (m²)", "Arriendo", xa, ya),
    solucion=f"$b_1 = {fmt(Ra['b1'])}$, $b_0 = {fmt(Ra['b0'])}$, $R^2 = {fmt(Ra['R2'])}$. Para 42 m²: ${fmt(Ra['b0'] + Ra['b1']*42, 2)}$ dólares.",
    tarea=True)

t.abierta("Avanzado", "11.6", "Tarea: análisis completo",
    "Con los datos de área y arriendo, presenta: gráfico de dispersión, recta, interpretación de $b_0$ y $b_1$, $R^2$, prueba de la pendiente, un intervalo de predicción para un departamento de 42 m² y el análisis de residuos. Puedes usar Python. Termina con una recomendación para alguien que quiere arrendar.",
    solucion="Se evalúa la correcta interpretación (cada m² adicional suma unos 4,8 dólares al arriendo), la significancia de la pendiente, el uso del intervalo de predicción (no el de la media) y la revisión de los supuestos.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("numerica", "Si $S_{xy} = 60$ y $S_{xx} = 15$, ¿cuánto vale $b_1$?", valor=4, margen=0)
t.pregunta("numerica", "Con $\\bar{x} = 5$, $\\bar{y} = 30$ y $b_1 = 4$, ¿cuánto vale $b_0$?", valor=10, margen=0)
t.pregunta("vf", "En regresión simple, si $r = -0{,}9$, entonces $R^2 = 0{,}81$.", correcta=True)
t.pregunta("opcion", "El intervalo de predicción para un valor individual, comparado con el IC de la media en el mismo $x_0$, es:", opciones=op("Más ancho", "Más angosto", "Igual", "No se puede comparar"))
t.pregunta("opcion", "$R^2 = 0{,}64$ significa que:", opciones=op("El 64 % de la variación de Y se explica por su relación lineal con x", "La pendiente es 0,64", "La correlación es 0,64", "El 64 % de las predicciones es correcto"))
t.pregunta("numerica", "En una regresión simple con $n = 20$, ¿cuántos grados de libertad tiene el error?", valor=18, margen=0)
