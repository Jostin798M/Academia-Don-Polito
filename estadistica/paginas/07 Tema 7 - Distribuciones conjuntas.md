# Tema 7 · Distribuciones conjuntas

**Objetivo del tema:** estudiar dos variables aleatorias a la vez: sus probabilidades conjuntas, marginales y condicionales, su covarianza y su correlación, y decidir si son independientes.

**Dónde está:** Primer parcial · semana 5.

**Al terminar, puedes:**

- Leer una tabla de probabilidad conjunta y obtener las marginales
- Calcular distribuciones y esperanzas condicionales
- Calcular $E(XY)$, la covarianza y el coeficiente de correlación $\rho$
- Probar si dos variables aleatorias son independientes
- Calcular la media y la varianza de una combinación $aX + bY$
- Trabajar con una densidad conjunta continua sencilla

**Apartados:**

- 7.1 Distribución conjunta y marginales
- 7.2 Distribuciones condicionales
- 7.3 Covarianza, correlación e independencia
- 7.4 Combinaciones lineales
- 7.5 Caso continuo

## 7.1 Distribución conjunta y marginales

### Dos variables, una tabla

Cuando dos variables discretas se observan juntas, su **función de probabilidad conjunta** da la probabilidad de cada pareja:

$$
f(x, y) = P(X = x,\ Y = y), \qquad \sum_x \sum_y f(x, y) = 1
$$

### Ejemplo: ventas en una hora

En una tienda de tecnología, $X$ = computadoras vendidas e $Y$ = impresoras vendidas en una hora:

| X \ Y | 0 | 1 | 2 | f(x) |
|---|---|---|---|---|
| 0 | 0.20 | 0.06 | 0.02 | =SUMA(B2:D2) |
| 1 | 0.14 | 0.20 | 0.06 | =SUMA(B3:D3) |
| 2 | 0.04 | 0.10 | 0.18 | =SUMA(B4:D4) |
| h(y) | =SUMA(B2:B4) | =SUMA(C2:C4) | =SUMA(D2:D4) | =SUMA(E2:E4) |

- $P(X = 1, Y = 1) = 0{,}20$: en el 20 % de las horas se vende exactamente una computadora y una impresora.
- $P(X = Y) = 0{,}20 + 0{,}20 + 0{,}18 = 0{,}58$.
- $P(X + Y \ge 3) = f(1,2) + f(2,1) + f(2,2) = 0{,}34$.

### Marginales

Las **marginales** se obtienen sumando la tabla por filas o por columnas. Son las distribuciones de cada variable por separado:

$$
f(x) = \sum_y f(x, y) \qquad h(y) = \sum_x f(x, y)
$$

Aquí $f(x)$: 0,28; 0,40; 0,32 y $h(y)$: 0,38; 0,36; 0,26. Con ellas: $E(X) = 1{,}04$ computadoras y $E(Y) = 0{,}88$ impresoras por hora.

## 7.2 Distribuciones condicionales

Si se sabe que $X = x$, la distribución de $Y$ cambia. Se divide la fila de $x$ para su marginal:

$$
f(y \mid x) = \frac{f(x, y)}{f(x)}
\qquad
E(Y \mid X = x) = \sum_y y\, f(y \mid x)
$$

En una hora en que se venden 2 computadoras ($f(2) = 0{,}32$):

| y | 0 | 1 | 2 |
|---|---|---|---|
| f(y \| X = 2) | =0.04/0.32 | =0.10/0.32 | =0.18/0.32 |

$E(Y \mid X = 2) = 0(0{,}125) + 1(0{,}3125) + 2(0{,}5625) = 1{,}4375$ impresoras. Cuando se venden dos computadoras, se esperan más impresoras que en general ($0{,}88$): las dos ventas van juntas.

## 7.3 Covarianza, correlación e independencia

### Covarianza

$$
\text{Cov}(X, Y) = E(XY) - E(X)E(Y),
\qquad
E(XY) = \sum_x\sum_y x\,y\,f(x, y)
$$

Con la tabla: $E(XY) = 1(1)(0{,}20) + 1(2)(0{,}06) + 2(1)(0{,}10) + 2(2)(0{,}18) = 1{,}24$. Entonces $\text{Cov}(X, Y) = 1{,}24 - 1{,}04(0{,}88) = 0{,}3248$.

