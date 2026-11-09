"""Tema 10 · Pruebas de hipótesis."""
import math

import numpy as np
from scipy import stats

from lib import Tema, fmt, op
from temas.t02 import lista

TEMA = t = Tema(10, "Pruebas de hipótesis")

t.apartado("10.1", "Lógica de una prueba", ["H₀ y H₁", "Unilateral o bilateral", "Los cinco pasos"])
t.apartado("10.2", "Errores y valor p", ["Error tipo I y tipo II", "Significancia α", "Valor p"])
t.apartado("10.3", "Una población", ["Media con z y t", "Proporción", "Varianza"])
t.apartado("10.4", "Dos poblaciones", ["Dos medias", "Dos proporciones", "Dos varianzas"])
t.apartado("10.5", "Ji-cuadrado de independencia", ["Esperados", "gl = (f − 1)(c − 1)"])
t.apartado("10.6", "Bondad de ajuste", ["gl = k − 1 − m"])

t.formulas("Una población", ["$z = \\frac{\\bar{x}-\\mu_0}{\\sigma/\\sqrt{n}}$", "$t = \\frac{\\bar{x}-\\mu_0}{s/\\sqrt{n}}$", "$z = \\frac{\\hat{p}-p_0}{\\sqrt{p_0(1-p_0)/n}}$", "$\\chi^2 = \\frac{(n-1)s^2}{\\sigma_0^2}$"])
t.formulas("Dos poblaciones", ["$t = \\frac{\\bar{x}_1-\\bar{x}_2}{s_p\\sqrt{1/n_1+1/n_2}}$", "$\\bar{p} = \\frac{x_1+x_2}{n_1+n_2}$", "$F = s_1^2/s_2^2$"])
t.formulas("Ji-cuadrado", ["$E_{ij} = \\frac{f_i c_j}{n}$", "$\\chi^2 = \\sum \\frac{(O-E)^2}{E}$"])

EST = 0.02   # estadísticos de prueba
VP = 0.004   # valores p (tabla frente a software)

# ---------------- 10.1 ----------------
t.opcion("Fácil", "10.1", "Plantea las hipótesis",
    "Un fabricante afirma que sus baterías duran en promedio al menos 20 horas. Una organización de consumidores sospecha que duran menos. Las hipótesis son:",
    ["$H_0: \\mu = 20$ y $H_1: \\mu < 20$", "$H_0: \\mu < 20$ y $H_1: \\mu = 20$", "$H_0: \\mu = 20$ y $H_1: \\mu \\ne 20$", "$H_0: \\mu = 20$ y $H_1: \\mu > 20$"], 0,
    solucion="Lo que se quiere probar (duran menos) va en $H_1$; la nula lleva el igual.")

t.opcion("Fácil", "10.1", "¿Bilateral o unilateral?",
    "Se quiere saber si el tiempo medio de entrega **cambió** después de contratar una nueva empresa de transporte. La alternativa es:",
    ["$H_1: \\mu \\ne \\mu_0$", "$H_1: \\mu < \\mu_0$", "$H_1: \\mu > \\mu_0$", "$H_1: \\mu = \\mu_0$"], 0,
    solucion="«Cambió» no dice la dirección: prueba bilateral.")

# ---------------- 10.2 ----------------
t.opcion("Fácil", "10.2", "Error tipo I",
    "Con $H_0$: «el medicamento no tiene efecto», cometer un error tipo I significa:",
    ["Concluir que tiene efecto cuando en realidad no lo tiene", "Concluir que no tiene efecto cuando sí lo tiene", "Usar una muestra pequeña", "Rechazar $H_1$"], 0,
    solucion="Error tipo I: rechazar $H_0$ siendo verdadera. Aquí, declarar efectivo un medicamento que no funciona.")

t.opcion("Intermedio", "10.2", "Decide con el valor p",
    "En una prueba se obtuvo valor p = 0,038. ¿Qué decisión es correcta?",
    ["Se rechaza $H_0$ con α = 0,05, pero no con α = 0,01", "Se rechaza $H_0$ con α = 0,01, pero no con α = 0,05", "Se acepta $H_0$ siempre", "Hay 3,8 % de probabilidad de que $H_0$ sea verdadera"], 0,
    solucion="Se rechaza cuando valor p < α: 0,038 < 0,05 sí; 0,038 < 0,01 no. El valor p no es la probabilidad de que $H_0$ sea verdadera.")

