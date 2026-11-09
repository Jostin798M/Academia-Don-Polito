# Tema 6 · Modelos continuos

**Objetivo del tema:** calcular probabilidades con variables continuas, en especial con la normal, la exponencial y la uniforme, y aproximar una binomial con la normal.

**Dónde está:** Primer parcial · semana 4.

**Al terminar, puedes:**

- Usar una función de densidad para calcular probabilidades, media y varianza
- Calcular probabilidades y percentiles de la uniforme y la normal
- Estandarizar con $Z = (X - \mu)/\sigma$ y usar la tabla normal
- Usar la exponencial y relacionarla con la Poisson
- Aproximar la binomial con la normal usando la corrección por continuidad
- Reconocer la t de Student, la ji-cuadrado y la F, que se usan en inferencia

**Apartados:**

- 6.1 Variables continuas y función de densidad
- 6.2 Uniforme continua
- 6.3 Distribución normal
- 6.4 Exponencial y gamma
- 6.5 Aproximación normal a la binomial
- 6.6 t de Student, ji-cuadrado y F

## 6.1 Variables continuas y función de densidad

### La probabilidad es un área

Una variable continua puede tomar cualquier valor de un intervalo. Su comportamiento se describe con una **función de densidad** $f(x)$, y la probabilidad es el **área** bajo la curva:

$$
P(a \le X \le b) = \int_a^b f(x)\,dx
\qquad f(x) \ge 0 \qquad \int_{-\infty}^{\infty} f(x)\,dx = 1
$$

$$
E(X) = \int_{-\infty}^{\infty} x\,f(x)\,dx
\qquad
V(X) = E(X^2) - \mu^2
\qquad
F(x) = \int_{-\infty}^{x} f(t)\,dt
$$

:::llamada 💡 **Un punto no tiene área.**
En una variable continua $P(X = a) = 0$, así que $P(X < a) = P(X \le a)$. Esto cambia respecto a las discretas, donde sí importaba el igual.
:::

### Ejemplo: una densidad polinomial

El tiempo (en horas) que tarda en cargarse una batería tiene densidad $f(x) = \frac{3}{8}x^2$ para $0 \le x \le 2$.

- Es densidad: $\int_0^2 \frac{3}{8}x^2\,dx = \frac{3}{8}\cdot\frac{8}{3} = 1$.
- $P(X < 1) = \int_0^1 \frac{3}{8}x^2\,dx = \frac{1}{8} = 0{,}125$.
- $E(X) = \int_0^2 x\cdot\frac{3}{8}x^2\,dx = \frac{3}{8}\cdot\frac{16}{4} = 1{,}5$ horas.
- $E(X^2) = \frac{3}{8}\cdot\frac{32}{5} = 2{,}4$, así que $V(X) = 2{,}4 - 1{,}5^2 = 0{,}15$.

## 6.2 Uniforme continua

Todos los valores de $[a, b]$ son igual de probables: la densidad es plana.

$$
X \sim U(a, b): \quad f(x) = \frac{1}{b - a},\ a \le x \le b
\qquad E(X) = \frac{a + b}{2} \qquad V(X) = \frac{(b - a)^2}{12}
$$

*Ejemplo:* el bus pasa cada 20 minutos y llegas en un momento cualquiera: tu espera es $X \sim U(0, 20)$. La probabilidad de esperar entre 5 y 12 minutos es $(12 - 5)/20 = 0{,}35$. La espera media es 10 minutos.

## 6.3 Distribución normal

### La campana

La normal describe muchas medidas que resultan de sumar muchos efectos pequeños: estaturas, errores de medición, pesos de productos llenados por una máquina.

$$
X \sim N(\mu, \sigma): \quad f(x) = \frac{1}{\sqrt{2\pi}\,\sigma}\, e^{-\frac{(x - \mu)^2}{2\sigma^2}}
$$

Es simétrica alrededor de $\mu$; $\sigma$ indica qué tan ancha es. Regla empírica: cerca del 68 %, 95 % y 99,7 % de los datos está a menos de 1, 2 y 3 desviaciones de la media.

### Estandarizar

Toda normal se convierte en la **normal estándar** $Z \sim N(0, 1)$, que es la de la tabla:

$$
Z = \frac{X - \mu}{\sigma}
$$

$z$ dice a cuántas desviaciones estándar está $x$ de la media.

### Ejemplo: llenado de botellas

