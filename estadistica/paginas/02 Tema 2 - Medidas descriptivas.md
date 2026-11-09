# Tema 2 · Medidas descriptivas

**Objetivo del tema:** resumir un conjunto de datos con pocos números que digan dónde está el centro, cuánto se dispersan, cómo se reparten y si dos variables se mueven juntas.

**Dónde está:** Primer parcial · semana 1.

**Al terminar, puedes:**

- Calcular media, mediana y moda con datos sin agrupar y agrupados
- Calcular rango, varianza, desviación estándar y coeficiente de variación
- Obtener cuartiles, deciles y percentiles con la regla $k(n+1)/100$
- Describir la forma de una distribución con la asimetría
- Calcular e interpretar la covarianza y el coeficiente de correlación

**Apartados:**

- 2.1 Medidas de tendencia central
- 2.2 Medidas de dispersión
- 2.3 Medidas de posición
- 2.4 Medidas con datos agrupados
- 2.5 Forma de la distribución
- 2.6 Covarianza y correlación

## 2.1 Medidas de tendencia central

### La pregunta que responden

¿Alrededor de qué valor se ubican los datos? Hay tres respuestas, y cada una sirve mejor en una situación distinta.

**Media aritmética.** La suma de los datos dividida para cuántos son. Es el «punto de equilibrio» de los datos.

$$
\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i
$$

**Mediana** ($Me$). El valor del centro cuando los datos están **ordenados**: la mitad de los datos queda por debajo y la otra mitad por encima. Si $n$ es impar, es el dato de la posición $(n+1)/2$; si $n$ es par, el promedio de los dos datos centrales.

**Moda** ($Mo$). El valor que más se repite. Puede no existir (todos distintos) o haber varias (bimodal, multimodal). Es la única medida de centro que sirve para variables cualitativas.

### Ejemplo: horas de sueño

Horas que durmieron 10 estudiantes la noche antes de un examen:

```text
6.5  7.0  5.5  8.0  6.0  7.5  4.5  6.5  7.0  9.0
```

Ordenados: 4,5 · 5,5 · 6,0 · 6,5 · 6,5 · 7,0 · 7,0 · 7,5 · 8,0 · 9,0.

- Media: $\bar{x} = 67{,}5 / 10 = 6{,}75$ horas.
- Mediana: $n = 10$ es par; los centrales son el 5.º y el 6.º dato: $Me = (6{,}5 + 7{,}0)/2 = 6{,}75$ horas.
- Moda: 6,5 y 7,0 aparecen dos veces cada uno: la distribución es **bimodal**.

Aquí media y mediana coinciden porque los datos están repartidos de forma simétrica alrededor de 6,75.

:::llamada 💡 **La media se deja arrastrar; la mediana no.**
Si el último dato fuera 19 horas (un error de registro) en vez de 9, la media subiría a 7,75, pero la mediana seguiría en 6,75. Por eso, con datos que tienen valores extremos, como ingresos o precios de viviendas, la mediana describe mejor al «caso típico».
:::

### Cuál usar

| Situación | Medida recomendada |
|---|---|
| Datos simétricos, sin atípicos | Media |
| Datos asimétricos o con atípicos | Mediana |
| Variable cualitativa | Moda |
| Valor más frecuente («talla más vendida») | Moda |

## 2.2 Medidas de dispersión

### Por qué el centro no basta

Dos cursos pueden tener la misma nota media, 7, y ser muy distintos: en uno todos sacan entre 6 y 8; en el otro hay notas de 2 y de 10. Las medidas de dispersión cuantifican esa diferencia.

**Rango:** $R = x_{(n)} - x_{(1)}$, el mayor menos el menor. Es fácil, pero depende solo de dos datos.

**Varianza muestral:** el promedio de los cuadrados de las desviaciones respecto a la media, dividido para $n - 1$:

$$
s^2 = \frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar{x})^2
$$

**Desviación estándar:** $s = \sqrt{s^2}$. Está en las mismas unidades que los datos, por eso es la que se interpreta.

**Coeficiente de variación:** compara la dispersión con el tamaño de la media. No tiene unidades, así que permite comparar variables distintas:

$$
CV = \frac{s}{\bar{x}} \times 100\,\%
$$

:::llamada ⚠️ **¿Por qué $n - 1$?**
Con una muestra, las desviaciones se miden respecto a $\bar{x}$, que se calculó con los mismos datos y queda «demasiado cerca» de ellos. Dividir para $n - 1$ corrige ese sesgo, y así $s^2$ estima bien a $\sigma^2$. Si en el examen te dan **toda la población**, se divide para $N$. En la calculadora, la tecla suele ser $s_{x}$ o $\sigma_{x-1}$.
:::

