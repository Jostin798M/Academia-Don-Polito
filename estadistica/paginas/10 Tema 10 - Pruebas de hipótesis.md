# Tema 10 · Pruebas de hipótesis

**Objetivo del tema:** decidir con datos si una afirmación sobre una población es razonable, controlando la probabilidad de equivocarse, y analizar tablas con la prueba ji-cuadrado.

**Dónde está:** Segundo parcial · semanas 8 a 11.

**Al terminar, puedes:**

- Plantear $H_0$ y $H_1$ a partir de un enunciado
- Explicar los errores tipo I y tipo II y el nivel de significancia
- Decidir con el valor crítico o con el valor p
- Hacer pruebas para una media, una proporción y una varianza
- Comparar dos medias, dos proporciones y dos varianzas
- Usar la ji-cuadrado para independencia y bondad de ajuste

**Apartados:**

- 10.1 Lógica de una prueba de hipótesis
- 10.2 Errores, significancia y valor p
- 10.3 Pruebas para una población
- 10.4 Pruebas para dos poblaciones
- 10.5 Ji-cuadrado de independencia
- 10.6 Ji-cuadrado de bondad de ajuste

## 10.1 Lógica de una prueba de hipótesis

### Como en un juicio

Una prueba de hipótesis funciona como un juicio: se parte de la **presunción** ($H_0$, «es inocente») y solo se rechaza si la evidencia es muy difícil de explicar bajo esa presunción.

- **Hipótesis nula** $H_0$: lo que se supone cierto mientras no haya evidencia en contra. Siempre lleva el igual: $\mu = 500$, $p = 0{,}30$.
- **Hipótesis alternativa** $H_1$: lo que se quiere probar. Puede ser bilateral ($\ne$) o unilateral ($<$ o $>$).

| El enunciado dice… | H₁ |
|---|---|
| «¿Es distinto de…?», «¿cambió?» | ≠ (bilateral) |
| «¿Es menor que…?», «¿disminuyó?», «¿llena de menos?» | < (cola izquierda) |
| «¿Es mayor que…?», «¿aumentó?», «¿supera?» | > (cola derecha) |

### Los cinco pasos

1. Plantear $H_0$ y $H_1$.
2. Fijar el nivel de significancia $\alpha$ (por lo general 0,05).
3. Calcular el **estadístico de prueba** con los datos.
4. Decidir: con la región crítica o con el valor p.
5. Concluir **en el contexto** del problema.

## 10.2 Errores, significancia y valor p

### Dos formas de equivocarse

| Decisión \ Realidad | H₀ verdadera | H₀ falsa |
|---|---|---|
| No rechazar H₀ | Correcto | Error tipo II (β) |
| Rechazar H₀ | Error tipo I (α) | Correcto (potencia 1 − β) |

- **Error tipo I:** condenar a un inocente. Su probabilidad es $\alpha$, y la fijamos nosotros.
- **Error tipo II:** absolver a un culpable. Su probabilidad $\beta$ baja si aumenta $n$.

### Valor p

El **valor p** es la probabilidad de obtener un resultado tan extremo como el observado (o más), **suponiendo que $H_0$ es verdadera**.

- Si **valor p < α**, se rechaza $H_0$: los datos son raros bajo $H_0$.
- Si **valor p ≥ α**, no se rechaza $H_0$: no hay evidencia suficiente.

:::llamada ⚠️ **«No rechazar» no es «aceptar».**
Si no se rechaza $H_0$, la conclusión es «no hay evidencia suficiente para afirmar que…», no «se demostró que $H_0$ es cierta». Un acusado absuelto por falta de pruebas no queda demostrado inocente.
:::

## 10.3 Pruebas para una población

| Parámetro | Estadístico | Distribución |
|---|---|---|
| μ, σ conocida | z = (x̄ − μ₀)/(σ/√n) | Normal |
| μ, σ desconocida | t = (x̄ − μ₀)/(s/√n) | t con n − 1 gl |
| p | z = (p̂ − p₀)/√(p₀(1 − p₀)/n) | Normal |
| σ² | χ² = (n − 1)s²/σ₀² | χ² con n − 1 gl |

