"""Tema 12 · Regresión lineal múltiple."""
import numpy as np
from scipy import stats

from lib import Tema, fmt, op

TEMA = t = Tema(12, "Regresión lineal múltiple")

t.apartado("12.1", "El modelo lineal general", ["Y = β₀ + β₁x₁ + … + βₖxₖ + ε", "Forma matricial"])
t.apartado("12.2", "Interpretación", ["Manteniendo lo demás constante", "Predicción"])
t.apartado("12.3", "R² y R² ajustado", ["Comparar modelos"])
t.apartado("12.4", "Pruebas F y t", ["F global", "t individual"])
t.apartado("12.5", "Multicolinealidad e indicadoras", ["VIF", "Variables dummy"])
t.apartado("12.6", "Supuestos y salidas de software", ["Residuos", "Conclusiones"])

t.formulas("Ajuste", ["$R^2 = SCR/SCT$", "$R^2_{aj} = 1 - (1-R^2)\\frac{n-1}{n-k-1}$", "$CME = SCE/(n-k-1)$"])
t.formulas("Pruebas", ["$F = \\frac{SCR/k}{SCE/(n-k-1)}$", "$t = b_j/ee(b_j)$, gl $= n-k-1$", "$VIF_j = 1/(1-R_j^2)$"])

# Salida de un modelo: consumo eléctrico mensual (kWh) de 24 hogares
salida = [["Variable", "Coeficiente", "Error estándar", "t", "Valor p"],
          ["Intercepto", "42.50", "18.20", "2.34", "0.030"],
          ["Personas", "38.10", "6.40", "5.95", "< 0.001"],
          ["Área (m²)", "0.92", "0.31", "2.97", "0.008"],
          ["Aire acondicionado (1 = sí)", "85.30", "21.70", "3.93", "< 0.001"],
          ["Edad del refrigerador (años)", "1.15", "1.40", "0.82", "0.421"]]
n, k = 24, 4

t.numerica("Fácil", "12.2", "Predice con el modelo",
    "Con la salida del modelo de consumo eléctrico (kWh al mes), estima el consumo de un hogar de 4 personas, 90 m², con aire acondicionado y refrigerador de 6 años.",
    [("Consumo estimado", 42.5 + 38.1 * 4 + 0.92 * 90 + 85.3 + 1.15 * 6, 0.05, "kWh")],
    tabla=salida,
    solucion=f"$42{{,}}5 + 38{{,}}1(4) + 0{{,}}92(90) + 85{{,}}3(1) + 1{{,}}15(6) = {fmt(42.5 + 38.1*4 + 0.92*90 + 85.3 + 1.15*6, 2)}$ kWh.")

t.opcion("Fácil", "12.2", "Interpreta un coeficiente",
    "En el modelo de consumo eléctrico, el coeficiente 38,10 de «Personas» significa:",
    ["Con la misma área, aire acondicionado y edad del refrigerador, cada persona adicional aumenta el consumo medio en 38,1 kWh", "Cada persona consume 38,1 kWh en total", "El consumo de un hogar de una persona es 38,1 kWh", "El 38,1 % del consumo se debe a las personas"], 0,
    tabla=salida,
    solucion="En regresión múltiple, cada coeficiente es el cambio medio de $Y$ por una unidad de su variable, manteniendo constantes las demás.")

t.opcion("Intermedio", "12.5", "Variable indicadora",
    "En el modelo de consumo, el coeficiente 85,30 de «Aire acondicionado (1 = sí)» se interpreta como:",
    ["Un hogar con aire acondicionado consume en promedio 85,3 kWh más que uno sin él, con las demás variables iguales", "El aire acondicionado consume 85,3 kWh por hora", "El 85,3 % de los hogares tiene aire acondicionado", "Un hogar sin aire acondicionado consume 85,3 kWh"], 0,
    tabla=salida,
    solucion="Es una variable indicadora: su coeficiente es la diferencia media entre la categoría 1 (con aire) y la de referencia (sin aire), a igualdad del resto.")

t.opcion("Intermedio", "12.4", "¿Qué variable sobra?",
    "Con α = 0,05, según la salida del modelo de consumo, ¿qué variable no aporta significativamente?",
    ["La edad del refrigerador (valor p 0,421)", "El número de personas", "El área", "El aire acondicionado"], 0,
    tabla=salida,
    solucion="Solo la edad del refrigerador tiene valor p > 0,05: dado el resto de variables, no hay evidencia de que su coeficiente sea distinto de 0.")

