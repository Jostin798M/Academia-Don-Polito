# Tema 11 · Regresión lineal simple

**Objetivo del tema:** ajustar una recta que explique una variable con otra, interpretar sus coeficientes, evaluar el ajuste con $R^2$ y el ANOVA, hacer inferencia sobre la pendiente y predecir, revisando los supuestos del modelo.

**Dónde está:** Segundo parcial · semanas 11 y 12.

**Al terminar, puedes:**

- Plantear el modelo $Y = \beta_0 + \beta_1 x + \varepsilon$ y sus supuestos
- Estimar $b_0$ y $b_1$ por mínimos cuadrados e interpretarlos en contexto
- Calcular e interpretar $R^2$ y la tabla ANOVA
- Probar si la pendiente es significativa y construir su intervalo
- Estimar la media de $Y$ y predecir un valor nuevo con sus intervalos
- Revisar los supuestos con los residuos

**Apartados:**

- 11.1 El modelo de regresión
- 11.2 Mínimos cuadrados
- 11.3 Bondad del ajuste y ANOVA
- 11.4 Inferencia sobre la pendiente
- 11.5 Estimación y predicción
- 11.6 Supuestos y diagnóstico

## 11.1 El modelo de regresión

### De la correlación a la recta

La correlación del Tema 2 dice si dos variables se mueven juntas. La regresión va un paso más allá: da una **ecuación** para estimar $Y$ (variable respuesta) a partir de $x$ (variable explicativa):

$$
Y = \beta_0 + \beta_1 x + \varepsilon
$$

- $\beta_0$: el intercepto, el valor medio de $Y$ cuando $x = 0$.
- $\beta_1$: la pendiente, cuánto cambia en promedio $Y$ cuando $x$ aumenta en una unidad.
- $\varepsilon$: el error, todo lo que influye en $Y$ y no está en $x$.

**Supuestos sobre el error:** media 0, varianza constante $\sigma^2$, independencia entre observaciones y distribución normal.

### Ejemplo de todo el tema: publicidad y ventas

Una cadena de tiendas registró, en 10 meses, la inversión en publicidad (miles de dólares) y las ventas (miles de dólares):

```grafico scatter
titulo: Publicidad y ventas (miles de dólares)
opciones: {"trend": true, "summary": true}
Publicidad, Ventas
2, 27
3, 36
4, 33
5, 47
6, 44
7, 54
8, 52
9, 65
10, 60
12, 74
```

El gráfico muestra una relación lineal positiva clara: tiene sentido ajustar una recta.

## 11.2 Mínimos cuadrados

### La mejor recta

Para cada mes, el **residuo** $e_i = y_i - \hat{y}_i$ es la distancia vertical entre el dato y la recta. El método de mínimos cuadrados elige $b_0$ y $b_1$ que hacen mínima la suma de los residuos al cuadrado:

$$
b_1 = \frac{S_{xy}}{S_{xx}} = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2}
\qquad
b_0 = \bar{y} - b_1\bar{x}
$$

### Cálculo paso a paso

| x | y | (x − x̄)² | (x − x̄)(y − ȳ) |
|---|---|---|---|
| 2 | 27 | =(A2-6.6)^2 | =(A2-6.6)*(B2-49.2) |
| 3 | 36 | =(A3-6.6)^2 | =(A3-6.6)*(B3-49.2) |
| 4 | 33 | =(A4-6.6)^2 | =(A4-6.6)*(B4-49.2) |
| 5 | 47 | =(A5-6.6)^2 | =(A5-6.6)*(B5-49.2) |
| 6 | 44 | =(A6-6.6)^2 | =(A6-6.6)*(B6-49.2) |
| 7 | 54 | =(A7-6.6)^2 | =(A7-6.6)*(B7-49.2) |
| 8 | 52 | =(A8-6.6)^2 | =(A8-6.6)*(B8-49.2) |
| 9 | 65 | =(A9-6.6)^2 | =(A9-6.6)*(B9-49.2) |
| 10 | 60 | =(A10-6.6)^2 | =(A10-6.6)*(B10-49.2) |
| 12 | 74 | =(A11-6.6)^2 | =(A11-6.6)*(B11-49.2) |
| Suma |  | =SUMA(C2:C11) | =SUMA(D2:D11) |