# ---------------- 10.3 ----------------
z1 = (31.2 - 30) / (4 / math.sqrt(50))
t.numerica("Fácil", "10.3", "Media con σ conocida",
    "Un call center dice que la duración media de sus llamadas es 30 s. En 50 llamadas, $\\bar{x} = 31{,}2$ s; se sabe que $\\sigma = 4$ s. ¿La duración media es mayor? Usa α = 0,05.",
    [("a) Estadístico $z$", z1, EST), ("b) Valor p", stats.norm.sf(z1), VP), ("c) ¿Se rechaza $H_0$? Escribe 1 si sí y 0 si no", int(stats.norm.sf(z1) < 0.05), 0)],
    solucion=f"$H_0: \\mu = 30$, $H_1: \\mu > 30$. $z = 1{{,}}2/(4/\\sqrt{{50}}) = {fmt(z1, 2)}$. Valor p $= {fmt(stats.norm.sf(z1))} < 0{{,}}05$: se rechaza; la duración media es mayor que 30 s.")

dd = [52.1, 49.8, 51.4, 53.0, 50.6, 52.7, 51.9, 50.2, 53.4, 51.1]
r = stats.ttest_1samp(dd, 50)
t.numerica("Intermedio", "10.3", "Media con t",
    f"El peso nominal de un producto es 50 g. Pesos de 10 unidades: {lista(dd)}\n¿El peso medio es distinto de 50 g? Usa α = 0,05 y supón normalidad.",
    [("a) Estadístico $t$", r.statistic, EST), ("b) Valor crítico (positivo)", stats.t.ppf(0.975, 9), 0.002), ("c) Valor p", r.pvalue, VP)],
    solucion=f"$\\bar{{x}} = {fmt(np.mean(dd))}$, $s = {fmt(np.std(dd, ddof=1))}$. $t = {fmt(r.statistic, 3)}$ con 9 gl; críticos $\\pm 2{{,}}262$. Valor p $= {fmt(r.pvalue)}$: se rechaza $H_0$, el peso medio supera los 50 g.")

zp = (0.18 - 0.25) / math.sqrt(0.25 * 0.75 / 200)
t.numerica("Intermedio", "10.3", "Proporción",
    "Antes de una campaña, el 25 % de los clientes abandonaba el carrito de compras. Tras la campaña, abandonaron 36 de 200. ¿Bajó la tasa de abandono? α = 0,05.",
    [("a) Estadístico $z$", zp, EST), ("b) Valor p", stats.norm.cdf(zp), VP)],
    solucion=f"$\\hat{{p}} = 0{{,}}18$. $z = (0{{,}}18 - 0{{,}}25)/\\sqrt{{0{{,}}25(0{{,}}75)/200}} = {fmt(zp, 2)}$. Valor p $= P(Z < {fmt(zp,2)}) = {fmt(stats.norm.cdf(zp))}$: se rechaza; la tasa de abandono bajó.")

c = 24 * 2.6**2 / 4
t.numerica("Intermedio", "10.3", "Varianza",
    "Una máquina debe tener $\\sigma \\le 2$ mm. En 25 piezas se obtuvo $s = 2{,}6$ mm. ¿Hay evidencia de que la variabilidad supera lo permitido? α = 0,05.",
    [("a) Estadístico $\\chi^2$", c, EST), ("b) Valor crítico", stats.chi2.ppf(0.95, 24), 0.005), ("c) Valor p", stats.chi2.sf(c, 24), VP)],
    solucion=f"$H_0: \\sigma^2 = 4$, $H_1: \\sigma^2 > 4$. $\\chi^2 = 24(6{{,}}76)/4 = {fmt(c, 2)}$, crítico ${fmt(stats.chi2.ppf(0.95,24), 3)}$. Valor p $= {fmt(stats.chi2.sf(c,24))}$: se rechaza; la máquina es más variable de lo permitido.")

# ---------------- 10.4 ----------------
n1, m1, s1, n2, m2, s2 = 15, 42.3, 5.1, 13, 38.6, 4.7
sp = math.sqrt(((n1 - 1) * s1**2 + (n2 - 1) * s2**2) / (n1 + n2 - 2))
t2 = (m1 - m2) / (sp * math.sqrt(1 / n1 + 1 / n2))
t.numerica("Intermedio", "10.4", "Dos turnos de producción",
    "Turno A: 15 días con producción media 42,3 unidades por hora ($s = 5{,}1$). Turno B: 13 días con 38,6 ($s = 4{,}7$). Con varianzas iguales y α = 0,05, ¿producen distinto?",
    [("a) $s_p$", sp, 0.002), ("b) Estadístico $t$", t2, EST), ("c) Valor p", 2 * stats.t.sf(t2, 26), VP)],
    solucion=f"$s_p = {fmt(sp)}$; $t = 3{{,}}7/({fmt(sp)}\\sqrt{{1/15 + 1/13}}) = {fmt(t2, 3)}$ con 26 gl. Valor p $= {fmt(2*stats.t.sf(t2,26))}$ " + ("< 0,05: se rechaza; el turno A produce más." if 2*stats.t.sf(t2,26) < 0.05 else "> 0,05: no se rechaza $H_0$. Aunque A produjo más en la muestra, no hay evidencia suficiente al 5 % de que los turnos produzcan distinto (con α = 0,10 sí se rechazaría)."))