### Ejemplo: ¿llena de menos?

Una máquina debe llenar bolsas con 500 g. Una inspección de 40 bolsas da $\bar{x} = 496{,}8$ g; se sabe que $\sigma = 10$ g. ¿Hay evidencia, con $\alpha = 0{,}05$, de que llena de menos?

1. $H_0: \mu = 500$ y $H_1: \mu < 500$.
2. $\alpha = 0{,}05$; prueba de cola izquierda, valor crítico $-1{,}645$.
3. $z = \dfrac{496{,}8 - 500}{10/\sqrt{40}} = -2{,}02$.
4. $-2{,}02 < -1{,}645$: cae en la región de rechazo. Valor p $= P(Z < -2{,}02) = 0{,}0217 < 0{,}05$.
5. **Conclusión:** con 5 % de significancia hay evidencia de que la máquina llena en promedio menos de 500 g; conviene recalibrarla.

### Ejemplo: resistencia del concreto (t)

Con las 12 probetas del Tema 9 ($\bar{x} = 24{,}35$, $s = 1{,}1844$), ¿la resistencia media es distinta de 25 MPa?

- $H_0: \mu = 25$, $H_1: \mu \ne 25$.
- $t = (24{,}35 - 25)/(1{,}1844/\sqrt{12}) = -1{,}90$, con 11 gl. Críticos: $\pm 2{,}201$.
- $|-1{,}90| < 2{,}201$ y el valor p bilateral es $0{,}084 > 0{,}05$: **no se rechaza** $H_0$. No hay evidencia suficiente de que la resistencia media difiera de 25 MPa.

Coincide con el IC del 95 % del Tema 9, $(23{,}60;\ 25{,}10)$, que contiene el 25. Un IC del $(1-\alpha)$ y una prueba bilateral con $\alpha$ siempre llevan a la misma decisión.

### Ejemplo: proporción

Una empresa afirma que el 30 % de los usuarios usa su app más de una hora diaria. En una muestra de 400, fueron 138 ($\hat{p} = 0{,}345$). ¿La proporción es distinta?

- $z = \dfrac{0{,}345 - 0{,}30}{\sqrt{0{,}30(0{,}70)/400}} = 1{,}96$. Valor p $= 2(0{,}0250) = 0{,}0495$.
- Con $\alpha = 0{,}05$ se rechaza $H_0$, aunque por muy poco. Con $\alpha = 0{,}01$ no se rechazaría: en casos al límite conviene reportar el valor p.

## 10.4 Pruebas para dos poblaciones

### Dos medias con varianza combinada

Con los métodos A ($n_1 = 10$, $\bar{x}_1 = 78{,}4$, $s_1 = 6{,}2$) y B ($n_2 = 12$, $\bar{x}_2 = 72{,}1$, $s_2 = 5{,}8$), ¿hay diferencia?

$$
t = \frac{\bar{x}_1 - \bar{x}_2}{s_p\sqrt{\frac{1}{n_1} + \frac{1}{n_2}}} = \frac{6{,}3}{5{,}983\sqrt{0{,}1833}} = 2{,}46
$$

Con 20 gl, crítico $\pm 2{,}086$: se rechaza $H_0$ (valor p $= 0{,}023$). El método A produce notas medias distintas, más altas.

### Dos proporciones

Con $H_0: p_1 = p_2$ se usa la **proporción combinada** $\bar{p} = \frac{x_1 + x_2}{n_1 + n_2}$:

$$
z = \frac{\hat{p}_1 - \hat{p}_2}{\sqrt{\bar{p}(1 - \bar{p})\left(\frac{1}{n_1} + \frac{1}{n_2}\right)}}
$$

Versión nueva de la página: 84 de 200 compras; antigua: 66 de 220. $\bar{p} = 150/420 = 0{,}357$, $z = 2{,}56$, valor p $= 0{,}0104$: la versión nueva tiene mayor tasa de compra.

### Dos varianzas

$F = s_1^2/s_2^2$ con $(n_1 - 1, n_2 - 1)$ gl. Con los métodos A y B: $F = 1{,}143$ y valor p bilateral $= 0{,}82$: no hay evidencia de varianzas distintas. Se suele hacer esta prueba antes de usar la varianza combinada.

