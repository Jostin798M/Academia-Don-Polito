"""Tema 1 · Datos, variables y tabulación."""
import math

import numpy as np

from lib import DESC, PROB, Tema, fmt, op

TEMA = t = Tema(1, "Datos, variables y tabulación")

t.apartado("1.1", "Población, muestra y parámetros", ["Población y muestra", "Unidad de investigación", "Parámetro y estimador"])
t.apartado("1.2", "Tipos de variables y escalas", ["Cualitativa y cuantitativa", "Discreta y continua", "Escalas de medición"])
t.apartado("1.3", "Tablas de frecuencias sin agrupar", ["fᵢ, hᵢ, Fᵢ, Hᵢ", "Lectura de una tabla", "Barras y pastel"])
t.apartado("1.4", "Datos agrupados en clases", ["Regla de Sturges", "Ancho y marcas de clase", "Histograma"])

t.formulas("Frecuencias", ["$h_i = f_i / n$", "$F_i = F_{i-1} + f_i$", "$H_i = F_i / n$"])
t.formulas("Agrupar", ["$k = 1 + 3.322\\log_{10} n$", "$R = x_{(n)} - x_{(1)}$", "$AC = R/k$", "$m_i = (L_i + L_{i+1})/2$"])

# ---------------- 1.1 ----------------
t.opcion("Fácil", "1.1", "Población objetivo",
    "Un municipio estudia el gasto mensual en transporte de los hogares de la parroquia Tarqui que tienen al menos un estudiante universitario. Encuesta a 200 de esos hogares. ¿Cuál es la población?",
    ["Todos los hogares de la parroquia Tarqui que tienen al menos un estudiante universitario",
     "Los 200 hogares encuestados",
     "Todos los hogares de Guayaquil",
     "Cada estudiante universitario de Tarqui"], 0,
    solucion="La población es el conjunto completo sobre el que se quiere concluir: todos los hogares de Tarqui con al menos un universitario. Los 200 hogares son la muestra y «cada estudiante» no es la unidad, porque el gasto se mide por hogar.")

t.opcion("Fácil", "1.1", "Unidad de investigación",
    "En el mismo estudio del gasto en transporte de los hogares de Tarqui con al menos un universitario, ¿cuál es la unidad de investigación?",
    ["Cada hogar de Tarqui con al menos un estudiante universitario", "La parroquia Tarqui", "El gasto mensual en transporte", "Los 200 hogares encuestados"], 0,
    solucion="La unidad es cada elemento del que se toman los datos: cada hogar. El gasto es la variable, y los 200 hogares, la muestra.")

t.opcion("Fácil", "1.1", "Parámetro o estimador",
    "Una cadena de farmacias revisa 120 facturas elegidas al azar entre las 18 000 del mes y encuentra que el 7,5 % tiene algún error. El número 7,5 % es:",
    ["Un estimador, porque se calculó con la muestra de 120 facturas",
     "Un parámetro, porque describe a todas las facturas del mes",
     "Una variable cualitativa", "Una cantidad determinística"], 0,
    solucion="Se calculó con 120 facturas, no con las 18 000: es un estimador ($\\hat{p} = 0{,}075$). La proporción real de facturas con error en el mes ($p$) es el parámetro y no se conoce.")

t.opcion("Intermedio", "1.1", "Determinística o estocástica",
    "¿Cuál de estas cantidades es estocástica?",
    ["El número de clientes que entrarán mañana a una agencia bancaria",
     "El número de provincias del Ecuador", "La cantidad de días de febrero de 2027", "El número de lados de un hexágono"], 0,
    solucion="Solo el número de clientes de mañana depende del azar y no se puede prever con certeza. Las demás tienen un valor fijo y conocido.")

# ---------------- 1.2 ----------------
t.opcion("Fácil", "1.2", "Clasifica la variable",
    "La variable «número de veces que un estudiante visitó la biblioteca este mes» es:",
    ["Cuantitativa discreta", "Cuantitativa continua", "Cualitativa ordinal", "Cualitativa nominal"], 0,
    solucion="Es un conteo (0, 1, 2, …): valores numéricos aislados. Por eso es cuantitativa discreta.")

