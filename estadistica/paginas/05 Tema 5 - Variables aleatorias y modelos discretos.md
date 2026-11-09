# Tema 5 · Variables aleatorias y modelos discretos

**Objetivo del tema:** describir una variable aleatoria discreta con su función de probabilidad, su media y su varianza, y reconocer qué modelo (binomial, Poisson, binomial negativa, hipergeométrica) describe una situación.

**Dónde está:** Primer parcial · semanas 3 y 4.

**Al terminar, puedes:**

- Distinguir variables aleatorias discretas y continuas
- Verificar que una función es de probabilidad y calcular $F(x)$
- Calcular $E(X)$, $E(X^2)$, $V(X)$ y la desviación estándar
- Identificar los parámetros de cada modelo a partir del enunciado
- Calcular probabilidades con la binomial, la binomial negativa, la Poisson y la hipergeométrica
- Aproximar una binomial con una Poisson cuando corresponde

**Apartados:**

- 5.1 Variables aleatorias y función de probabilidad
- 5.2 Valor esperado y varianza
- 5.3 Uniforme, Bernoulli y binomial
- 5.4 Binomial negativa y geométrica
- 5.5 Poisson
- 5.6 Hipergeométrica

## 5.1 Variables aleatorias y función de probabilidad

### Qué es una variable aleatoria

Una **variable aleatoria** $X$ asigna un número a cada resultado de un experimento. Al lanzar tres monedas, $X$ = «número de caras» convierte $CSC$ en el número 2.

- **Discreta:** toma valores aislados que se pueden contar: número de defectos, de clientes, de éxitos.
- **Continua:** toma cualquier valor en un intervalo: tiempo, peso, voltaje. Se estudia en el Tema 6.

### Función de probabilidad

Para una variable discreta, $f(x) = P(X = x)$ cumple dos condiciones:

$$
f(x) \ge 0 \qquad \text{y} \qquad \sum_{x} f(x) = 1
$$

La **función de distribución acumulada** suma hasta $x$:

$$
F(x) = P(X \le x) = \sum_{t \le x} f(t)
$$

### Ejemplo: celulares vendidos por hora

Una tienda registró cuántos celulares vende por hora:

| x | f(x) | F(x) | x·f(x) | x²·f(x) |
|---|---|---|---|---|
| 0 | 0.10 | =B2 | =A2*B2 | =A2^2*B2 |
| 1 | 0.25 | =C2+B3 | =A3*B3 | =A3^2*B3 |
| 2 | 0.35 | =C3+B4 | =A4*B4 | =A4^2*B4 |
| 3 | 0.20 | =C4+B5 | =A5*B5 | =A5^2*B5 |
| 4 | 0.10 | =C5+B6 | =A6*B6 | =A6^2*B6 |
| Suma | =SUMA(B2:B6) |  | =SUMA(D2:D6) | =SUMA(E2:E6) |

```grafico bar
titulo: Función de probabilidad de X
x, f(x)
0, 0.10
1, 0.25
2, 0.35
3, 0.20
4, 0.10
```

- Es función de probabilidad: todas las $f(x)$ son positivas y suman 1.
- $P(X \le 2) = F(2) = 0{,}70$.
- $P(X \ge 2) = 1 - F(1) = 1 - 0{,}35 = 0{,}65$.
- $P(1 \le X \le 3) = F(3) - F(0) = 0{,}90 - 0{,}10 = 0{,}80$.

:::llamada ⚠️ **Con variables discretas, ≤ y < no son lo mismo.**
$P(X < 2) = F(1) = 0{,}35$, pero $P(X \le 2) = F(2) = 0{,}70$. Antes de calcular, escribe qué valores entran.
:::

## 5.2 Valor esperado y varianza

El **valor esperado** es la media de la variable a largo plazo; la **varianza** mide cuánto se aleja de ella:

$$
E(X) = \mu = \sum_x x\,f(x)
\qquad
V(X) = \sigma^2 = E(X^2) - [E(X)]^2,\quad E(X^2) = \sum_x x^2 f(x)
$$

Con la tabla de los celulares:

- $E(X) = 1{,}95$ celulares por hora.
- $E(X^2) = 5{,}05$, así que $V(X) = 5{,}05 - 1{,}95^2 = 1{,}2475$ y $\sigma = 1{,}1169$.

**Interpretación:** en promedio, a largo plazo, la tienda vende 1,95 celulares por hora. No significa que en una hora venda 1,95: es el promedio de muchas horas.

### Propiedades útiles

