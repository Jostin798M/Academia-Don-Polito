# Tema 8 · Distribuciones muestrales y teorema del límite central

**Objetivo del tema:** entender que un estimador como $\bar{x}$ es una variable aleatoria, conocer su distribución y usar el teorema del límite central para calcular probabilidades sobre medias y proporciones muestrales.

**Dónde está:** Primer parcial · semanas 5 a 7 (y repaso al inicio del segundo parcial).

**Al terminar, puedes:**

- Explicar qué es la distribución muestral de un estadístico
- Calcular la media y el error estándar de $\bar{X}$ y de $\hat{p}$
- Aplicar el teorema del límite central (TLC) y saber cuándo se puede usar
- Calcular probabilidades sobre medias, totales, proporciones y diferencias de medias
- Reconocer cuándo aparecen la t, la ji-cuadrado y la F

**Apartados:**

- 8.1 Estadísticos y distribuciones muestrales
- 8.2 Distribución de la media muestral
- 8.3 Teorema del límite central
- 8.4 Proporción muestral
- 8.5 Diferencia de medias
- 8.6 Estadísticos con t, ji-cuadrado y F

## 8.1 Estadísticos y distribuciones muestrales

### El estimador también es aleatorio

Si tomas una muestra de 36 clientes y calculas su tiempo medio de atención, obtienes, digamos, $\bar{x} = 8{,}3$ minutos. Con otra muestra de 36 clientes obtendrías otro valor, quizá 7,6. Antes de tomar la muestra, $\bar{X}$ es una **variable aleatoria**: su valor depende de qué clientes salgan.

La **distribución muestral** de un estadístico es la distribución de todos los valores que tomaría en todas las muestras posibles del mismo tamaño. Responde: si el parámetro fuera tal, ¿qué tan probable es observar este estimador?

Esa es la base de todo el segundo parcial: intervalos de confianza y pruebas de hipótesis.

## 8.2 Distribución de la media muestral

Si $X_1, \dots, X_n$ es una muestra aleatoria de una población con media $\mu$ y desviación $\sigma$:

$$
E(\bar{X}) = \mu \qquad \sigma_{\bar{X}} = \frac{\sigma}{\sqrt{n}}
$$

$\sigma_{\bar{X}}$ se llama **error estándar** de la media. Dos consecuencias:

- $\bar{X}$ está centrada en $\mu$: en promedio no se equivoca (es insesgada).
- Su dispersión baja con $\sqrt{n}$: para reducir el error estándar a la mitad hay que cuadruplicar la muestra.

**Si la población es normal**, $\bar{X}$ es exactamente normal para cualquier $n$.

:::llamada 💡 **Población finita.**
Si se muestrea sin reemplazo más del 5 % de una población de tamaño $N$, se multiplica el error estándar por el factor de corrección $\sqrt{\frac{N - n}{N - 1}}$. Por ejemplo, con $N = 500$, $n = 50$ y $\sigma = 10$: $\sigma_{\bar{X}} = \frac{10}{\sqrt{50}}\sqrt{\frac{450}{499}} = 1{,}343$.
:::

## 8.3 Teorema del límite central

### El enunciado

Si $n$ es suficientemente grande (en el curso, $n > 30$), la media muestral es aproximadamente normal **sin importar la forma de la población**:

$$
\bar{X} \sim N\!\left(\mu_X,\ \frac{\sigma_X}{\sqrt{n}}\right)
\qquad
Z = \frac{\bar{X} - \mu_X}{\sigma_X/\sqrt{n}}
$$

Es el resultado más importante del curso: permite usar la tabla normal para medias aunque los datos no sean normales.

### Ejemplo: tiempo de atención

El tiempo de atención en una agencia tiene media 8 minutos y desviación 3 minutos (la distribución tiene cola a la derecha). Se toma una muestra de 36 clientes.

- Error estándar: $3/\sqrt{36} = 0{,}5$ minutos. Por el TLC ($n = 36 > 30$), $\bar{X} \approx N(8;\ 0{,}5)$.
- $P(\bar{X} > 9)$: $z = (9 - 8)/0{,}5 = 2$, así que $P = 1 - 0{,}9772 = 0{,}0228$.
- $P(7{,}5 < \bar{X} < 8{,}5) = P(-1 < Z < 1) = 0{,}6827$.

**Interpretación:** es muy raro (2,3 %) que el promedio de 36 clientes supere los 9 minutos, aunque un cliente individual tarde más de 9 minutos con frecuencia. Si un día se observa $\bar{x} = 9{,}4$, hay motivos para sospechar que el tiempo medio subió.

### Totales

La suma $T = X_1 + \dots + X_n = n\bar{X}$ también es aproximadamente normal, con media $n\mu$ y desviación $\sigma\sqrt{n}$. En el ejemplo, el tiempo total de 36 atenciones: $\mu_T = 288$ min y $\sigma_T = 3\sqrt{36} = 18$ min, y $P(T > 300) = P(Z > 0{,}67) = 0{,}2514$ (con software, 0,2525).