Una máquina llena botellas con $X \sim N(500;\ 12)$ ml.

- $P(X < 485)$: $z = (485 - 500)/12 = -1{,}25$. En la tabla, $P(Z < -1{,}25) = 0{,}1056$. Cerca del 10,6 % de las botellas sale con menos de 485 ml.
- $P(490 < X < 515)$: $z_1 = -0{,}83$, $z_2 = 1{,}25$. $P = 0{,}8944 - 0{,}2033 = 0{,}6911$ (con software, 0,6920).
- **Percentil 95:** se busca $z$ con área 0,95 a la izquierda, $z = 1{,}645$: $x = 500 + 1{,}645(12) = 519{,}74$ ml.

```grafico histogram
titulo: Contenido de 40 botellas de la máquina, con su curva normal
opciones: {"normal": true, "meanLine": true, "summary": false}
Contenido (ml)
487.2
509.4
497.1
513.8
494.0
502.6
521.3
489.9
505.0
498.4
476.5
511.2
500.9
493.3
516.7
503.8
482.1
507.5
499.6
495.2
510.3
490.6
518.9
501.7
486.4
504.4
497.9
524.6
492.5
506.1
499.0
513.1
484.8
508.2
496.6
502.0
515.4
491.1
500.3
498.9
```

:::llamada ⚠️ **Dibuja siempre la campana.**
Antes de buscar en la tabla, marca $\mu$, el valor de $x$ y la región que te piden. La tabla da el área **a la izquierda** de $z$; para la derecha usa $1 - \Phi(z)$, y para un intervalo, la resta de dos áreas.
:::

### El problema inverso

A veces te dan la probabilidad y piden el valor: «¿qué contenido deja al 5 % más bajo?». Se busca $z$ en el cuerpo de la tabla ($z = -1{,}645$) y se despeja $x = \mu + z\sigma = 500 - 1{,}645(12) = 480{,}26$ ml.

## 6.4 Exponencial y gamma

### Exponencial

Modela el **tiempo** hasta un evento cuando los eventos ocurren al azar a una tasa constante: tiempo hasta la próxima falla, la próxima llegada. Se escribe de dos formas, con la media $\beta$ o con la tasa $\lambda = 1/\beta$:

$$
f(x) = \frac{1}{\beta}e^{-x/\beta} = \lambda e^{-\lambda x},\ x \ge 0
\qquad P(X > x) = e^{-x/\beta}
\qquad E(X) = \beta \qquad V(X) = \beta^2
$$

*Ejemplo:* la vida de un ventilador tiene media $\beta = 4$ años.

- $P(T > 6) = e^{-6/4} = 0{,}2231$.
- $P(T < 2) = 1 - e^{-2/4} = 0{,}3935$.
- Mediana: $e^{-m/4} = 0{,}5$, $m = 4\ln 2 = 2{,}77$ años. La mediana es menor que la media: la exponencial tiene cola a la derecha.

### Falta de memoria

$P(T > s + t \mid T > s) = P(T > t)$. Si el ventilador ya funcionó 2 años, la probabilidad de que dure 6 años más es la misma que tenía uno nuevo: $e^{-6/4} = 0{,}2231$. La exponencial no «envejece».

### Relación con la Poisson

Si los eventos llegan como una Poisson con tasa $\lambda$ por unidad de tiempo, el tiempo entre eventos es exponencial con media $1/\lambda$.

| Poisson | Exponencial |
|---|---|
| Cuenta eventos en un tiempo t | Mide el tiempo entre eventos |
| N(t) ~ Poisson(λt) | T ~ Exponencial(λ) |
| E[N(t)] = λt | E[T] = 1/λ |

*Ejemplo:* ocurren 5 fallas por hora. ¿Probabilidad de que pasen más de 20 minutos sin fallas? Con la exponencial: $P(T > 1/3\text{ h}) = e^{-5/3} = 0{,}1889$. Con la Poisson: en 20 minutos $\lambda = 5/3$ y $P(N = 0) = e^{-5/3} = 0{,}1889$. Es la misma pregunta.

### Gamma

Generaliza la exponencial: el tiempo hasta el $\alpha$-ésimo evento. $X \sim G(\alpha, \beta)$, con $E(X) = \alpha\beta$ y $V(X) = \alpha\beta^2$. Con $\alpha = 1$ es la exponencial. Por ejemplo, con $\alpha = 3$ y $\beta = 2$: $E(X) = 6$ y $V(X) = 12$.

