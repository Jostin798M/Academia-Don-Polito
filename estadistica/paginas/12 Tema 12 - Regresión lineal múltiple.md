# Tema 12 · Regresión lineal múltiple

**Objetivo del tema:** explicar una variable con varias variables a la vez, interpretar cada coeficiente manteniendo las demás constantes y leer la salida de un software para decidir qué variables aportan al modelo.

**Dónde está:** Segundo parcial · semanas 12 a 14.

**Al terminar, puedes:**

- Plantear el modelo lineal general y sus supuestos
- Interpretar cada coeficiente «manteniendo constantes las demás variables»
- Usar $R^2$ ajustado para comparar modelos
- Hacer la prueba F global y las pruebas t individuales
- Detectar multicolinealidad con el VIF
- Incluir variables cualitativas con variables indicadoras
- Leer una salida de regresión y escribir conclusiones

**Apartados:**

- 12.1 El modelo lineal general
- 12.2 Interpretación de los coeficientes
- 12.3 Ajuste: R² y R² ajustado
- 12.4 Prueba F global y pruebas t
- 12.5 Multicolinealidad y variables indicadoras
- 12.6 Supuestos y lectura de salidas de software

## 12.1 El modelo lineal general

Con $k$ variables explicativas:

$$
Y = \beta_0 + \beta_1 x_1 + \beta_2 x_2 + \dots + \beta_k x_k + \varepsilon
$$

En forma matricial, $\mathbf{y} = X\boldsymbol{\beta} + \boldsymbol{\varepsilon}$, y los mínimos cuadrados dan:

$$
\hat{\boldsymbol{\beta}} = (X^{\mathsf{T}}X)^{-1}X^{\mathsf{T}}\mathbf{y}
$$

A mano solo se hace con dos variables y pocos datos; en la práctica se usa software. Lo importante del curso es **interpretar** la salida.

Los supuestos sobre el error son los mismos de la regresión simple: media 0, varianza constante, independencia y normalidad.

### Ejemplo de todo el tema: precio de viviendas

Datos de 15 viviendas de una urbanización: precio (miles de dólares), área (m²), habitaciones y antigüedad (años).

| Precio | Área | Habitaciones | Antigüedad |
|---|---|---|---|
| 98 | 85 | 2 | 10 |
| 145 | 120 | 3 | 5 |
| 96 | 95 | 2 | 20 |
| 192 | 150 | 4 | 2 |
| 70 | 70 | 2 | 25 |
| 132 | 110 | 3 | 8 |
| 148 | 130 | 3 | 12 |
| 95 | 90 | 2 | 15 |
| 205 | 160 | 4 | 3 |
| 112 | 100 | 3 | 18 |
| 170 | 140 | 4 | 6 |
| 68 | 75 | 2 | 30 |
| 158 | 125 | 3 | 4 |
| 124 | 105 | 3 | 10 |
| 118 | 115 | 3 | 22 |

### La salida del modelo

| Variable | Coeficiente | Error estándar | t | Valor p |
|---|---|---|---|---|
| Intercepto | 5.478 | 8.952 | 0.61 | 0.553 |
| Área | 1.068 | 0.119 | 8.96 | < 0.001 |
| Habitaciones | 6.508 | 3.786 | 1.72 | 0.114 |
| Antigüedad | -1.130 | 0.190 | -5.94 | < 0.001 |

$$
\widehat{\text{precio}} = 5{,}48 + 1{,}068\,\text{área} + 6{,}51\,\text{habitaciones} - 1{,}130\,\text{antigüedad}
$$

## 12.2 Interpretación de los coeficientes

Cada coeficiente es el cambio medio de $Y$ cuando su variable aumenta en una unidad **y las demás se mantienen constantes**:

- **Área:** con el mismo número de habitaciones y la misma antigüedad, cada m² adicional aumenta el precio medio en 1,068 mil dólares (unos 1068 dólares).
- **Antigüedad:** con la misma área y habitaciones, cada año más de antigüedad reduce el precio medio en 1,13 mil dólares.
- **Habitaciones:** con la misma área y antigüedad, una habitación más se asocia con 6,51 mil dólares más, pero ese efecto **no es significativo** (valor p 0,114).

:::llamada ⚠️ **El coeficiente cambia según qué otras variables estén.**
En una regresión simple solo con el área, la pendiente es 1,52. En el modelo múltiple baja a 1,07, porque parte de lo que «hacía» el área se explica ahora por la antigüedad y las habitaciones. Un coeficiente se interpreta siempre dentro de su modelo.
:::

### Predicción

Para una vivienda de 110 m², 3 habitaciones y 10 años:

$$
\widehat{\text{precio}} = 5{,}48 + 1{,}068(110) + 6{,}51(3) - 1{,}130(10) = 131{,}19 \text{ mil dólares}
$$

## 12.3 Ajuste: R² y R² ajustado

$$
R^2 = \frac{SCR}{SCT}
\qquad
R^2_{aj} = 1 - (1 - R^2)\frac{n - 1}{n - k - 1}
$$

$R^2$ **nunca baja** al agregar variables, aunque sean inútiles. El $R^2$ ajustado penaliza cada variable añadida: solo sube si la variable aporta de verdad. Por eso, para **comparar modelos** con distinto número de variables se usa el $R^2$ ajustado.

