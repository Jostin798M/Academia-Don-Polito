# Tema 9 · Intervalos de confianza

**Objetivo del tema:** estimar un parámetro con un rango de valores plausibles y un nivel de confianza, para una y para dos poblaciones, y calcular el tamaño de muestra necesario.

**Dónde está:** Segundo parcial · semanas 8 a 10.

**Al terminar, puedes:**

- Interpretar correctamente un intervalo y su nivel de confianza
- Construir intervalos para una media (con $\sigma$ conocida o desconocida), una proporción y una varianza
- Calcular el tamaño de muestra para un margen de error dado
- Construir intervalos para diferencias de medias, diferencias de proporciones y cocientes de varianzas
- Elegir la fórmula correcta según los datos del enunciado

**Apartados:**

- 9.1 La idea de un intervalo de confianza
- 9.2 Media de una población
- 9.3 Tamaño de muestra
- 9.4 Proporción de una población
- 9.5 Varianza de una población
- 9.6 Dos poblaciones

## 9.1 La idea de un intervalo de confianza

### Estimar con un margen

Un estimador puntual, como $\bar{x} = 7{,}2$ horas, casi nunca coincide exactamente con $\mu$. Un **intervalo de confianza** da un rango, con la forma general:

$$
\text{estimador} \pm (\text{valor crítico}) \times (\text{error estándar})
$$

El producto (valor crítico × error estándar) es el **margen de error** $E$.

### Qué significa «95 % de confianza»

Si se repitiera el muestreo muchas veces y en cada muestra se construyera el intervalo, cerca del 95 % de esos intervalos contendría a $\mu$. El 95 % es una propiedad del **método**, no de un intervalo en particular.

:::llamada ⚠️ **La frase correcta.**
Correcto: «Con un 95 % de confianza, el tiempo medio de sueño está entre 6,78 y 7,62 horas». Incorrecto: «Hay 95 % de probabilidad de que $\mu$ esté entre 6,78 y 7,62»: $\mu$ es fijo; o está o no está en ese intervalo. Tampoco significa que el 95 % de los **estudiantes** duerma entre esos valores: el intervalo es para la **media**.
:::

### Valores críticos más usados

| Confianza | α | z(α/2) |
|---|---|---|
| 90 % | 0.10 | 1.645 |
| 95 % | 0.05 | 1.960 |
| 99 % | 0.01 | 2.576 |

Más confianza implica un intervalo más ancho; más datos, uno más angosto.

## 9.2 Media de una población

### Con σ conocida (o n grande)

$$
\bar{x} \pm z_{\alpha/2}\,\frac{\sigma}{\sqrt{n}}
$$

*Ejemplo:* en una muestra de 50 estudiantes, el sueño medio es 7,2 horas; por estudios previos $\sigma = 1{,}5$ horas. IC del 95 %:

$$
7{,}2 \pm 1{,}96\,\frac{1{,}5}{\sqrt{50}} = 7{,}2 \pm 0{,}4158 \;\Rightarrow\; (6{,}78;\ 7{,}62)
$$

### Con σ desconocida y población normal

Se reemplaza $\sigma$ por $s$ y $z$ por $t$ con $n - 1$ grados de libertad:

$$
\bar{x} \pm t_{\alpha/2,\,n-1}\,\frac{s}{\sqrt{n}}
$$

*Ejemplo:* resistencia (MPa) de 12 probetas de concreto:

```text
23.1  25.4  22.8  24.9  26.2  23.7  25.0  24.3  22.5  25.8  24.6  23.9
```

- $\bar{x} = 24{,}35$ y $s = 1{,}1844$.
- $t_{0{,}025;\,11} = 2{,}201$.
- $E = 2{,}201 \times 1{,}1844/\sqrt{12} = 0{,}7525$, así que el IC del 95 % es $(23{,}60;\ 25{,}10)$ MPa.

```grafico qq
titulo: ¿Son normales las 12 resistencias?
Resistencia (MPa)
23.1
25.4
22.8
24.9
26.2
23.7
25.0
24.3
22.5
25.8
24.6
23.9
```

Los puntos siguen la recta: el supuesto de normalidad es razonable y la t es apropiada.