### Ejemplo: horas de sueño

Con $\bar{x} = 6{,}75$:

| xᵢ | xᵢ − x̄ | (xᵢ − x̄)² |
|---|---|---|
| 4.5 | =A2-6.75 | =B2^2 |
| 5.5 | =A3-6.75 | =B3^2 |
| 6.0 | =A4-6.75 | =B4^2 |
| 6.5 | =A5-6.75 | =B5^2 |
| 6.5 | =A6-6.75 | =B6^2 |
| 7.0 | =A7-6.75 | =B7^2 |
| 7.0 | =A8-6.75 | =B8^2 |
| 7.5 | =A9-6.75 | =B9^2 |
| 8.0 | =A10-6.75 | =B10^2 |
| 9.0 | =A11-6.75 | =B11^2 |
| Suma | =SUMA(B2:B11) | =SUMA(C2:C11) |

- $s^2 = 14{,}625 / 9 = 1{,}625$ horas².
- $s = \sqrt{1{,}625} = 1{,}2748$ horas.
- $CV = 1{,}2748 / 6{,}75 = 18{,}9\,\%$.
- Rango: $9{,}0 - 4{,}5 = 4{,}5$ horas.

**Interpretación:** en promedio, las horas de sueño se alejan unas 1,27 horas de la media. Las desviaciones siempre suman 0 (columna del medio): por eso se elevan al cuadrado.

:::desplegable Ejemplo resuelto: ¿qué grupo es más homogéneo?
**Enunciado.** El peso de un grupo de recién nacidos tiene $\bar{x} = 3{,}2$ kg y $s = 0{,}45$ kg. El de un grupo de adultos tiene $\bar{x} = 72$ kg y $s = 8{,}6$ kg. ¿Qué grupo es relativamente más disperso?

**Solución.** No se pueden comparar las $s$ directamente: están en escalas muy distintas.

- Recién nacidos: $CV = 0{,}45 / 3{,}2 = 14{,}1\,\%$.
- Adultos: $CV = 8{,}6 / 72 = 11{,}9\,\%$.

Los recién nacidos son relativamente más dispersos, aunque su desviación estándar en kilogramos sea mucho menor.
:::

## 2.3 Medidas de posición

### Cuantiles

Los cuantiles dividen los datos **ordenados** en partes iguales:

| Cuantil | Partes | Puntos de corte |
|---|---|---|
| Cuartiles Q₁, Q₂, Q₃ | 4 | 25 %, 50 %, 75 % |
| Deciles D₁ … D₉ | 10 | 10 %, 20 %, …, 90 % |
| Percentiles P₁ … P₉₉ | 100 | 1 %, 2 %, …, 99 % |

$Q_1 = P_{25}$, $Q_2 = P_{50} = Me$, $Q_3 = P_{75}$ y $D_k = P_{10k}$.

### Regla del curso: posición e interpolación

1. Ordena los datos.
2. Calcula la **posición** del percentil $k$:

$$
\text{pos}(P_k) = \frac{k\,(n+1)}{100}
$$

3. Si la posición es un número con decimales, $\text{pos} = i + d$, el percentil está entre el dato $i$ y el dato $i+1$:

$$
P_k = x_{(i)} + d\,\big(x_{(i+1)} - x_{(i)}\big)
$$

### Ejemplo: cuartiles de las horas de sueño

Datos ordenados ($n = 10$): 4,5 · 5,5 · 6,0 · 6,5 · 6,5 · 7,0 · 7,0 · 7,5 · 8,0 · 9,0.

- $Q_1$: posición $25 \cdot 11 / 100 = 2{,}75$. Entre el 2.º (5,5) y el 3.º (6,0): $Q_1 = 5{,}5 + 0{,}75(6{,}0 - 5{,}5) = 5{,}875$.
- $Q_2$: posición $5{,}5$: $6{,}5 + 0{,}5(7{,}0 - 6{,}5) = 6{,}75$, igual que la mediana.
- $Q_3$: posición $8{,}25$: $7{,}5 + 0{,}25(8{,}0 - 7{,}5) = 7{,}625$.
- $P_{90}$: posición $9{,}9$: $8{,}0 + 0{,}9(9{,}0 - 8{,}0) = 8{,}9$.

**Lectura:** el 25 % de los estudiantes durmió como máximo 5,875 horas; el 90 % durmió como máximo 8,9 horas.