SCT, SCE = 186400, 41200
R2 = 1 - SCE / SCT
t.numerica("Intermedio", "12.4", "Completa la ANOVA",
    "Para el mismo modelo de consumo ($n = 24$, $k = 4$) se sabe que $SCT = 186\\,400$ y $SCE = 41\\,200$.",
    [("a) $SCR$", SCT - SCE, 0.5), ("b) $F$", ((SCT - SCE) / k) / (SCE / (n - k - 1)), 0.02), ("c) $R^2$", R2, 0.0005), ("d) $R^2$ ajustado", 1 - (1 - R2) * (n - 1) / (n - k - 1), 0.0005)],
    solucion=f"a) $186\\,400 - 41\\,200 = 145\\,200$. b) $CMR = 145\\,200/4 = 36\\,300$; $CME = 41\\,200/19 = {fmt(41200/19, 2)}$; $F = {fmt((145200/4)/(41200/19), 2)}$. c) $R^2 = {fmt(R2)}$. d) $1 - (1 - {fmt(R2)})\\cdot 23/19 = {fmt(1 - (1-R2)*23/19)}$.")

t.numerica("Fácil", "12.4", "Valor crítico de la F",
    "Para la prueba F global del modelo de consumo ($n = 24$, $k = 4$) con α = 0,05:",
    [("a) gl del numerador", 4, 0), ("b) gl del denominador", 19, 0), ("c) Valor crítico", stats.f.ppf(0.95, 4, 19), 0.003)],
    solucion=f"$k = 4$ y $n - k - 1 = 19$. $F_{{0{{,}}05;\\,4,\\,19}} = {fmt(stats.f.ppf(0.95,4,19), 3)}$. Como $F = {fmt((145200/4)/(41200/19), 2)}$ lo supera, el modelo es significativo.")

t.numerica("Intermedio", "12.3", "Compara modelos",
    "Con $n = 30$: el modelo A tiene 2 variables y $R^2 = 0{,}780$; el modelo B tiene 6 variables y $R^2 = 0{,}795$.",
    [("a) $R^2$ ajustado de A", 1 - 0.22 * 29 / 27, 0.0005), ("b) $R^2$ ajustado de B", 1 - 0.205 * 29 / 23, 0.0005)],
    solucion=f"a) $1 - 0{{,}}22 \\cdot 29/27 = {fmt(1 - 0.22*29/27)}$. b) $1 - 0{{,}}205 \\cdot 29/23 = {fmt(1 - 0.205*29/23)}$. El A tiene mayor $R^2$ ajustado: las 4 variables extra de B no compensan.")

t.numerica("Intermedio", "12.5", "Calcula el VIF",
    "Al regresar la variable «ingreso» sobre las demás variables explicativas se obtuvo $R_j^2 = 0{,}88$.",
    [("VIF del ingreso", 1 / (1 - 0.88), 0.01)],
    solucion=f"$VIF = 1/(1 - 0{{,}}88) = {fmt(1/0.12, 2)}$: mayor que 5, hay multicolinealidad preocupante.")

t.opcion("Intermedio", "12.5", "Síntoma de multicolinealidad",
    "Un modelo tiene prueba F muy significativa y $R^2 = 0{,}92$, pero ninguna variable tiene t significativa. La explicación más probable es:",
    ["Multicolinealidad: las variables explicativas están muy correlacionadas entre sí", "El modelo no sirve", "Los errores no son normales", "Hay muy pocas variables"], 0,
    solucion="Las variables juntas explican mucho (F), pero comparten la misma información, así que ninguna aporta por separado: errores estándar inflados.")

t.numerica("Fácil", "12.5", "Cuántas indicadoras",
    "Se quiere incluir la variable «región» con 4 categorías (Costa, Sierra, Amazonía, Galápagos).",
    [("Número de variables indicadoras", 3, 0)],
    solucion="Con $c$ categorías se usan $c - 1 = 3$ indicadoras; la cuarta región queda como referencia.")