- $\bar{x} = 6{,}6$, $\bar{y} = 49{,}2$, $S_{xx} = 92{,}4$ y $S_{xy} = 412{,}8$.
- $b_1 = 412{,}8/92{,}4 = 4{,}4675$ y $b_0 = 49{,}2 - 4{,}4675(6{,}6) = 19{,}7143$.

$$
\hat{y} = 19{,}71 + 4{,}47\,x
$$

### Interpretación (como se pide en las lecciones)

- **Pendiente:** por cada mil dólares adicionales en publicidad, las ventas aumentan en promedio 4,47 mil dólares.
- **Intercepto:** con publicidad 0, las ventas medias serían 19,71 mil dólares. Ojo: $x = 0$ está fuera del rango observado (2 a 12), así que esta interpretación es una extrapolación y debe tomarse con cautela.

:::llamada ⚠️ **No extrapoles.**
La recta solo es confiable dentro del rango de $x$ observado. Predecir las ventas con 50 mil dólares de publicidad supone que la relación sigue siendo lineal muy lejos de los datos, y nada lo garantiza.
:::

## 11.3 Bondad del ajuste y ANOVA

### Descomposición de la variación

La variación total de $Y$ se divide en la parte que explica la recta y la que queda sin explicar:

$$
\underbrace{\sum (y_i - \bar{y})^2}_{SCT} = \underbrace{\sum (\hat{y}_i - \bar{y})^2}_{SCR\ (\text{regresión})} + \underbrace{\sum (y_i - \hat{y}_i)^2}_{SCE\ (\text{error})}
$$

### Coeficiente de determinación

$$
R^2 = \frac{SCR}{SCT} = 1 - \frac{SCE}{SCT}
$$

En el ejemplo, $SCT = 1973{,}6$, $SCR = 1844{,}20$ y $SCE = 129{,}40$, así que $R^2 = 0{,}9344$.

**Interpretación:** el 93,4 % de la variación de las ventas se explica por la relación lineal con la publicidad. En regresión simple, $R^2 = r^2$: aquí $r = 0{,}9667$.

### Tabla ANOVA

| Fuente | gl | SC | CM | F |
|---|---|---|---|---|
| Regresión | 1 | 1844.20 | =C2/B2 | =D2/D3 |
| Error | 8 | 129.40 | =C3/B3 |  |
| Total | 9 | =C2+C3 |  |  |

- $s^2 = CME = 129{,}40/8 = 16{,}18$ estima la varianza del error; $s = 4{,}02$ mil dólares es el error típico de una predicción.
- $F = 1844{,}20/16{,}18 = 114{,}01$ con (1, 8) gl, valor p $\approx 0{,}000005$: el modelo es significativo.

## 11.4 Inferencia sobre la pendiente

¿La relación es real o pudo salir por azar? Se prueba $H_0: \beta_1 = 0$ (la publicidad no tiene relación lineal con las ventas) frente a $H_1: \beta_1 \ne 0$:

$$
t = \frac{b_1}{ee(b_1)}, \qquad ee(b_1) = \frac{s}{\sqrt{S_{xx}}}, \qquad gl = n - 2
$$

- $ee(b_1) = 4{,}0219/\sqrt{92{,}4} = 0{,}4184$.
- $t = 4{,}4675/0{,}4184 = 10{,}68$ con 8 gl; crítico $\pm 2{,}306$. Se rechaza $H_0$: la publicidad está relacionada con las ventas.
- En regresión simple, $F = t^2$: $10{,}68^2 = 114{,}0$.