pc = (52 + 38) / (160 + 150)
z2 = (52 / 160 - 38 / 150) / math.sqrt(pc * (1 - pc) * (1 / 160 + 1 / 150))
t.numerica("Intermedio", "10.4", "Dos proporciones",
    "En la ciudad A, 52 de 160 encuestados usa transporte público a diario; en la B, 38 de 150. ¿Es distinta la proporción? α = 0,05.",
    [("a) Proporción combinada $\\bar{p}$", pc, 0.0005), ("b) Estadístico $z$", z2, EST), ("c) Valor p", 2 * stats.norm.sf(abs(z2)), VP)],
    solucion=f"$\\bar{{p}} = 90/310 = {fmt(pc)}$. $z = {fmt(z2, 2)}$. Valor p $= {fmt(2*stats.norm.sf(abs(z2)))}$ > 0,05: no hay evidencia de que las proporciones sean distintas.")

F = 5.1**2 / 4.7**2
t.numerica("Intermedio", "10.4", "¿Varianzas iguales?",
    "Con los turnos A ($n = 15$, $s = 5{,}1$) y B ($n = 13$, $s = 4{,}7$), prueba si las varianzas son iguales con α = 0,05.",
    [("a) Estadístico $F = s_A^2/s_B^2$", F, 0.005), ("b) Valor p bilateral", 2 * min(stats.f.sf(F, 14, 12), stats.f.cdf(F, 14, 12)), VP)],
    solucion=f"$F = 26{{,}}01/22{{,}}09 = {fmt(F)}$ con (14, 12) gl. Valor p = {fmt(2*min(stats.f.sf(F,14,12), stats.f.cdf(F,14,12)))}: no se rechaza; se puede usar la varianza combinada.")

# ---------------- 10.5 ----------------
T = np.array([[30, 20], [18, 32]])
chi, p, gl, E = stats.chi2_contingency(T, correction=False)
t.numerica("Intermedio", "10.5", "Edad y preferencia",
    "Preferencia de 100 clientes entre dos marcas de celular, según el grupo de edad. ¿La preferencia depende de la edad? α = 0,05.",
    [("a) Esperado de «menos de 30 años, marca A»", E[0, 0], 0.01), ("b) Estadístico $\\chi^2$", chi, EST), ("c) Grados de libertad", gl, 0), ("d) Valor p", p, VP)],
    tabla=[["Edad", "Marca A", "Marca B"], ["Menos de 30", 30, 20], ["30 o más", 18, 32]],
    solucion=f"$E_{{11}} = 50 \\times 48/100 = {fmt(E[0,0], 2)}$. $\\chi^2 = {fmt(chi, 3)}$, gl = 1, crítico 3,841. Valor p = {fmt(p)} < 0,05: la preferencia depende de la edad; los menores de 30 prefieren la marca A.")

T2 = np.array([[25, 35, 40], [30, 30, 40], [45, 35, 20]])
chi2, p2, gl2, E2 = stats.chi2_contingency(T2, correction=False)
t.numerica("Avanzado", "10.5", "Horario y rendimiento",
    "Calificación de 300 estudiantes según el horario de su clase:",
    [("a) Estadístico $\\chi^2$", chi2, EST), ("b) Grados de libertad", gl2, 0), ("c) Valor crítico al 5 %", stats.chi2.ppf(0.95, gl2), 0.005), ("d) Valor p", p2, VP)],
    tabla=[["Horario", "Bajo", "Medio", "Alto"], ["Mañana", 25, 35, 40], ["Tarde", 30, 30, 40], ["Noche", 45, 35, 20]],
    solucion=f"Cada fila suma 100 y las columnas 100, 100 y 100: todos los esperados son $100 \\times 100/300 = 33{{,}}33$. $\\chi^2 = {fmt(chi2, 3)}$ con 4 gl, crítico 9,488. Valor p = {fmt(p2)}: se rechaza la independencia; en la noche hay más rendimiento bajo.")

# ---------------- 10.6 ----------------
o = np.array([38, 52, 45, 65])
ch, pg = stats.chisquare(o, f_exp=[50, 50, 50, 50])
t.numerica("Intermedio", "10.6", "Uso de cajas",
    "Un supermercado cree que sus 4 cajas se usan por igual. En una mañana atendieron 38, 52, 45 y 65 clientes. ¿Se usan por igual? α = 0,05.",
    [("a) Estadístico $\\chi^2$", ch, EST), ("b) Grados de libertad", 3, 0), ("c) Valor p", pg, VP)],
    solucion=f"Esperado 50 por caja. $\\chi^2 = (144 + 4 + 25 + 225)/50 = {fmt(ch, 2)}$ con 3 gl, crítico 7,815. Valor p = {fmt(pg)}: se rechaza; la caja 4 se usa más.")