- $E(aX + b) = a\,E(X) + b$
- $V(aX + b) = a^2\,V(X)$: sumar una constante no cambia la varianza.

*Ejemplo:* si cada celular deja 40 dólares de ganancia y la tienda paga 25 dólares por hora de alquiler, la ganancia por hora es $G = 40X - 25$: $E(G) = 40(1{,}95) - 25 = 53$ dólares y $\sigma_G = 40(1{,}1169) = 44{,}68$ dólares.

## 5.3 Uniforme, Bernoulli y binomial

### Uniforme discreta

Los $k$ valores son igualmente probables: $f(x) = 1/k$. Ejemplo: el número de un dado, $f(x) = 1/6$.

### Bernoulli

Un solo ensayo con dos resultados: éxito (1) con probabilidad $p$, o fracaso (0). $E(X) = p$ y $V(X) = p(1-p)$.

### Binomial

$X$ cuenta los **éxitos** en $n$ ensayos de Bernoulli. Se usa cuando:

1. Hay un número fijo $n$ de ensayos.
2. Cada ensayo tiene solo dos resultados.
3. La probabilidad de éxito $p$ es la misma en todos.
4. Los ensayos son independientes.

$$
X \sim B(n, p): \quad P(X = x) = \binom{n}{x} p^x (1-p)^{n-x},\quad x = 0, 1, \dots, n
$$

$$
E(X) = np \qquad V(X) = np(1-p)
$$

### Ejemplo: devoluciones

El 15 % de los pedidos de una tienda en línea se devuelve. Se revisan 12 pedidos al azar. $X$ = número de devueltos, $X \sim B(12;\ 0{,}15)$.

- $P(X = 2) = \binom{12}{2}(0{,}15)^2(0{,}85)^{10} = 0{,}2924$.
- $P(X \le 2) = 0{,}7358$.
- $P(X \ge 2) = 1 - P(X \le 1) = 0{,}5565$.
- $E(X) = 12(0{,}15) = 1{,}8$ pedidos y $\sigma = \sqrt{12(0{,}15)(0{,}85)} = 1{,}2369$.

```grafico bar
titulo: B(12; 0,15): probabilidad de x pedidos devueltos
x, P(X = x)
0, 0.1422
1, 0.3012
2, 0.2924
3, 0.1720
4, 0.0683
5, 0.0193
6, 0.0040
7, 0.0006
```

:::desplegable Comprueba con Python
```python
from scipy import stats

X = stats.binom(n=12, p=0.15)
print("P(X = 2)  =", round(X.pmf(2), 4))
print("P(X <= 2) =", round(X.cdf(2), 4))
print("P(X >= 2) =", round(X.sf(1), 4))     # sf(1) = P(X > 1)
print("E(X) =", X.mean(), "  V(X) =", round(X.var(), 4))
```
:::

## 5.4 Binomial negativa y geométrica

### Binomial negativa

Ahora el número de éxitos está fijo y lo aleatorio es **cuántos ensayos** hacen falta. $X$ = número del ensayo en el que ocurre el $k$-ésimo éxito:

$$
X \sim BN(k, p): \quad P(X = x) = \binom{x-1}{k-1} p^k (1-p)^{x-k},\quad x = k, k+1, \dots
$$

$$
E(X) = \frac{k}{p} \qquad V(X) = \frac{k(1-p)}{p^2}
$$

El último ensayo es necesariamente un éxito; los otros $k-1$ éxitos se reparten entre los $x-1$ anteriores, de ahí el $\binom{x-1}{k-1}$.

### Geométrica

Es el caso $k = 1$: el número del ensayo del **primer** éxito. $P(X = x) = p(1-p)^{x-1}$, $E(X) = 1/p$.

### Ejemplo: llamadas de venta

Un vendedor cierra una venta en el 40 % de sus llamadas. Necesita 3 ventas.

- ¿Probabilidad de lograr la 3.ª venta justo en la 6.ª llamada? $\binom{5}{2}(0{,}4)^3(0{,}6)^3 = 0{,}1382$.
- ¿Cuántas llamadas espera hacer? $E(X) = 3/0{,}4 = 7{,}5$ llamadas, con $V(X) = 3(0{,}6)/0{,}4^2 = 11{,}25$.
- ¿Probabilidad de que la **primera** venta llegue en la 4.ª llamada? Geométrica: $(0{,}6)^3(0{,}4) = 0{,}0864$.

:::llamada ⚠️ **Lee qué cuenta X.**
Algunos libros definen la binomial negativa como el número de **fracasos** antes del $k$-ésimo éxito. En este curso $X$ es el número de **ensayos**, así que empieza en $k$. scipy usa la otra definición: si $Y$ = fracasos, $X = Y + k$.
:::