:::llamada 💡 **¿z o t?**
Si conoces $\sigma$ de la población: $z$. Si solo tienes $s$ de la muestra: $t$ con $n - 1$ gl (y la población debe ser aproximadamente normal). Con $n > 30$ ambas dan casi lo mismo, y muchos cursos aceptan $z$ con $s$.
:::

## 9.3 Tamaño de muestra

¿Cuántos datos hacen falta para que el margen de error no supere $E$?

$$
n = \left(\frac{z_{\alpha/2}\,\sigma}{E}\right)^2
\qquad
n = \frac{z_{\alpha/2}^2\,\hat{p}(1-\hat{p})}{E^2}
$$

**Siempre se redondea hacia arriba.**

- Para estimar el gasto medio con $\sigma = 12$ dólares y un error de 3 dólares al 95 %: $n = (1{,}96 \cdot 12/3)^2 = 61{,}46$, se necesitan **62** personas.
- Para una proporción sin información previa se usa $\hat{p} = 0{,}5$, que da el $n$ más grande: con $E = 0{,}03$ al 95 %, $n = 1{,}96^2(0{,}25)/0{,}03^2 = 1067{,}07$, es decir, **1068** personas. Así se calcula el tamaño de muchas encuestas electorales.

## 9.4 Proporción de una población

$$
\hat{p} \pm z_{\alpha/2}\sqrt{\frac{\hat{p}(1-\hat{p})}{n}}
\qquad \text{si } n\hat{p} \ge 10 \text{ y } n(1-\hat{p}) \ge 10
$$

*Ejemplo:* de 400 usuarios encuestados, 138 usan la app más de una hora diaria. $\hat{p} = 0{,}345$.

$$
0{,}345 \pm 1{,}96\sqrt{\frac{0{,}345(0{,}655)}{400}} = 0{,}345 \pm 0{,}0466 \;\Rightarrow\; (0{,}298;\ 0{,}392)
$$

Con 95 % de confianza, entre el 29,8 % y el 39,2 % de todos los usuarios usa la app más de una hora al día.

## 9.5 Varianza de una población

Con población normal, $(n-1)S^2/\sigma^2$ sigue una ji-cuadrado con $n - 1$ gl. El intervalo **no es simétrico**:

$$
\left(\frac{(n-1)s^2}{\chi^2_{\alpha/2,\,n-1}},\ \frac{(n-1)s^2}{\chi^2_{1-\alpha/2,\,n-1}}\right)
$$

donde $\chi^2_{\alpha/2}$ deja $\alpha/2$ a la derecha (el valor grande).

*Ejemplo:* con las 12 probetas, $s^2 = 1{,}4027$, $\chi^2_{0{,}025;\,11} = 21{,}920$ y $\chi^2_{0{,}975;\,11} = 3{,}816$:

- IC de $\sigma^2$: $(11 \cdot 1{,}4027/21{,}920;\ 11 \cdot 1{,}4027/3{,}816) = (0{,}704;\ 4{,}044)$.
- IC de $\sigma$: se saca raíz a los extremos: $(0{,}839;\ 2{,}011)$ MPa.

## 9.6 Dos poblaciones

### Diferencia de medias, varianzas conocidas o muestras grandes

$$
(\bar{x}_1 - \bar{x}_2) \pm z_{\alpha/2}\sqrt{\frac{\sigma_1^2}{n_1} + \frac{\sigma_2^2}{n_2}}
$$

*Ejemplo:* en la ciudad A ($n_1 = 60$) el gasto mensual en internet es 520 con $s = 80$; en la B ($n_2 = 75$), 490 con $s = 95$. IC del 95 % para $\mu_A - \mu_B$: $30 \pm 1{,}96(15{,}067) = (0{,}47;\ 59{,}53)$. Como el intervalo no contiene el 0, hay evidencia de que en A se gasta más.

### Diferencia de medias, varianzas desconocidas pero iguales

Se combinan las dos varianzas en la **varianza combinada**:

$$
s_p^2 = \frac{(n_1 - 1)s_1^2 + (n_2 - 1)s_2^2}{n_1 + n_2 - 2}
\qquad
(\bar{x}_1 - \bar{x}_2) \pm t_{\alpha/2,\,n_1+n_2-2}\; s_p\sqrt{\frac{1}{n_1} + \frac{1}{n_2}}
$$