## 6.5 Aproximación normal a la binomial

### Cuándo se puede

Si $n$ es grande, la binomial tiene forma de campana. La aproximación es buena cuando

$$
np \ge 10 \qquad \text{y} \qquad n(1 - p) \ge 10
$$

y se usa $Y \sim N\big(\mu = np,\ \sigma = \sqrt{np(1-p)}\big)$.

### Corrección por continuidad

La binomial toma valores enteros; la normal es continua. Cada entero $k$ se representa con el intervalo $[k - 0{,}5;\ k + 0{,}5]$:

$$
P(a \le X \le b) \approx P(a - 0{.}5 \le Y \le b + 0{.}5)
$$

| Binomial | Con la normal |
|---|---|
| P(X ≤ b) | P(Y ≤ b + 0,5) |
| P(X < b) = P(X ≤ b − 1) | P(Y ≤ b − 0,5) |
| P(X ≥ a) | P(Y ≥ a − 0,5) |
| P(X = k) | P(k − 0,5 ≤ Y ≤ k + 0,5) |

### Ejemplo: microchips defectuosos

El 2 % de los microchips sale defectuoso. Se inspeccionan 1000. ¿Probabilidad de encontrar entre 15 y 25 defectuosos, inclusive?

- $np = 20 \ge 10$ y $n(1-p) = 980 \ge 10$: la aproximación es adecuada.
- $\mu = 20$ y $\sigma = \sqrt{1000(0{,}02)(0{,}98)} = 4{,}4272$.
- $P(15 \le X \le 25) \approx P(14{,}5 \le Y \le 25{,}5)$: $z = \pm 1{,}24$, así que $P \approx 0{,}8925 - 0{,}1075 = 0{,}7850$ (con software, $0{,}7859$; la binomial exacta da $0{,}7875$).

Hay cerca de un 78,5 % de probabilidad de encontrar entre 15 y 25 microchips defectuosos: observar más de 25 sería una señal de que el proceso empeoró.

## 6.6 t de Student, ji-cuadrado y F

Estas tres distribuciones aparecen al hacer inferencia (temas 8 a 12). Aquí basta con reconocerlas y leer sus tablas.

| Distribución | Forma | Parámetro | Se usa para |
|---|---|---|---|
| t de Student | Campana simétrica, colas más pesadas que la normal | gl = n − 1 | Medias con σ desconocida |
| Ji-cuadrado χ² | Solo valores positivos, cola a la derecha | gl | Varianzas, tablas de contingencia |
| F de Fisher | Solo valores positivos, cola a la derecha | gl₁, gl₂ | Comparar dos varianzas, ANOVA de regresión |

**Lectura de tablas (valores críticos):**

- $t_{0{,}025;\,10} = 2{,}228$: con 10 grados de libertad, deja 2,5 % a la derecha. Es mayor que $z_{0{,}025} = 1{,}96$ porque la t tiene colas más pesadas; al crecer gl, la t se acerca a la normal.
- $\chi^2_{0{,}05;\,8} = 15{,}507$ (5 % a la derecha) y $\chi^2_{0{,}95;\,8} = 2{,}733$ (5 % a la izquierda). No es simétrica: se buscan los dos extremos por separado.
- $F_{0{,}05;\,4,\,12} = 3{,}259$.

:::desplegable Comprueba con Python
```python
from scipy import stats

print("P(X < 485), N(500, 12):", round(stats.norm(500, 12).cdf(485), 4))
print("Percentil 95:", round(stats.norm(500, 12).ppf(0.95), 2))
print("Exponencial β = 4, P(T > 6):", round(stats.expon(scale=4).sf(6), 4))

n, p = 1000, 0.02
mu, sigma = n * p, (n * p * (1 - p)) ** 0.5
aprox = stats.norm(mu, sigma).cdf(25.5) - stats.norm(mu, sigma).cdf(14.5)
exacta = stats.binom(n, p).cdf(25) - stats.binom(n, p).cdf(14)
print("Aproximación:", round(aprox, 4), " Exacta:", round(exacta, 4))

print("t(0.975; 10) =", round(stats.t.ppf(0.975, 10), 3))
print("χ²(0.95; 8) =", round(stats.chi2.ppf(0.95, 8), 3))
```
:::