## 5.5 Poisson

### Cuándo se usa

$X$ cuenta cuántas veces ocurre un evento en un intervalo de tiempo, área o volumen, cuando los eventos ocurren de forma independiente y a una tasa promedio constante $\lambda$: llamadas por hora, baches por kilómetro, errores por página.

$$
X \sim P(\lambda): \quad P(X = x) = \frac{e^{-\lambda}\lambda^x}{x!},\quad x = 0, 1, 2, \dots
\qquad E(X) = V(X) = \lambda
$$

:::llamada 💡 **Ajusta λ al intervalo de la pregunta.**
Si llegan 4 clientes por hora en promedio, en media hora el promedio es $\lambda = 2$ y en 3 horas, $\lambda = 12$. La tasa es proporcional al tamaño del intervalo.
:::

### Ejemplo: averías en una repetidora

Una estación repetidora presenta en promedio 2 averías cada 100 horas.

- En las próximas 50 horas, $\lambda = 1$: $P(X = 0) = e^{-1} = 0{,}3679$.
- En las próximas 200 horas, $\lambda = 4$: $P(X \le 2) = e^{-4}(1 + 4 + 8) = 0{,}2381$.
- Si cada intervención cuesta 60 dólares, el costo esperado en 200 horas es $60 \times 4 = 240$ dólares.

```grafico bar
titulo: Poisson con λ = 4: averías en 200 horas
x, P(X = x)
0, 0.0183
1, 0.0733
2, 0.1465
3, 0.1954
4, 0.1954
5, 0.1563
6, 0.1042
7, 0.0595
8, 0.0298
9, 0.0132
```

### Aproximación de la binomial

Si $n$ es grande y $p$ pequeño (por ejemplo, $n \ge 20$ y $p \le 0{,}05$), $B(n, p) \approx P(\lambda = np)$. Con $n = 200$ y $p = 0{,}01$: $P(X = 3)$ exacta es $0{,}1814$ y con Poisson ($\lambda = 2$), $0{,}1804$.

## 5.6 Hipergeométrica

### Muestreo sin reemplazo

La binomial supone que $p$ no cambia entre ensayos. Si se eligen $n$ elementos **sin reemplazo** de una población pequeña de $N$, con $M$ éxitos, la probabilidad cambia en cada extracción. $X$ = éxitos en la muestra:

$$
P(X = x) = \frac{\binom{M}{x}\binom{N - M}{n - x}}{\binom{N}{n}}
\qquad
E(X) = n\frac{M}{N}
\qquad
V(X) = n\frac{M}{N}\left(1 - \frac{M}{N}\right)\frac{N - n}{N - 1}
$$

### Ejemplo: control de un lote

Un lote de 20 medidores tiene 6 defectuosos. Un inspector toma 5 sin reemplazo.

- $P(X = 2) = \binom{6}{2}\binom{14}{3}/\binom{20}{5} = 0{,}3522$.
- $P(X \ge 1) = 1 - \binom{14}{5}/\binom{20}{5} = 0{,}8709$.
- $E(X) = 5 \cdot 6/20 = 1{,}5$ y $V(X) = 0{,}8289$.

Si el lote fuera de 20 000 medidores, sacar 5 apenas cambiaría la proporción, y la binomial $B(5;\ 0{,}3)$ daría casi lo mismo.

### Cómo elegir el modelo

| La pregunta es… | Modelo |
|---|---|
| ¿Cuántos éxitos en n ensayos independientes? | Binomial |
| ¿En qué ensayo llega el k-ésimo éxito? | Binomial negativa (k = 1: geométrica) |
| ¿Cuántos eventos en un intervalo, a una tasa λ? | Poisson |
| ¿Cuántos éxitos al sacar n sin reemplazo de un grupo pequeño? | Hipergeométrica |

:::desplegable Comprueba con Python
```python
from scipy import stats

print("Poisson λ=4, P(X<=2):", round(stats.poisson(4).cdf(2), 4))
H = stats.hypergeom(M=20, n=6, N=5)   # en scipy: M = población, n = éxitos, N = muestra
print("Hipergeométrica P(X=2):", round(H.pmf(2), 4))
# Binomial negativa con X = ensayos: scipy cuenta fracasos, así que X = Y + k
k, p = 3, 0.4
print("BN P(X=6):", round(stats.nbinom(k, p).pmf(6 - k), 4))
```
:::