## 10.5 Ji-cuadrado de independencia

### La pregunta

¿Dos variables cualitativas están relacionadas? Se compara lo **observado** en una tabla con lo **esperado** si fueran independientes:

$$
E_{ij} = \frac{(\text{total fila } i)(\text{total columna } j)}{n}
\qquad
\chi^2 = \sum \frac{(O_{ij} - E_{ij})^2}{E_{ij}}
\qquad gl = (f - 1)(c - 1)
$$

Se rechaza la independencia si $\chi^2$ supera el valor crítico (la prueba es siempre de cola derecha).

### Ejemplo: modalidad y satisfacción

Observados (230 estudiantes):

| Modalidad | Alta | Media | Baja | Total |
|---|---|---|---|---|
| Presencial | 42 | 28 | 10 | =SUMA(B2:D2) |
| Virtual | 25 | 30 | 25 | =SUMA(B3:D3) |
| Híbrida | 33 | 22 | 15 | =SUMA(B4:D4) |
| Total | =SUMA(B2:B4) | =SUMA(C2:C4) | =SUMA(D2:D4) | =SUMA(E2:E4) |

Esperados si fueran independientes, $E_{ij} = (\text{fila})(\text{columna})/230$; por ejemplo, $E_{11} = 80 \times 100/230 = 34{,}78$:

| Modalidad | Alta | Media | Baja |
|---|---|---|---|
| Presencial | 34.78 | 27.83 | 17.39 |
| Virtual | 34.78 | 27.83 | 17.39 |
| Híbrida | 30.43 | 24.35 | 15.22 |

- $\chi^2 = 11{,}34$ con $gl = (3-1)(3-1) = 4$. Crítico al 5 %: $9{,}488$.
- $11{,}34 > 9{,}488$ (valor p $= 0{,}023$): **se rechaza** la independencia. La satisfacción depende de la modalidad: en la presencial hay más satisfacción alta (42 frente a 34,8 esperados) y en la virtual, más baja (25 frente a 17,4).

```grafico bar
titulo: Satisfacción por modalidad
opciones: {"stacked": true}
Modalidad, Alta, Media, Baja
Presencial, 42, 28, 10
Virtual, 25, 30, 25
Híbrida, 33, 22, 15
```

:::llamada ⚠️ **Condición de la prueba.**
Todos los esperados deben ser al menos 5. Si alguno es menor, se agrupan categorías.
:::

## 10.6 Ji-cuadrado de bondad de ajuste

¿Los datos siguen una distribución propuesta? Con $k$ categorías:

$$
\chi^2 = \sum_{i=1}^{k}\frac{(O_i - E_i)^2}{E_i}, \qquad gl = k - 1 - m
$$

donde $m$ es el número de parámetros que se estimaron con los datos (por ejemplo, $m = 1$ si se estimó $\lambda$ de una Poisson).

### Ejemplo: ¿el dado está cargado?

En 120 lanzamientos se observó:

| Cara | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Observado | 15 | 22 | 18 | 24 | 16 | 25 |
| Esperado | 20 | 20 | 20 | 20 | 20 | 20 |

$\chi^2 = \frac{25 + 4 + 4 + 16 + 16 + 25}{20} = 4{,}5$ con 5 gl; crítico $11{,}07$, valor p $= 0{,}48$. No hay evidencia de que el dado esté cargado: las diferencias son las normales del azar.

:::desplegable Comprueba con Python
```python
import numpy as np
from scipy import stats

tabla = np.array([[42, 28, 10], [25, 30, 25], [33, 22, 15]])
chi2, p, gl, esperados = stats.chi2_contingency(tabla, correction=False)
print("Independencia: χ² =", round(chi2, 3), " gl =", gl, " valor p =", round(p, 4))

observados = [15, 22, 18, 24, 16, 25]
print("Dado:", stats.chisquare(observados))

datos = [23.1, 25.4, 22.8, 24.9, 26.2, 23.7, 25.0, 24.3, 22.5, 25.8, 24.6, 23.9]
print("t de una media:", stats.ttest_1samp(datos, 25))
```
:::
