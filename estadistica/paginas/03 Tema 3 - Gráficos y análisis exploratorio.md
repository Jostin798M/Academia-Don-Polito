# Tema 3 · Gráficos y análisis exploratorio

**Objetivo del tema:** leer e interpretar los gráficos estadísticos que aparecen en las lecciones, y hacer un primer análisis exploratorio (EDA) de un conjunto de datos.

**Dónde está:** Primer parcial · semana 2.

**Al terminar, puedes:**

- Describir la forma de un histograma y leer percentiles en una ojiva
- Construir un diagrama de caja y detectar valores atípicos con $1{,}5 \cdot RIC$
- Comparar grupos con diagramas de caja usando sus cuartiles
- Elegir entre barras, pastel y Pareto para datos cualitativos
- Relacionar un gráfico de dispersión con su coeficiente de correlación
- Hacer un resumen exploratorio con Python

**Apartados:**

- 3.1 Histograma, polígono y ojiva
- 3.2 Diagrama de caja y valores atípicos
- 3.3 Gráficos para variables cualitativas
- 3.4 Gráfico de dispersión
- 3.5 Análisis exploratorio con Python

## 3.1 Histograma, polígono y ojiva

### Histograma

Barras pegadas, una por clase, con altura igual a la frecuencia (absoluta o relativa). Las barras van pegadas porque la variable es continua: no hay huecos entre una clase y la siguiente.

**Qué mirar en un histograma, en este orden:**

1. **Forma:** ¿simétrica, con cola a la derecha o con cola a la izquierda? ¿Uno o dos picos?
2. **Centro:** ¿alrededor de qué valor están la mayoría de los datos?
3. **Dispersión:** ¿los datos están concentrados o repartidos en un rango amplio?
4. **Valores inusuales:** barras aisladas lejos del resto.

```grafico histogram
titulo: Coeficiente intelectual de 32 niños
opciones: {"bins": "manual", "binCount": 6, "normal": true, "meanLine": true, "summary": false}
CI
114
122
103
118
99
105
134
125
117
106
109
104
111
127
133
111
117
103
120
98
100
130
141
119
128
106
109
115
113
121
100
130
```

La curva sobre las barras es la normal con la media y la desviación de los datos. Sirve como referencia para juzgar si la forma se parece a una campana: aquí la mayoría de los niños están entre 100 y 125, con una cola un poco más larga hacia los valores altos.

:::llamada 💡 **Cómo escribir la interpretación en una lección.**
Una buena respuesta tiene tres partes: lo que se ve («la distribución presenta asimetría positiva»), la evidencia («la cola derecha es más larga y la media supera a la mediana») y el contexto («hay pocas películas con costos de producción muy altos que elevan el promedio»).
:::

### Polígono de frecuencias y ojiva

- **Polígono de frecuencias:** une con líneas los puntos (marca de clase, frecuencia). Sirve para comparar varias distribuciones en un mismo gráfico.
- **Ojiva:** une los puntos (límite superior de clase, frecuencia relativa **acumulada**). Siempre sube. Su utilidad: leer percentiles y proporciones acumuladas.

```grafico ogive
titulo: Ojiva del coeficiente intelectual
opciones: {"bins": "manual", "binCount": 6, "mode": "ogive", "freqTable": false}
CI
114
122
103
118
99
105
134
125
117
106
109
104
111
127
133
111
117
103
120
98
100
130
141
119
128
106
109
115
113
121
100
130
```

**Cómo leer una ojiva:**

- **De la variable a la proporción:** sube desde un valor del eje horizontal hasta la curva y lee la altura. Si en 122 la altura es cercana a 0,75, entonces cerca del 75 % de los niños tiene un CI de 122 o menos (contando los datos: 24 de 32).
- **De la proporción a la variable:** desde 0,50 en el eje vertical, ve horizontalmente hasta la curva y baja: ese valor es la mediana aproximada.
- **Pendiente:** donde la ojiva sube con más inclinación hay más datos.

## 3.2 Diagrama de caja y valores atípicos

### Qué dibuja

El diagrama de caja resume los datos con **cinco números**: mínimo, $Q_1$, mediana, $Q_3$ y máximo.