### Correlación

$$
\rho = \frac{\text{Cov}(X, Y)}{\sigma_X\,\sigma_Y}, \qquad -1 \le \rho \le 1
$$

$V(X) = E(X^2) - E(X)^2 = 1{,}68 - 1{,}04^2 = 0{,}5984$ y $V(Y) = 1{,}40 - 0{,}88^2 = 0{,}6256$. Así $\rho = 0{,}3248/\sqrt{0{,}5984 \times 0{,}6256} = 0{,}5309$: asociación lineal positiva moderada.

### Independencia

$X$ e $Y$ son **independientes** si para **todas** las parejas:

$$
f(x, y) = f(x)\,h(y)
$$

Basta una pareja que no cumpla para que sean dependientes. Aquí $f(0, 0) = 0{,}20$, pero $f(0)\,h(0) = 0{,}28 \times 0{,}38 = 0{,}1064$: **no son independientes**.

:::llamada ⚠️ **Covarianza cero no garantiza independencia.**
Si $X$ e $Y$ son independientes, su covarianza es 0. Pero al revés no siempre: puede haber una relación no lineal con covarianza 0. Para concluir independencia hay que revisar $f(x,y) = f(x)h(y)$ en todas las celdas.
:::

## 7.4 Combinaciones lineales

Para cualquier par de variables:

$$
E(aX + bY) = a\,E(X) + b\,E(Y)
$$

$$
V(aX + bY) = a^2 V(X) + b^2 V(Y) + 2ab\,\text{Cov}(X, Y)
$$

Si son independientes, el último término desaparece.

### Ejemplo: ingreso por hora

Cada computadora deja 600 dólares y cada impresora 150. Ingreso por hora: $T = 600X + 150Y$.

- $E(T) = 600(1{,}04) + 150(0{,}88) = 756$ dólares.
- $V(T) = 600^2(0{,}5984) + 150^2(0{,}6256) + 2(600)(150)(0{,}3248) = 287\,964$, así que $\sigma_T = 536{,}62$ dólares.

Si se ignorara la covarianza, la desviación saldría menor (479,06): como las dos ventas suben juntas, el ingreso es más variable de lo que parecería.

## 7.5 Caso continuo

Con dos variables continuas, la **densidad conjunta** $f(x, y)$ cumple $\iint f(x, y)\,dx\,dy = 1$, y la probabilidad de una región es una integral doble. Las marginales se obtienen integrando la otra variable:

$$
f_X(x) = \int f(x, y)\,dy \qquad f(y \mid x) = \frac{f(x, y)}{f_X(x)}
$$

### Ejemplo

$f(x, y) = x + y$ para $0 \le x \le 1$ y $0 \le y \le 1$.

- Es densidad: $\int_0^1\!\int_0^1 (x + y)\,dy\,dx = \int_0^1 (x + \tfrac{1}{2})\,dx = 1$.
- $P(X < \tfrac12, Y < \tfrac12) = \int_0^{1/2}\!\int_0^{1/2}(x + y)\,dy\,dx = 0{,}125$.
- Marginal: $f_X(x) = x + \tfrac12$, y $E(X) = \int_0^1 x(x + \tfrac12)\,dx = \tfrac{7}{12}$.
- $E(XY) = \tfrac13$, así que $\text{Cov}(X, Y) = \tfrac13 - (\tfrac{7}{12})^2 = -0{,}0069$. No son independientes: $f(x, y) = x + y$ no se puede escribir como un producto $g(x)\,h(y)$.

:::desplegable Comprueba con Python
```python
import numpy as np

P = np.array([[0.20, 0.06, 0.02],
              [0.14, 0.20, 0.06],
              [0.04, 0.10, 0.18]])
valores = np.array([0, 1, 2])
fx, hy = P.sum(axis=1), P.sum(axis=0)
EX, EY = valores @ fx, valores @ hy
EXY = valores @ P @ valores
cov = EXY - EX * EY
VX = valores**2 @ fx - EX**2
VY = valores**2 @ hy - EY**2
print("Cov =", round(cov, 4), " ρ =", round(cov / np.sqrt(VX * VY), 4))
print("¿Independientes?", np.allclose(P, np.outer(fx, hy)))
```
:::