:::llamada ⚠️ **La calculadora o el software pueden dar otro número.**
Hay varias reglas para interpolar cuantiles. R (`quantile`), Excel (`CUARTIL.INC`), NumPy y los gráficos de esta plataforma usan la posición $1 + k(n-1)/100$, y con estos datos dan $Q_1 = 6{,}125$ y $Q_3 = 7{,}375$. Ninguna está mal; en el examen usa la del curso, $k(n+1)/100$, y escribe la posición. En los ejercicios de la plataforma se aceptan las dos.
:::

## 2.4 Medidas con datos agrupados

Cuando solo tienes la tabla de frecuencias, no los datos, cada clase se representa con su **marca de clase** $m_i$.

### Media y varianza

$$
\bar{x} = \frac{1}{n}\sum_{i=1}^{k} f_i\, m_i
\qquad
s^2 = \frac{1}{n-1}\sum_{i=1}^{k} f_i\,(m_i - \bar{x})^2
$$

### Mediana y cuantiles: interpolación dentro de la clase

1. Busca la clase donde la frecuencia acumulada alcanza $n/2$ (para la mediana) o $kn/100$ (para $P_k$).
2. Interpola:

$$
Me = L_i + \frac{\frac{n}{2} - F_{i-1}}{f_i}\, a_i
\qquad
P_k = L_i + \frac{\frac{k\,n}{100} - F_{i-1}}{f_i}\, a_i
$$

donde $L_i$ es el límite inferior de esa clase, $F_{i-1}$ la frecuencia acumulada de la clase anterior, $f_i$ la frecuencia de la clase y $a_i$ su ancho.

### Moda

La clase modal es la de mayor frecuencia. Dentro de ella:

$$
Mo = L_i + \frac{f_i - f_{i-1}}{(f_i - f_{i-1}) + (f_i - f_{i+1})}\, a_i
$$

### Ejemplo: ingreso de 100 trabajadores

| Ingreso (USD) | mᵢ | fᵢ | Fᵢ | fᵢ·mᵢ |
|---|---|---|---|---|
| [400, 600) | 500 | 14 | =C2 | =B2*C2 |
| [600, 800) | 700 | 26 | =D2+C3 | =B3*C3 |
| [800, 1000) | 900 | 31 | =D3+C4 | =B4*C4 |
| [1000, 1200) | 1100 | 18 | =D4+C5 | =B5*C5 |
| [1200, 1400) | 1300 | 11 | =D5+C6 | =B6*C6 |
| Total |  | =SUMA(C2:C6) |  | =SUMA(E2:E6) |

- **Media:** $\bar{x} = 87\,200 / 100 = 872$ dólares.
- **Mediana:** $n/2 = 50$. La acumulada pasa de 40 a 71 en la clase $[800, 1000)$: $Me = 800 + \frac{50 - 40}{31}\cdot 200 = 864{,}52$ dólares.
- **Moda:** clase modal $[800, 1000)$, con $f_{i-1} = 26$ y $f_{i+1} = 18$: $Mo = 800 + \frac{31 - 26}{(31-26) + (31-18)}\cdot 200 = 855{,}56$ dólares.
- **Cuartiles:** $Q_1$: $n/4 = 25$, clase $[600, 800)$: $600 + \frac{25 - 14}{26}\cdot 200 = 684{,}62$. $Q_3$: $75$, clase $[1000, 1200)$: $1000 + \frac{75 - 71}{18}\cdot 200 = 1044{,}44$.
- **Desviación estándar:** $s = 239{,}56$ dólares, y $CV = 239{,}56 / 872 = 27{,}5\,\%$.

Como $Mo < Me < \bar{x}$, la distribución tiene una cola a la derecha: unos pocos ingresos altos jalan la media hacia arriba.

:::desplegable Comprueba con Python
```python
import numpy as np

marcas = np.array([500, 700, 900, 1100, 1300])
f = np.array([14, 26, 31, 18, 11])
n = f.sum()
media = (f * marcas).sum() / n
varianza = (f * (marcas - media) ** 2).sum() / (n - 1)
print("Media:", media)
print("Desviación estándar:", round(np.sqrt(varianza), 2))
print("Mediana:", round(800 + (n / 2 - 40) / 31 * 200, 2))
```
:::

## 2.5 Forma de la distribución

### Asimetría

- **Simétrica:** las dos colas son parecidas; $\bar{x} \approx Me \approx Mo$.
- **Asimetría positiva (a la derecha):** la cola larga está hacia los valores altos; normalmente $Mo < Me < \bar{x}$. Ejemplos: ingresos, tiempos de espera.
- **Asimetría negativa (a la izquierda):** la cola larga está hacia los valores bajos; normalmente $\bar{x} < Me < Mo$. Ejemplo: notas de un examen fácil.