esp = np.array([0.50, 0.30, 0.20]) * 400
ob = np.array([214, 108, 78])
ch2, pg2 = stats.chisquare(ob, f_exp=esp)
t.numerica("Intermedio", "10.6", "¿Se mantiene la distribución?",
    "Históricamente, el 50 % de los pagos son con tarjeta, el 30 % en efectivo y el 20 % por transferencia. En 400 pagos de este mes: 214, 108 y 78. ¿Cambió la distribución? α = 0,05.",
    [("a) Estadístico $\\chi^2$", ch2, EST), ("b) Valor p", pg2, VP)],
    solucion=f"Esperados: 200, 120 y 80. $\\chi^2 = 196/200 + 144/120 + 4/80 = {fmt(ch2)}$ con 2 gl, crítico 5,991. Valor p = {fmt(pg2)}: no hay evidencia de que la distribución haya cambiado.")

# ---------------- Tareas ----------------
dt = [7.8, 8.4, 7.2, 8.9, 7.5, 8.1, 7.0, 8.6, 7.7, 8.3, 7.4, 8.0]
rt = stats.ttest_1samp(dt, 8.5)
t.numerica("Intermedio", "10.3", "Tarea: horas de sueño",
    f"Se recomienda dormir 8,5 horas. Horas que durmieron 12 estudiantes antes de un examen: {lista(dt)}\n¿Duermen en promedio menos de lo recomendado? α = 0,05, supón normalidad.",
    [("a) Estadístico $t$", rt.statistic, EST), ("b) Valor p (unilateral)", stats.t.cdf(rt.statistic, 11), VP)],
    solucion=f"$H_0: \\mu = 8{{,}}5$, $H_1: \\mu < 8{{,}}5$. $\\bar{{x}} = {fmt(np.mean(dt))}$, $s = {fmt(np.std(dt, ddof=1))}$, $t = {fmt(rt.statistic, 3)}$ con 11 gl. Valor p = {fmt(stats.t.cdf(rt.statistic, 11))}: se rechaza; duermen menos de lo recomendado.",
    tarea=True)

t.abierta("Avanzado", "10.5", "Tarea: estudio con una tabla de contingencia",
    "Recoge datos de al menos 60 compañeros sobre dos variables cualitativas (por ejemplo, carrera y medio de transporte). Arma la tabla, calcula los esperados, la $\\chi^2$, los grados de libertad y el valor p, y concluye en contexto. Revisa que los esperados sean al menos 5.",
    solucion="Se evalúa: tabla correcta, esperados bien calculados y mayores o iguales a 5 (o categorías agrupadas), estadístico y gl correctos, decisión y conclusión en contexto.",
    tarea=True)

# ---------------- Banco ----------------
t.pregunta("opcion", "El nivel de significancia α es la probabilidad de:", opciones=op("Rechazar $H_0$ cuando es verdadera", "No rechazar $H_0$ cuando es falsa", "Que $H_0$ sea verdadera", "Que $H_1$ sea verdadera"))
t.pregunta("vf", "Si el valor p es 0,20, se ha demostrado que $H_0$ es verdadera.", correcta=False, comentario="Solo no hay evidencia suficiente para rechazarla.")
t.pregunta("numerica", "En una tabla de contingencia de 4 filas y 3 columnas, ¿cuántos grados de libertad tiene la ji-cuadrado?", valor=6, margen=0)
t.pregunta("numerica", "Con $\\bar{x} = 52$, $\\mu_0 = 50$, $\\sigma = 8$ y $n = 64$, ¿cuánto vale el estadístico $z$?", valor=2, margen=0.001)
t.pregunta("opcion", "Para probar si una moneda está equilibrada con 100 lanzamientos, la prueba adecuada es:", opciones=op("Prueba z para una proporción con $p_0 = 0{,}5$", "t para dos medias", "F de varianzas", "Ji-cuadrado de independencia con 4 gl"))
t.pregunta("emparejar", "Empareja cada pregunta con su prueba.", pares=[{"izq": "¿La media es 100?", "der": "t para una media"}, {"izq": "¿Dos variables cualitativas están relacionadas?", "der": "Ji-cuadrado de independencia"}, {"izq": "¿Dos procesos tienen la misma variabilidad?", "der": "F de dos varianzas"}, {"izq": "¿Los datos siguen una distribución dada?", "der": "Ji-cuadrado de bondad de ajuste"}], distractores=["Prueba de Pareto"])