t.opcion("Intermedio", "1.2", "Escala de medición",
    "La temperatura de un laboratorio, medida en grados Celsius, está en escala:",
    ["De intervalo", "De razón", "Ordinal", "Nominal"], 0,
    solucion="Las diferencias tienen sentido (de 20 °C a 25 °C subió 5 °C), pero el cero es arbitrario: 0 °C no es ausencia de temperatura. Por eso 40 °C no es «el doble» de 20 °C. Es una escala de intervalo.")

t.opcion("Intermedio", "1.2", "Un número que no es cantidad",
    "Una encuesta registra el nivel de satisfacción como 1 = insatisfecho, 2 = neutral y 3 = satisfecho. La variable es:",
    ["Cualitativa ordinal", "Cuantitativa discreta", "Cuantitativa continua", "Cualitativa nominal"], 0,
    solucion="Los números son etiquetas de categorías que tienen un orden. Promediarlos no tiene un significado claro: es una variable cualitativa ordinal.")

# ---------------- 1.3 ----------------
tabla_b = [["Visitas al mes", "Estudiantes"], ["0", 7], ["1", 12], ["2", 15], ["3", 10], ["4", 6]]
f = np.array([7, 12, 15, 10, 6]); n = f.sum(); F = np.cumsum(f)
t.numerica("Fácil", "1.3", "Lee la tabla de visitas",
    "La tabla muestra cuántas veces visitaron la biblioteca 50 estudiantes durante un mes.",
    [("a) Frecuencia relativa de 2 visitas, $h_3$", f[2] / n, PROB),
     ("b) Frecuencia acumulada $F_3$ (hasta 2 visitas)", F[2], 0),
     ("c) Proporción de estudiantes con al menos 3 visitas", (f[3] + f[4]) / n, PROB)],
    tabla=tabla_b,
    solucion=f"a) $h_3 = 15/50 = {fmt(15/50)}$. b) $F_3 = 7 + 12 + 15 = {F[2]}$. c) Al menos 3 son 3 o 4 visitas: $(10 + 6)/50 = {fmt(16/50)}$.")

# Completar una tabla con huecos (155 películas, como en la lección)
fs = [1, 8, 25, 30, 38, 27, 18, 7, 1]
Fs = np.cumsum(fs)
t.numerica("Intermedio", "1.3", "Completa la tabla de películas",
    "En una tabla de 155 películas agrupadas por su razón ganancia/costo (%), la clase $[40, 60)$ tiene $f = 18$ y la frecuencia acumulada de la clase anterior es $F = 129$. La clase $[60, 80)$ tiene $f = 7$.",
    [("a) $F$ de la clase $[40, 60)$", Fs[6], 0),
     ("b) $H$ de la clase $[40, 60)$, en %", Fs[6] / 155 * 100, 0.06, "%"),
     ("c) Porcentaje de películas con razón de 60 % o más", (155 - Fs[6]) / 155 * 100, 0.06, "%")],
    solucion=f"a) $F = 129 + 18 = {Fs[6]}$. b) $H = {Fs[6]}/155 = {fmt(Fs[6]/155*100, 2)}\\,\\%$. c) Las que tienen 60 % o más son $155 - {Fs[6]} = {155 - Fs[6]}$: ${fmt((155-Fs[6])/155*100, 2)}\\,\\%$.")

tabla_t = [["Transporte", "fᵢ"], ["Bus", 16], ["Metrovía", 9], ["Auto", 7], ["Bicicleta o a pie", 5], ["Moto", 3]]
t.opcion("Fácil", "1.3", "Acumular o no acumular",
    "Con la tabla del medio de transporte de 40 estudiantes, ¿qué afirmación es correcta?",
    ["No tiene sentido calcular $F_i$, porque la variable es nominal y sus categorías no tienen orden",
     "$F_3 = 32$ significa que 32 estudiantes usan como máximo auto",
     "La frecuencia relativa del bus es 16", "Las $h_i$ suman 40"], 0,
    tabla=tabla_t,
    solucion="El transporte es una variable nominal: no hay un orden entre bus, Metrovía y auto, así que «acumular hasta auto» no significa nada. La $h$ del bus es $16/40 = 0{,}4$ y las $h_i$ suman 1.")