t.abierta("Avanzado", "12.6", "Escribe las conclusiones",
    "Con la salida del modelo de consumo eléctrico, $R^2_{aj} = 0{,}74$ y $F$ significativa, redacta las conclusiones para una empresa eléctrica: utilidad del modelo, variables importantes, interpretación de dos coeficientes y qué variable quitarías. Menciona qué revisarías antes de usar el modelo.",
    tabla=salida,
    solucion="Modelo útil (F significativa), explica cerca del 74 % de la variación. Personas, área y aire acondicionado son significativas; la edad del refrigerador no y puede retirarse. Interpretar con «manteniendo lo demás constante». Revisar residuos (linealidad, varianza constante, normalidad) y el VIF.")

# ---------------- Cálculo con datos (dos variables) ----------------
x1 = np.array([2, 3, 4, 4, 5, 6, 7, 8], float)
x2 = np.array([1, 3, 2, 4, 3, 5, 4, 6], float)
y = np.array([12, 17, 18, 23, 23, 29, 30, 35], float)
X = np.column_stack([np.ones(8), x1, x2])
b = np.linalg.solve(X.T @ X, X.T @ y)
e = y - X @ b
r2 = 1 - (e**2).sum() / ((y - y.mean()) ** 2).sum()
t.numerica("Avanzado", "12.1", "Ajusta con dos variables",
    "Con los datos, ajusta $\\hat{y} = b_0 + b_1x_1 + b_2x_2$ por mínimos cuadrados (usa Python o la fórmula matricial).",
    [("a) $b_0$", b[0], 0.01), ("b) $b_1$", b[1], 0.005), ("c) $b_2$", b[2], 0.005), ("d) $R^2$", r2, 0.001)],
    tabla=[["x₁", "x₂", "y"], *[[f"{a:g}", f"{c:g}", f"{d:g}"] for a, c, d in zip(x1, x2, y)]],
    solucion=f"$\\hat{{\\beta}} = (X^{{\\mathsf{{T}}}}X)^{{-1}}X^{{\\mathsf{{T}}}}y$: $b_0 = {fmt(b[0])}$, $b_1 = {fmt(b[1])}$, $b_2 = {fmt(b[2])}$, $R^2 = {fmt(r2)}$. En Python: `np.linalg.solve(X.T @ X, X.T @ y)` con una columna de unos.")

# ---------------- Tareas ----------------
t.numerica("Intermedio", "12.2", "Tarea: salario de egresados",
    "Un modelo para el salario inicial (dólares) de egresados es $\\widehat{\\text{salario}} = 520 + 45\\,\\text{promedio} + 110\\,\\text{inglés} + 18\\,\\text{meses de pasantía}$, donde inglés = 1 si tiene certificación.",
    [("a) Salario estimado: promedio 8, con certificación, 6 meses de pasantía", 520 + 45 * 8 + 110 + 18 * 6, 0.01, "dólares"), ("b) Diferencia de salario medio entre tener y no tener la certificación, con lo demás igual", 110, 0.001, "dólares")],
    solucion="a) $520 + 45(8) + 110 + 18(6) = 1098$. b) El coeficiente de la indicadora: 110 dólares.",
    tarea=True)

t.abierta("Avanzado", "12.6", "Tarea: modelo de viviendas",
    "Con los datos de las 15 viviendas del apunte, ajusta en Python el modelo solo con área y antigüedad. Compara su $R^2$ ajustado con el del modelo de tres variables, interpreta los coeficientes, revisa los residuos y concluye qué modelo recomendarías.",
    solucion="El modelo de dos variables tiene un $R^2_{aj}$ muy similar (cerca de 0,99) con coeficientes significativos y sin la multicolinealidad de habitaciones; es preferible por simple.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("opcion", "Para comparar modelos con distinto número de variables se usa:", opciones=op("El $R^2$ ajustado", "El $R^2$", "La suma de cuadrados total", "El número de variables"))
t.pregunta("vf", "Agregar una variable al modelo nunca disminuye el $R^2$.", correcta=True)
t.pregunta("numerica", "Una variable cualitativa con 5 categorías se incluye con cuántas variables indicadoras?", valor=4, margen=0)
t.pregunta("numerica", "Con $n = 40$ y $k = 3$, ¿cuántos grados de libertad tiene el error?", valor=36, margen=0)
t.pregunta("opcion", "La hipótesis nula de la prueba F global es:", opciones=op("Todos los coeficientes de las variables son 0", "Al menos un coeficiente es 0", "El intercepto es 0", "$R^2 = 1$"))
t.pregunta("numerica", "Si $R_j^2 = 0{,}75$, ¿cuánto vale el VIF?", valor=4, margen=0)