### El TLC en acción

Cada valor de abajo es el **promedio** de 40 tiempos de una población exponencial con media 4 (muy asimétrica). Aun así, los promedios forman una campana alrededor de 4, con desviación cercana a $4/\sqrt{40} = 0{,}63$.

```grafico histogram
titulo: Promedios de 40 tiempos exponenciales (media 4)
opciones: {"normal": true, "meanLine": true, "summary": true}
Promedio
3.69
4.01
4.58
4.95
3.35
4.00
3.45
4.96
3.83
4.18
4.11
4.09
4.71
3.40
2.90
4.18
3.50
3.22
3.87
4.89
3.66
2.75
3.39
4.42
3.86
3.73
3.67
5.61
4.46
3.54
4.24
4.07
3.68
5.28
4.21
3.34
4.56
3.47
3.48
4.56
```

:::desplegable Simúlalo con Python
```python
import numpy as np

rng = np.random.default_rng(7)
promedios = [rng.exponential(scale=4, size=40).mean() for _ in range(2000)]
print("Media de los promedios:", round(np.mean(promedios), 3))
print("Desviación de los promedios:", round(np.std(promedios), 3), " Teoría:", round(4 / np.sqrt(40), 3))
print("P(X̄ > 5) simulada:", np.mean(np.array(promedios) > 5))
```
:::

:::llamada ⚠️ **El TLC habla de la media, no de los datos.**
Con $n = 1000$, los datos individuales siguen teniendo la forma de la población (por ejemplo, asimétrica). Lo que se vuelve normal es la distribución de $\bar{X}$.
:::

## 8.4 Proporción muestral

Si en una población la proporción con cierta característica es $p$, en una muestra de tamaño $n$:

$$
\hat{p} = \frac{X}{n}, \qquad E(\hat{p}) = p, \qquad \sigma_{\hat{p}} = \sqrt{\frac{p(1-p)}{n}}
$$

Si $np \ge 10$ y $n(1-p) \ge 10$, $\hat{p}$ es aproximadamente normal.

*Ejemplo:* el 35 % de los usuarios de una plataforma paga la suscripción premium. En una muestra de 200, ¿probabilidad de que más del 40 % sea premium?

- $\sigma_{\hat{p}} = \sqrt{0{,}35(0{,}65)/200} = 0{,}0337$.
- $z = (0{,}40 - 0{,}35)/0{,}0337 = 1{,}48$, así que $P(\hat{p} > 0{,}40) = 0{,}0694$ (con software, 0,0691).

## 8.5 Diferencia de medias

Con dos muestras independientes, de tamaños $n_1$ y $n_2$:

$$
\bar{X}_1 - \bar{X}_2 \sim N\!\left(\mu_1 - \mu_2,\ \sqrt{\frac{\sigma_1^2}{n_1} + \frac{\sigma_2^2}{n_2}}\right)
$$

*Ejemplo:* en el paralelo A, la nota tiene media 75 y desviación 10 ($n_1 = 40$); en el B, media 72 y desviación 12 ($n_2 = 50$). ¿Probabilidad de que el promedio de A supere al de B por más de 5 puntos?

- Desviación de la diferencia: $\sqrt{100/40 + 144/50} = 2{,}3195$.
- $z = (5 - 3)/2{,}3195 = 0{,}86$, así que $P = 1 - 0{,}8051 = 0{,}1949$.

## 8.6 Estadísticos con t, ji-cuadrado y F

Cuando la población es **normal**:

| Estadístico | Distribución | Para qué |
|---|---|---|
| T = (X̄ − μ) / (S/√n) | t con n − 1 gl | Media con σ desconocida |
| χ² = (n − 1)S² / σ² | ji-cuadrado con n − 1 gl | Varianza |
| F = (S₁²/σ₁²) / (S₂²/σ₂²) | F con n₁ − 1 y n₂ − 1 gl | Cociente de varianzas |

*Ejemplo t:* una población normal tiene $\mu = 50$. En una muestra de 16, $s = 6$. ¿Qué tan probable es obtener $\bar{x} > 53$? $t = (53 - 50)/(6/4) = 2$ con 15 gl: $P(T > 2) = 0{,}032$.

*Ejemplo ji-cuadrado:* si $\sigma^2 = 4$ y $n = 20$, ¿probabilidad de que $s^2 > 6$? $\chi^2 = 19(6)/4 = 28{,}5$ con 19 gl: $P = 0{,}0743$.

:::desplegable Comprueba con Python
```python
from scipy import stats
import numpy as np

print("P(X̄ > 9):", round(stats.norm(8, 3 / np.sqrt(36)).sf(9), 4))
print("P(p̂ > 0.40):", round(stats.norm(0.35, np.sqrt(0.35 * 0.65 / 200)).sf(0.40), 4))
print("P(T > 2), 15 gl:", round(stats.t.sf(2, 15), 4))
print("P(χ² > 28.5), 19 gl:", round(stats.chi2.sf(28.5, 19), 4))
```
:::