*Ejemplo:* con el método A, 10 estudiantes sacan $\bar{x}_1 = 78{,}4$ ($s_1 = 6{,}2$); con el B, 12 estudiantes sacan $\bar{x}_2 = 72{,}1$ ($s_2 = 5{,}8$).

| Cálculo | Valor |
|---|---|
| s²p | =(9*6.2^2+11*5.8^2)/20 |
| sp | =RAIZ(B2) |
| t(0.025; 20) | 2.086 |
| Margen E | =B4*B3*RAIZ(1/10+1/12) |
| Límite inferior | =6.3-B5 |
| Límite superior | =6.3+B5 |

El IC del 95 % para $\mu_A - \mu_B$ es $(0{,}96;\ 11{,}64)$ puntos: el método A da notas más altas.

### Varianzas desconocidas y distintas (Welch)

Se usa $\sqrt{s_1^2/n_1 + s_2^2/n_2}$ y una t con grados de libertad aproximados (fórmula de Welch-Satterthwaite). Con los mismos datos, $gl \approx 18{,}75$ y el intervalo es $(0{,}90;\ 11{,}70)$, casi igual.

### Diferencia de proporciones

$$
(\hat{p}_1 - \hat{p}_2) \pm z_{\alpha/2}\sqrt{\frac{\hat{p}_1(1-\hat{p}_1)}{n_1} + \frac{\hat{p}_2(1-\hat{p}_2)}{n_2}}
$$

*Ejemplo:* 84 de 200 clientes de la versión nueva de una página compraron, frente a 66 de 220 en la versión antigua. $\hat{p}_1 = 0{,}42$ y $\hat{p}_2 = 0{,}30$: IC del 95 % para $p_1 - p_2$: $0{,}12 \pm 1{,}96(0{,}0466) = (0{,}029;\ 0{,}211)$. La versión nueva convierte mejor.

### Cociente de varianzas

$$
\left(\frac{s_1^2}{s_2^2}\cdot\frac{1}{F_{\alpha/2;\,n_1-1,\,n_2-1}},\ \frac{s_1^2}{s_2^2}\cdot F_{\alpha/2;\,n_2-1,\,n_1-1}\right)
$$

Con los métodos A y B: $s_1^2/s_2^2 = 1{,}143$ y el IC del 95 % es $(0{,}318;\ 4{,}470)$. Como **contiene el 1**, es razonable suponer varianzas iguales, y la varianza combinada era apropiada.

### Qué fórmula usar

| Parámetro | Situación | Fórmula |
|---|---|---|
| μ | σ conocida o n > 30 | z |
| μ | σ desconocida, población normal | t con n − 1 gl |
| p | np̂ ≥ 10 y n(1 − p̂) ≥ 10 | z |
| σ² | Población normal | χ² con n − 1 gl |
| μ₁ − μ₂ | σ conocidas o muestras grandes | z |
| μ₁ − μ₂ | σ desconocidas e iguales | t con varianza combinada |
| μ₁ − μ₂ | σ desconocidas y distintas | t de Welch |
| p₁ − p₂ | Muestras grandes | z |
| σ₁²/σ₂² | Poblaciones normales | F |

:::desplegable Comprueba con Python
```python
import numpy as np
from scipy import stats

datos = np.array([23.1, 25.4, 22.8, 24.9, 26.2, 23.7, 25.0, 24.3, 22.5, 25.8, 24.6, 23.9])
n, media, s = len(datos), datos.mean(), datos.std(ddof=1)
print("IC 95 % de μ:", stats.t.interval(0.95, n - 1, loc=media, scale=s / np.sqrt(n)))

chi_der, chi_izq = stats.chi2.ppf(0.975, n - 1), stats.chi2.ppf(0.025, n - 1)
print("IC 95 % de σ²:", ((n - 1) * s**2 / chi_der, (n - 1) * s**2 / chi_izq))

p = 138 / 400
print("IC 95 % de p:", stats.norm.interval(0.95, loc=p, scale=np.sqrt(p * (1 - p) / 400)))
```
:::