**Intervalo para la pendiente:** $b_1 \pm t_{\alpha/2,\,n-2}\,ee(b_1) = 4{,}4675 \pm 2{,}306(0{,}4184) = (3{,}50;\ 5{,}43)$. Con 95 % de confianza, cada mil dólares adicionales en publicidad aumentan las ventas medias entre 3,50 y 5,43 mil dólares.

## 11.5 Estimación y predicción

Con $x_0 = 7{,}5$ mil dólares de publicidad: $\hat{y}_0 = 19{,}71 + 4{,}4675(7{,}5) = 53{,}22$ mil dólares. Hay dos preguntas distintas:

**Intervalo de confianza para la media** de $Y$ cuando $x = x_0$ (el promedio de todos los meses con esa publicidad):

$$
\hat{y}_0 \pm t_{\alpha/2,\,n-2}\; s\sqrt{\frac{1}{n} + \frac{(x_0 - \bar{x})^2}{S_{xx}}}
$$

**Intervalo de predicción** para un mes en particular:

$$
\hat{y}_0 \pm t_{\alpha/2,\,n-2}\; s\sqrt{1 + \frac{1}{n} + \frac{(x_0 - \bar{x})^2}{S_{xx}}}
$$

| Intervalo del 95 % | Límite inferior | Límite superior |
|---|---|---|
| Media de las ventas (x = 7,5) | 50.16 | 56.28 |
| Ventas de un mes (x = 7,5) | 43.46 | 62.99 |

El de predicción siempre es más ancho: un mes individual varía más que el promedio de muchos meses (el «1 +» de la fórmula es la variabilidad del mes). Ambos son más angostos cerca de $\bar{x}$.

## 11.6 Supuestos y diagnóstico

Los supuestos se revisan con los **residuos**:

| Supuesto | Cómo se revisa | Señal de problema |
|---|---|---|
| Linealidad | Residuos frente a ŷ o x | Una curva en los residuos |
| Varianza constante | Residuos frente a ŷ | Forma de embudo |
| Normalidad | Gráfico Q-Q de residuos | Puntos lejos de la recta |
| Independencia | Residuos en el orden del tiempo | Rachas o patrones |

Residuos del ejemplo:

```grafico scatter
titulo: Residuos frente a valores ajustados
opciones: {"trend": false, "summary": false}
Ventas ajustadas, Residuo
28.65, -1.65
33.12, 2.88
37.58, -4.58
42.05, 4.95
46.52, -2.52
50.99, 3.01
55.45, -3.45
59.92, 5.08
64.39, -4.39
73.32, 0.68
```

Los residuos se reparten arriba y abajo de 0 sin una curva ni un embudo: la linealidad y la varianza constante son razonables.

```grafico qq
titulo: Q-Q normal de los residuos
Residuo
-1.649
2.883
-4.584
4.948
-2.519
3.013
-3.455
5.078
-4.390
0.675
```

Los puntos siguen la recta de forma aceptable para 10 datos: la normalidad es razonable (la prueba de Shapiro-Wilk da valor p = 0,19).

:::desplegable Comprueba con Python
```python
import numpy as np
from scipy import stats

x = np.array([2, 3, 4, 5, 6, 7, 8, 9, 10, 12])
y = np.array([27, 36, 33, 47, 44, 54, 52, 65, 60, 74])
ajuste = stats.linregress(x, y)
print("b0 =", round(ajuste.intercept, 4), " b1 =", round(ajuste.slope, 4))
print("R² =", round(ajuste.rvalue**2, 4), " valor p de b1 =", ajuste.pvalue)

residuos = y - (ajuste.intercept + ajuste.slope * x)
s = np.sqrt((residuos**2).sum() / (len(x) - 2))
print("s =", round(s, 4))
print("Shapiro-Wilk:", stats.shapiro(residuos))
```
:::