# ---------------- 1.4 ----------------
n1 = 60
k1 = 1 + 3.322 * math.log10(n1)
t.numerica("Fácil", "1.4", "Clases según Sturges",
    "Se registró el peso (kg) de 60 mochilas. El dato menor es 2,1 kg y el mayor 9,8 kg.",
    [("a) $k$ según Sturges, sin redondear (2 decimales)", k1, DESC),
     ("b) Número de clases (entero más cercano)", round(k1), 0),
     ("c) Ancho de clase sin redondear, con ese número de clases (3 decimales)", (9.8 - 2.1) / round(k1), 0.002, "kg")],
    solucion=f"a) $k = 1 + 3{{,}}322\\log_{{10}} 60 = {fmt(k1, 2)}$. b) Se redondea a {round(k1)} clases. c) $R = 9{{,}}8 - 2{{,}}1 = 7{{,}}7$ y $AC = 7{{,}}7/{round(k1)} = {fmt(7.7/round(k1), 3)}$ kg; en la tabla se usaría un ancho cómodo un poco mayor, como 1,2 kg.")

datos = [31, 45, 38, 52, 47, 29, 41, 36, 58, 44, 49, 33, 40, 55, 46, 39, 42, 50, 35, 48]
lims = [28, 34, 40, 46, 52, 58, 64]
fc = np.histogram(datos, bins=lims)[0]
t.numerica("Intermedio", "1.4", "Agrupa los tiempos de espera",
    "Tiempo de espera (en segundos) de 20 llamadas a un centro de atención:\n`31 45 38 52 47 29 41 36 58 44 49 33 40 55 46 39 42 50 35 48`\nAgrupa en las clases $[28, 34), [34, 40), [40, 46), [46, 52), [52, 58), [58, 64)$.",
    [("a) Frecuencia de la clase $[40, 46)$", fc[2], 0),
     ("b) Frecuencia de la clase $[46, 52)$", fc[3], 0),
     ("c) Proporción de llamadas que esperaron menos de 46 s", fc[:3].sum() / 20, PROB),
     ("d) Marca de clase de $[52, 58)$", 55, 0)],
    solucion=f"Contando cada dato en su clase: $f = {list(map(int, fc))}$. a) {fc[2]}. b) {fc[3]}. c) $({fc[0]} + {fc[1]} + {fc[2]})/20 = {fmt(fc[:3].sum()/20)}$. d) $(52 + 58)/2 = 55$. Ojo: 52 va en $[52, 58)$ y 58 en $[58, 64)$.")

tabla_g = [["Ingreso (USD)", "fᵢ"], ["[400, 600)", 14], ["[600, 800)", 26], ["[800, 1000)", 31], ["[1000, 1200)", 18], ["[1200, 1400)", 11]]
fg = np.array([14, 26, 31, 18, 11]); ng = fg.sum()
t.numerica("Intermedio", "1.4", "Lee una tabla agrupada",
    "Ingreso mensual de 100 trabajadores de una zona industrial:",
    [("a) Porcentaje que gana menos de 800 dólares", (fg[0] + fg[1]) / ng * 100, 0.05, "%"),
     ("b) Porcentaje que gana 1000 dólares o más", (fg[3] + fg[4]) / ng * 100, 0.05, "%"),
     ("c) Frecuencia relativa acumulada $H_3$", fg[:3].sum() / ng, PROB)],
    tabla=tabla_g,
    solucion=f"a) $(14 + 26)/100 = 40\\,\\%$. b) $(18 + 11)/100 = 29\\,\\%$. c) $H_3 = (14 + 26 + 31)/100 = {fmt(fg[:3].sum()/ng)}$.")