Un coeficiente sencillo es el de Pearson:

$$
A_s = \frac{3(\bar{x} - Me)}{s}
$$

Positivo: cola a la derecha. Negativo: cola a la izquierda. Cerca de 0: simétrica. Con los ingresos: $A_s = 3(872 - 864{,}52)/239{,}56 = 0{,}094$, una asimetría positiva leve.

```grafico histogram
titulo: Tiempos de espera en una agencia (min): cola a la derecha
opciones: {"normal": false, "meanLine": true, "summary": false}
Espera (min)
2.1
3.4
1.8
5.2
2.9
4.1
3.3
2.5
7.8
3.9
2.2
6.4
3.1
2.7
4.6
1.5
9.6
3.6
2.8
5.5
3.0
2.4
12.3
4.3
3.7
```

La línea de la media queda a la derecha del pico: los pocos clientes que esperan mucho jalan la media hacia arriba.

### Curtosis

La curtosis compara qué tan «puntiaguda» y con colas pesadas es la distribución frente a una normal: **leptocúrtica** (más concentrada en el centro y con colas pesadas), **mesocúrtica** (como la normal) y **platicúrtica** (más aplanada). Con software se reporta el *exceso de curtosis*: positivo, leptocúrtica; negativo, platicúrtica.

## 2.6 Covarianza y correlación

### Dos variables a la vez

Cuando cada unidad tiene dos medidas $(x_i, y_i)$, la pregunta es si se mueven juntas.

**Covarianza:** positiva si cuando $x$ está sobre su media, $y$ también tiende a estarlo; negativa si se mueven en sentido contrario.

$$
S_{xy} = \frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar{x})(y_i - \bar{y})
$$

Su valor depende de las unidades: por eso no dice si la relación es fuerte o débil. Para eso se estandariza:

$$
r = \frac{S_{xy}}{S_x\, S_y}, \qquad -1 \le r \le 1
$$

| Valor de r | Relación lineal |
|---|---|
| ±0,00 a ±0,19 | Muy débil |
| ±0,20 a ±0,39 | Débil |
| ±0,40 a ±0,59 | Moderada |
| ±0,60 a ±0,79 | Fuerte |
| ±0,80 a ±1,00 | Muy fuerte |

### Ejemplo: horas de estudio y nota

| Horas (x) | Nota (y) | (x − x̄)(y − ȳ) |
|---|---|---|
| 2 | 6.0 | =(A2-3.875)*(B2-7.1875) |
| 3 | 6.5 | =(A3-3.875)*(B3-7.1875) |
| 5 | 8.0 | =(A4-3.875)*(B4-7.1875) |
| 1 | 5.0 | =(A5-3.875)*(B5-7.1875) |
| 4 | 7.0 | =(A6-3.875)*(B6-7.1875) |
| 6 | 8.5 | =(A7-3.875)*(B7-7.1875) |
| 3 | 7.5 | =(A8-3.875)*(B8-7.1875) |
| 7 | 9.0 | =(A9-3.875)*(B9-7.1875) |
| Suma |  | =SUMA(C2:C9) |

- $\bar{x} = 3{,}875$ horas, $\bar{y} = 7{,}1875$; $S_x = 2{,}0310$ y $S_y = 1{,}3346$.
- $S_{xy} = 18{,}1875 / 7 = 2{,}5982$.
- $r = 2{,}5982 / (2{,}0310 \times 1{,}3346) = 0{,}9585$.

```grafico scatter
titulo: Horas de estudio y nota
Horas de estudio, Nota
2, 6.0
3, 6.5
5, 8.0
1, 5.0
4, 7.0
6, 8.5
3, 7.5
7, 9.0
```

**Interpretación:** relación lineal positiva **muy fuerte**: los estudiantes que estudian más horas tienden a obtener mejores notas.

:::llamada ⚠️ **Correlación no es causalidad.**
Un $r$ alto dice que dos variables se mueven juntas, no que una cause la otra. Puede haber una tercera variable detrás (por ejemplo, la motivación influye en las horas de estudio y en la nota). Además, $r$ solo mide relación **lineal**: una relación curva fuerte puede dar $r \approx 0$.
:::

:::desplegable Comprueba con Python
```python
import numpy as np

horas = np.array([2, 3, 5, 1, 4, 6, 3, 7])
nota = np.array([6.0, 6.5, 8.0, 5.0, 7.0, 8.5, 7.5, 9.0])
print("Covarianza:", round(np.cov(horas, nota, ddof=1)[0, 1], 4))
print("Correlación:", round(np.corrcoef(horas, nota)[0, 1], 4))
```
:::