En el ejemplo: $SCT = 23\,734{,}93$, $SCE = 163{,}43$, $R^2 = 0{,}9931$ y $R^2_{aj} = 0{,}9912$. El modelo explica el 99,1 % de la variación del precio, ya considerando que usa 3 variables.

## 12.4 Prueba F global y pruebas t

### Prueba F: ¿sirve el modelo?

$$
H_0: \beta_1 = \beta_2 = \dots = \beta_k = 0
\qquad
H_1: \text{al menos un } \beta_j \ne 0
$$

| Fuente | gl | SC | CM | F |
|---|---|---|---|---|
| Regresión | 3 | 23571.50 | =C2/B2 | =D2/D3 |
| Error | 11 | 163.43 | =C3/B3 |  |
| Total | 14 | =C2+C3 |  |  |

$F = 7857{,}17/14{,}86 = 528{,}84$ con (3, 11) gl; crítico 3,587, valor p prácticamente 0. **Al menos una** de las variables está relacionada con el precio.

### Pruebas t: ¿qué variable aporta?

Para cada $\beta_j$: $H_0: \beta_j = 0$, con $t = b_j/ee(b_j)$ y $n - k - 1 = 11$ gl (crítico $\pm 2{,}201$).

- Área ($t = 8{,}96$) y antigüedad ($t = -5{,}94$): significativas.
- Habitaciones ($t = 1{,}72$, valor p 0,114): no significativa **dado que el área ya está en el modelo**.

## 12.5 Multicolinealidad y variables indicadoras

### Multicolinealidad

Ocurre cuando las variables explicativas están muy correlacionadas entre sí. Aquí el área y las habitaciones tienen $r = 0{,}93$: las casas grandes tienen más habitaciones. Consecuencias:

- Los errores estándar de los coeficientes se inflan y las t bajan: una variable puede parecer no significativa aunque sí esté relacionada con $Y$.
- Los coeficientes pueden cambiar mucho, o hasta de signo, al quitar o agregar una variable.

Se mide con el **factor de inflación de la varianza**, $VIF_j = 1/(1 - R_j^2)$, donde $R_j^2$ es el de la regresión de $x_j$ sobre las demás:

| Variable | VIF |
|---|---|
| Área | 9.49 |
| Habitaciones | 7.46 |
| Antigüedad | 2.56 |

Regla práctica: VIF mayor que 5 es preocupante y mayor que 10, grave. Aquí conviene quitar las habitaciones, porque repiten la información del área.

### Variables indicadoras (dummy)

Una variable cualitativa entra al modelo con variables 0/1. Si las viviendas pueden ser «casa» o «departamento», se define $D = 1$ si es casa y $D = 0$ si es departamento. Su coeficiente es la diferencia media de precio entre una casa y un departamento con las mismas características. Con $c$ categorías se usan $c - 1$ indicadoras; la categoría sin indicadora es la de referencia.

## 12.6 Supuestos y lectura de salidas de software

Los supuestos se revisan como en la regresión simple: residuos frente a valores ajustados (linealidad y varianza constante), gráfico Q-Q de los residuos (normalidad) y residuos en el orden de los datos (independencia).

```grafico qq
titulo: Q-Q normal de los residuos del modelo de viviendas
Residuo
0.02
-2.52
-1.36
2.54
4.99
-1.45
-2.29
-2.67
5.99
0.53
-4.26
3.30
4.01
-1.85
-4.97
```

Los residuos siguen la recta de forma razonable (Shapiro-Wilk: valor p 0,37).

### Cómo escribir las conclusiones

1. **Modelo global:** la prueba F es significativa ($F = 528{,}8$, valor p < 0,001): el modelo sirve.
2. **Ajuste:** $R^2_{aj} = 0{,}991$: explica casi toda la variación del precio.
3. **Variables:** área y antigüedad son significativas; habitaciones no, por su alta correlación con el área (VIF 7,5).
4. **Interpretación:** con lo demás constante, cada m² suma unos 1068 dólares y cada año de antigüedad resta unos 1130 dólares.
5. **Recomendación:** simplificar el modelo a área y antigüedad y volver a revisar los supuestos.

:::desplegable Comprueba con Python
```python
import numpy as np

area = np.array([85, 120, 95, 150, 70, 110, 130, 90, 160, 100, 140, 75, 125, 105, 115])
hab = np.array([2, 3, 2, 4, 2, 3, 3, 2, 4, 3, 4, 2, 3, 3, 3])
antig = np.array([10, 5, 20, 2, 25, 8, 12, 15, 3, 18, 6, 30, 4, 10, 22])
precio = np.array([98, 145, 96, 192, 70, 132, 148, 95, 205, 112, 170, 68, 158, 124, 118])

X = np.column_stack([np.ones(len(area)), area, hab, antig])
b = np.linalg.solve(X.T @ X, X.T @ precio)
residuos = precio - X @ b
n, k = len(precio), 3
sce = (residuos**2).sum()
sct = ((precio - precio.mean())**2).sum()
r2 = 1 - sce / sct
print("Coeficientes:", b.round(4))
print("R² =", round(r2, 4), " R² ajustado =", round(1 - (1 - r2) * (n - 1) / (n - k - 1), 4))
```
:::