t.abierta("Intermedio", "1.4", "Describe la forma",
    "Con la tabla de ingresos de los 100 trabajadores, describe en dos o tres oraciones dónde se concentran los ingresos y hacia qué lado es más larga la cola. Interprétalo en el contexto.",
    tabla=tabla_g,
    solucion="La clase con más trabajadores es $[800, 1000)$ (31 %). Por encima de 1000 dólares quedan 29 trabajadores y por debajo de 800 quedan 40, con una caída más gradual hacia los ingresos altos: la cola es algo más larga a la derecha (leve asimetría positiva). Pocos trabajadores ganan mucho más que el resto.")

# ---------------- Tareas ----------------
fe = np.array([3, 9, 14, 11, 5, 2]); Fe = np.cumsum(fe); ne = fe.sum()
t.numerica("Intermedio", "1.4", "Tarea: edades de usuarios de un gimnasio",
    "Un gimnasio registra la edad de sus 44 usuarios nuevos del mes:",
    [("a) $F_4$", Fe[3], 0),
     ("b) Porcentaje de usuarios menores de 35 años", Fe[2] / ne * 100, 0.06, "%"),
     ("c) Porcentaje con 40 años o más", (fe[4] + fe[5]) / ne * 100, 0.06, "%")],
    tabla=[["Edad", "fᵢ"], ["[20, 25)", 3], ["[25, 30)", 9], ["[30, 35)", 14], ["[35, 40)", 11], ["[40, 45)", 5], ["[45, 50)", 2]],
    solucion=f"a) $F_4 = 3 + 9 + 14 + 11 = {Fe[3]}$. b) $(3 + 9 + 14)/44 = {fmt(Fe[2]/ne*100, 2)}\\,\\%$. c) $(5 + 2)/44 = {fmt(7/ne*100, 2)}\\,\\%$.",
    tarea=True)

t.abierta("Intermedio", "1.2", "Tarea: diseña tu estudio",
    "Propón un estudio sencillo sobre tu carrera. Indica: población, muestra (cómo la elegirías), unidad de investigación, una variable cualitativa nominal, una ordinal, una cuantitativa discreta y una continua. Para cada variable, di qué gráfico usarías.",
    solucion="Se espera coherencia: la unidad es un elemento de la población; cada variable se clasifica bien; barras o pastel para cualitativas, barras para la discreta y un histograma o caja para la continua.",
    tarea=True)

# ---------------- Banco de examen ----------------
t.pregunta("opcion", "Una encuesta a 300 de los 5 000 clientes de una operadora encuentra que el 62 % está satisfecho. El 62 % es:",
    opciones=op("Un estimador de la proporción de clientes satisfechos", "El parámetro de la población", "Una variable aleatoria discreta", "La unidad de investigación"))
t.pregunta("opcion", "¿Qué gráfico es adecuado para la variable «tiempo de espera en minutos»?",
    opciones=op("Histograma", "Gráfico de pastel", "Diagrama de Pareto", "Barras por categoría"))
t.pregunta("vf", "La variable «número de cédula» es cuantitativa discreta porque se escribe con números.", correcta=False,
    comentario="El número de cédula es una etiqueta: no tiene sentido operar con él. Es cualitativa nominal.")
t.pregunta("numerica", "Con la regla de Sturges, ¿cuántas clases (entero más cercano) se usan para 120 datos?", valor=round(1 + 3.322 * math.log10(120)), margen=0)
t.pregunta("emparejar", "Empareja cada variable con su tipo.",
    pares=[{"izq": "Estado civil", "der": "Cualitativa nominal"}, {"izq": "Nivel de educación", "der": "Cualitativa ordinal"}, {"izq": "Número de hijos", "der": "Cuantitativa discreta"}, {"izq": "Estatura", "der": "Cuantitativa continua"}],
    distractores=["Cantidad determinística"])
t.pregunta("numerica", "En una tabla con $n = 80$, la clase 3 tiene $F_3 = 52$ y la clase 4 tiene $f_4 = 12$. ¿Cuánto vale $H_4$? (4 decimales)", valor=(52 + 12) / 80, margen=0.0005)