- La **caja** va de $Q_1$ a $Q_3$: contiene el 50 % central de los datos. Su largo es el **rango intercuartílico**, $RIC = Q_3 - Q_1$.
- La línea dentro de la caja es la **mediana**.
- Los **bigotes** llegan hasta el dato más extremo que no sea atípico.
- Los puntos sueltos son **valores atípicos**.

### Regla de los atípicos

$$
L_{inf} = Q_1 - 1{.}5\,RIC \qquad L_{sup} = Q_3 + 1{.}5\,RIC
$$

Un dato menor que $L_{inf}$ o mayor que $L_{sup}$ es atípico.

### Ejemplo: tiempo de respuesta de dos servidores

Tiempo de respuesta (milisegundos) de 15 consultas a cada servidor:

```grafico box
titulo: Tiempo de respuesta (ms)
opciones: {"showMean": true, "points": true, "summary": true}
Servidor A, Servidor B
118, 142
125, 155
131, 148
122, 160
140, 151
135, 139
128, 166
119, 158
133, 145
126, 149
124, 153
137, 171
129, 147
121, 162
210, 156
```

Con la regla del curso ($n = 15$, posiciones 4, 8 y 12):

| Medida | Servidor A | Servidor B |
|---|---|---|
| Q₁ | 122 | 147 |
| Mediana | 128 | 153 |
| Q₃ | 135 | 160 |
| RIC | =B4-B2 | =C4-C2 |
| L inferior | =B2-1.5*B5 | =C2-1.5*C5 |
| L superior | =B4+1.5*B5 | =C4+1.5*C5 |

- En A, el dato 210 supera $L_{sup} = 154{,}5$: es **atípico**. Puede ser una consulta que coincidió con una saturación del servidor; conviene investigarla antes de descartarla.
- En B no hay atípicos: todos los datos están entre 127,5 y 179,5.

**Comparación (como se pide en las lecciones):**

- **Centro:** la mediana de A (128 ms) es menor que la de B (153 ms); incluso el $Q_3$ de A (135) está por debajo del $Q_1$ de B (147). Más del 75 % de las consultas de A son más rápidas que el 75 % de las de B: A responde más rápido.
- **Variabilidad:** los dos tienen el mismo $RIC$ = 13 ms, así que su 50 % central es igual de disperso; pero A tiene un atípico, que lo hace menos predecible.
- **Media y mediana:** en A la media (133,2) supera a la mediana (128) por el atípico; por eso, para comparar el tiempo típico, la mediana es más confiable.

:::llamada ⚠️ **Los gráficos de la plataforma calculan los cuartiles con otra regla.**
El resumen debajo del diagrama usa la interpolación de R y Excel, por eso puede mostrar 123 y 134 para A en lugar de 122 y 135. En el examen usa la regla del curso; la conclusión no cambia.
:::

### Leer un diagrama de caja

- **Simetría:** si la mediana está en el centro de la caja y los bigotes son parecidos, la distribución es aproximadamente simétrica. Si la mediana está más cerca de $Q_1$ y el bigote derecho es más largo, hay asimetría positiva.
- **Comparar grupos:** compara medianas para el centro, y el largo de las cajas ($RIC$) para la variabilidad. Usa al menos dos cuartiles para sustentar tu respuesta.

## 3.3 Gráficos para variables cualitativas

| Gráfico | Úsalo cuando… |
|---|---|
| Barras | Quieres comparar categorías entre sí. Es el más claro. |
| Pastel | Las categorías son pocas (hasta 5 o 6) y quieres mostrar partes de un todo. |
| Pareto | Quieres ver qué pocas causas explican la mayoría de los casos. |

### Diagrama de Pareto

Barras ordenadas de mayor a menor, con una línea de porcentaje acumulado. Se usa en control de calidad: el «principio 80/20» dice que unas pocas causas explican la mayoría de los problemas.

```grafico pareto
titulo: Causas de devolución de pedidos
Causa, Devoluciones
Talla incorrecta, 64
Producto dañado, 31
No coincide con la foto, 22
Entrega tardía, 12
Cambio de opinión, 8
Otros, 5
```

**Lectura:** las dos primeras causas, talla incorrecta y producto dañado, suman $95/142 = 66{,}9\,\%$ de las devoluciones. Atacar esas dos causas tiene más impacto que atacar todas las demás juntas.

### Tallo y hojas

Separa cada dato en un tallo (las primeras cifras) y una hoja (la última). Muestra la forma, como un histograma, pero sin perder los datos originales. Útil para muestras pequeñas.

```grafico stem
titulo: Edad de 20 asistentes a un taller
Edad
19
21
22
22
24
25
25
26
27
28
29
31
31
33
34
36
38
41
45
52
```

## 3.4 Gráfico de dispersión

Cada punto es una unidad con sus dos valores $(x, y)$. Responde tres preguntas: **dirección** (¿sube o baja?), **forma** (¿se parece a una recta?) y **fuerza** (¿qué tan pegados están los puntos a esa recta?).

```grafico scatter
titulo: Temperatura y venta de bebidas frías
Temperatura (°C), Ventas
24, 120
26, 138
27, 141
28, 155
29, 160
30, 172
31, 169
32, 185
33, 190
34, 204
```

Aquí la dirección es positiva, la forma es lineal y la fuerza es muy alta: $r = 0{,}99$.

### Relacionar gráfico y coeficiente

- Puntos casi en una recta que sube: $r$ cercano a 1.
- Puntos que suben, pero formando una nube ancha: $r$ entre 0,4 y 0,8.
- Nube sin dirección: $r$ cercano a 0.
- Puntos que bajan: $r$ negativo.

:::llamada ⚠️ **Un solo punto puede cambiar r.**
Un atípico lejos de la nube puede subir o bajar mucho la correlación. Mira siempre el gráfico antes de interpretar $r$.
:::

## 3.5 Análisis exploratorio con Python

Un análisis exploratorio (EDA) responde, antes de cualquier modelo: ¿cuántos datos hay?, ¿faltan valores?, ¿cómo se distribuye cada variable?, ¿hay atípicos?, ¿cómo se relacionan las variables?

```python
import pandas as pd

datos = pd.DataFrame({
    "servidor": ["A"] * 15 + ["B"] * 15,
    "tiempo": [118, 125, 131, 122, 140, 135, 128, 119, 133, 126, 124, 137, 129, 121, 210,
               142, 155, 148, 160, 151, 139, 166, 158, 145, 149, 153, 171, 147, 162, 156],
})

# Resumen por grupo: n, media, desviación y los cinco números
print(datos.groupby("servidor")["tiempo"].describe().round(2))

# Atípicos con la regla 1.5·RIC (cuartiles con la regla de pandas)
for nombre, grupo in datos.groupby("servidor"):
    q1, q3 = grupo["tiempo"].quantile([0.25, 0.75])
    ric = q3 - q1
    atipicos = grupo[(grupo["tiempo"] < q1 - 1.5 * ric) | (grupo["tiempo"] > q3 + 1.5 * ric)]
    print(nombre, "atípicos:", list(atipicos["tiempo"]))
```

### Gráfico Q-Q: ¿se parecen los datos a una normal?

El gráfico Q-Q compara los cuantiles de los datos con los de una normal. Si los puntos siguen la recta, la normal es un buen modelo; si se curvan en los extremos, hay asimetría o colas pesadas. Lo vas a usar en el Tema 8 y en regresión para revisar supuestos.

```grafico qq
titulo: Q-Q normal del coeficiente intelectual
CI
114
122
103
118
99
105
134
125
117
106
109
104
111
127
133
111
117
103
120
98
100
130
141
119
128
106
109
115
113
121
100
130
```

:::desplegable Ejemplo resuelto: ¿qué gráfico corresponde a cada r?
**Enunciado.** Tres gráficos de dispersión tienen correlaciones (en desorden) de 0,72, 0,97 y −0,28. El gráfico A es una nube que sube con bastante dispersión; el B, una nube ligeramente descendente y muy dispersa; el C, puntos casi alineados en una recta creciente.

**Solución.** C: 0,97 (casi una recta que sube). A: 0,72 (sube, pero con dispersión). B: −0,28 (desciende débilmente).
:::
