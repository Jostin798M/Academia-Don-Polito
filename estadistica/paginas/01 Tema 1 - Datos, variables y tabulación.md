# Tema 1 · Datos, variables y tabulación

**Objetivo del tema:** organizar datos crudos en tablas de frecuencias y elegir el gráfico correcto según el tipo de variable.

**Dónde está:** Primer parcial · semana 1.

**Al terminar, puedes:**

- Distinguir población, muestra, unidad de investigación, parámetro y estimador
- Clasificar una variable y su escala de medición
- Construir una tabla de frecuencias con fᵢ, hᵢ, Fᵢ y Hᵢ
- Agrupar datos continuos en clases con la regla de Sturges

**Apartados:**

- 1.1 Población, muestra y parámetros
- 1.2 Tipos de variables y escalas de medición
- 1.3 Tablas de frecuencias sin agrupar
- 1.4 Datos agrupados en clases

## 1.1 Población, muestra y parámetros

### Por qué empezamos por aquí

Antes de calcular cualquier cosa hay que saber **de quién** hablan los datos. Si un estudio dice «el 65 % gana menos del salario básico», la frase no significa nada hasta saber de qué grupo de personas se habla. Casi todos los errores de interpretación en estadística empiezan por confundir el grupo que se estudió con el grupo sobre el que se quiere concluir.

**Definiciones que vas a usar todo el curso:**

- **Población:** el conjunto completo de elementos sobre el que se quiere concluir. Ejemplo: todos los estudiantes matriculados en ESPOL este periodo.
- **Muestra:** la parte de la población que realmente se observa. Ejemplo: 40 estudiantes elegidos al azar.
- **Unidad de investigación (o unidad experimental):** cada elemento del que se toman los datos. Ejemplo: cada estudiante.
- **Variable:** la característica que se mide en cada unidad. Ejemplo: el tiempo que tarda en llegar al campus.
- **Dato:** el valor de una variable en una unidad: «Ana tarda 25,4 minutos».
- **Información:** lo que se concluye al resumir muchos datos: «el 70 % tarda menos de 30 minutos».

:::llamada 💡 **Población objetivo y unidad no son lo mismo.**
En un estudio sobre los hogares con una persona con discapacidad en sectores vulnerables de Guayaquil, la población son *esos hogares*; la unidad de investigación es *cada hogar*. Si te preguntan por la unidad, responde con un elemento, no con el conjunto.
:::

### Parámetro y estimador

Un **parámetro** es un número que describe a la población: la media de todos los estudiantes, la proporción de todos los hogares. Casi nunca se conoce, porque observar a toda la población es caro o imposible.

Un **estimador** (o **estadístico**) es un número calculado con la muestra: la media de los 40 estudiantes observados. Se usa para aproximar el parámetro y cambia de una muestra a otra.

| Medida | Parámetro (población) | Estimador (muestra) |
|---|---|---|
| Media | μ | x̄ |
| Varianza | σ² | s² |
| Desviación estándar | σ | s |
| Proporción | p | p̂ |
| Correlación | ρ | r |
| Tamaño | N | n |

### Cantidades determinísticas y estocásticas

- **Determinística:** su valor es fijo y se conoce con certeza: los días de una semana, las 24 provincias del Ecuador.
- **Estocástica (aleatoria):** su valor depende del azar y no se puede prever con certeza: cuántas personas llegarán mañana a una consulta, el tiempo que un estudiante elegido al azar tarda en responder una encuesta.

La estadística trabaja con cantidades estocásticas: de eso trata el resto del curso.

:::desplegable Ejemplo resuelto: identifica cada elemento
**Enunciado.** Una cooperativa quiere conocer el ingreso mensual de sus 3 200 socios. Encuesta a 150 socios elegidos al azar y obtiene un ingreso promedio de 612 dólares.

**Solución.**

- Población: los 3 200 socios de la cooperativa.
- Muestra: los 150 socios encuestados.
- Unidad de investigación: cada socio.
- Variable: el ingreso mensual (cuantitativa continua).
- 612 dólares es un **estimador** ($\bar{x}$): se calculó con la muestra. El ingreso medio de los 3 200 socios ($\mu$) es el parámetro, y no se conoce.
:::

## 1.2 Tipos de variables y escalas de medición

### Cualitativas y cuantitativas

- **Cualitativa (categórica):** sus valores son categorías. Se cuentan, no se promedian.
  - **Nominal:** categorías sin orden: medio de transporte, carrera, tipo de sangre.
  - **Ordinal:** categorías con un orden natural: nivel de satisfacción (bajo, medio, alto), nivel socioeconómico.
- **Cuantitativa (numérica):** sus valores son números con los que tiene sentido operar.
  - **Discreta:** valores aislados que se cuentan: número de hijos, materias inscritas.
  - **Continua:** cualquier valor dentro de un intervalo, limitado solo por la precisión del instrumento: tiempo, peso, estatura, ingreso.

:::llamada ⚠️ **Un número no hace cuantitativa a una variable.**
El código postal, el número de cédula o «1 = bajo, 2 = medio, 3 = alto» son números que funcionan como etiquetas. Promediar códigos postales no tiene sentido: son variables cualitativas.
:::

### Escalas de medición

| Escala | Qué permite | Ejemplo |
|---|---|---|
| Nominal | Igualdad (=, ≠) | Carrera, género |
| Ordinal | Orden (<, >) | Nivel de satisfacción |
| Intervalo | Diferencias; el cero es arbitrario | Temperatura en °C, año |
| Razón | Cocientes; el cero significa ausencia | Peso, ingreso, tiempo |

La prueba rápida para distinguir intervalo de razón: ¿tiene sentido decir «el doble»? 40 kg es el doble de 20 kg (razón). 40 °C **no** es el doble de calor que 20 °C, porque 0 °C no significa «ausencia de temperatura» (intervalo).

### El gráfico depende del tipo de variable

| Tipo de variable | Tabla | Gráficos adecuados |
|---|---|---|
| Cualitativa | Frecuencias por categoría | Barras, pastel, Pareto |
| Cuantitativa discreta (pocos valores) | Frecuencias por valor | Barras (bastones) |
| Cuantitativa continua | Frecuencias por clases | Histograma, polígono, ojiva, caja |
| Dos cuantitativas | Datos en pares | Dispersión |

## 1.3 Tablas de frecuencias sin agrupar

### Las cuatro frecuencias

Para una variable cualitativa o discreta con pocos valores, la tabla tiene una fila por valor:

- **Frecuencia absoluta** $f_i$: cuántas veces aparece el valor.
- **Frecuencia relativa** $h_i = f_i / n$: qué fracción del total representa. Las $h_i$ suman 1.
- **Frecuencia absoluta acumulada** $F_i = f_1 + \dots + f_i$: cuántos datos hay hasta ese valor.
- **Frecuencia relativa acumulada** $H_i = F_i / n$: qué fracción hay hasta ese valor.

Las acumuladas solo tienen sentido si los valores tienen orden: en una variable nominal no se acumula.

### Ejemplo: medio de transporte de 40 estudiantes

Se preguntó a 40 estudiantes cómo llegan al campus. La tabla de abajo es una hoja de cálculo: la columna de frecuencia relativa se calcula con fórmulas. Cambia una frecuencia y mira cómo se actualiza todo.

| Transporte | fᵢ | hᵢ |
|---|---|---|
| Bus | 16 | =B2/B7 |
| Metrovía | 9 | =B3/B7 |
| Auto | 7 | =B4/B7 |
| Bicicleta o a pie | 5 | =B5/B7 |
| Moto | 3 | =B6/B7 |
| Total | =SUMA(B2:B6) | =SUMA(C2:C6) |

```grafico pie
titulo: Medio de transporte (n = 40)
Transporte, Estudiantes
Bus, 16
Metrovía, 9
Auto, 7
Bicicleta o a pie, 5
Moto, 3
```

**Cómo se lee:** el 40 % ($16/40$) llega en bus; entre bus y Metrovía suman el 62,5 %. El transporte público es la forma más común de llegar.

### Ejemplo: materias inscritas (discreta)

| Materias | fᵢ | hᵢ | Fᵢ | Hᵢ |
|---|---|---|---|---|
| 3 | 4 | =B2/40 | =B2 | =D2/40 |
| 4 | 9 | =B3/40 | =D2+B3 | =D3/40 |
| 5 | 15 | =B4/40 | =D3+B4 | =D4/40 |
| 6 | 8 | =B5/40 | =D4+B5 | =D5/40 |
| 7 | 4 | =B6/40 | =D5+B6 | =D6/40 |

```grafico bar
titulo: Materias inscritas por estudiante
Materias, Estudiantes
3, 4
4, 9
5, 15
6, 8
7, 4
```

**Lecturas típicas de examen:**

- ¿Cuántos inscribieron como máximo 5 materias? Es $F_3 = 28$.
- ¿Qué porcentaje inscribió más de 5? $1 - H_3 = 1 - 0{,}70 = 0{,}30$, es decir, el 30 %.
- ¿Qué porcentaje inscribió entre 4 y 6, inclusive? $h_2 + h_3 + h_4 = (9 + 15 + 8)/40 = 0{,}80$.

## 1.4 Datos agrupados en clases

### Cuándo agrupar

Una variable continua casi nunca repite valores: una tabla con una fila por valor tendría tantas filas como datos. Por eso se agrupan los datos en **clases** (intervalos) del mismo ancho.

### Paso a paso

1. **Rango:** $R = x_{(n)} - x_{(1)}$, el mayor menos el menor.
2. **Número de clases** con la regla de Sturges: $k = 1 + 3{,}322 \log_{10} n$, redondeado a un entero.
3. **Ancho de clase:** $AC = R / k$, redondeado **hacia arriba** a un valor cómodo, para que las clases cubran todos los datos.
4. **Límites:** se empieza en un valor igual o un poco menor que el mínimo. Las clases son $[L_i, L_{i+1})$: incluyen el límite inferior y excluyen el superior.
5. **Marca de clase:** el punto medio, $m_i = (L_i + L_{i+1})/2$. Representa a todos los datos de la clase en los cálculos con datos agrupados.

$$
k = 1 + 3.322\,\log_{10} n \qquad AC = \frac{x_{(n)} - x_{(1)}}{k}
$$

### Ejemplo: tiempo de llegada al campus

Tiempo (en minutos) que 40 estudiantes tardan en llegar:

```text
12.5 18.0 25.4 31.2 22.8 15.6 40.3 28.7 19.9 35.1
24.2 17.3 29.8 46.5 21.0 26.6 33.4 14.2 38.9 23.5
27.1 30.6 20.4 16.8 44.0 25.9 32.7 22.1 36.8 18.7
29.3 24.8 21.7 27.9 34.5 13.9 26.2 41.6 19.2 23.0
```

- Rango: $R = 46{,}5 - 12{,}5 = 34$.
- Sturges: $k = 1 + 3{,}322 \log_{10} 40 = 6{,}32 \approx 6$ clases.
- Ancho: $34/6 = 5{,}67$, que se redondea hacia arriba a **6** minutos.
- Primera clase desde 12, un poco antes del mínimo: $[12, 18)$, $[18, 24)$, …, $[42, 48)$.

| Clase | mᵢ | fᵢ | hᵢ | Fᵢ | Hᵢ |
|---|---|---|---|---|---|
| [12, 18) | 15 | 6 | =C2/40 | =C2 | =E2/40 |
| [18, 24) | 21 | 11 | =C3/40 | =E2+C3 | =E3/40 |
| [24, 30) | 27 | 11 | =C4/40 | =E3+C4 | =E4/40 |
| [30, 36) | 33 | 6 | =C5/40 | =E4+C5 | =E5/40 |
| [36, 42) | 39 | 4 | =C6/40 | =E5+C6 | =E6/40 |
| [42, 48) | 45 | 2 | =C7/40 | =E6+C7 | =E7/40 |

```grafico histogram
titulo: Tiempo de llegada al campus (min)
opciones: {"bins": "manual", "binCount": 6, "normal": false, "meanLine": false, "freqTable": false, "summary": false}
Tiempo (min)
12.5
18.0
25.4
31.2
22.8
15.6
40.3
28.7
19.9
35.1
24.2
17.3
29.8
46.5
21.0
26.6
33.4
14.2
38.9
23.5
27.1
30.6
20.4
16.8
44.0
25.9
32.7
22.1
36.8
18.7
29.3
24.8
21.7
27.9
34.5
13.9
26.2
41.6
19.2
23.0
```

**Lecturas de la tabla:**

- El 70 % de los estudiantes tarda menos de 30 minutos ($H_3 = 0{,}70$).
- Las dos clases centrales, $[18, 24)$ y $[24, 30)$, concentran el 55 % de los datos.
- Solo el 15 % tarda 36 minutos o más ($1 - H_4 = 0{,}15$).
- La cola es más larga hacia los tiempos altos: hay pocos estudiantes que tardan mucho. En el tema 2 a esto lo llamaremos **asimetría positiva**.

:::llamada ⚠️ **Errores frecuentes al agrupar.**
Redondear el ancho hacia abajo (alguna observación queda fuera), usar clases de distinto ancho, o contar un dato que cae justo en un límite en dos clases. Con intervalos $[L_i, L_{i+1})$, el valor 18,0 va en $[18, 24)$, no en $[12, 18)$.
:::

### Comprueba con Python

Las mismas cuentas, para revisar tu tabla. Pulsa «Ejecutar».

```python
import numpy as np

tiempos = [12.5, 18.0, 25.4, 31.2, 22.8, 15.6, 40.3, 28.7, 19.9, 35.1,
           24.2, 17.3, 29.8, 46.5, 21.0, 26.6, 33.4, 14.2, 38.9, 23.5,
           27.1, 30.6, 20.4, 16.8, 44.0, 25.9, 32.7, 22.1, 36.8, 18.7,
           29.3, 24.8, 21.7, 27.9, 34.5, 13.9, 26.2, 41.6, 19.2, 23.0]
n = len(tiempos)
k = 1 + 3.322 * np.log10(n)
print("Clases según Sturges:", round(k, 2))

limites = np.arange(12, 49, 6)
f, _ = np.histogram(tiempos, bins=limites)
F = np.cumsum(f)
for a, b, fi, Fi in zip(limites, limites[1:], f, F):
    print(f"[{a}, {b})  f = {fi:2d}  h = {fi / n:.3f}  F = {Fi:2d}  H = {Fi / n:.3f}")
```

:::desplegable Ejemplo resuelto: completa la tabla
**Enunciado.** En una tabla de 155 películas agrupadas por su razón ganancia/costo (%) faltan algunos valores. Para la clase $[20, 40)$ se conoce $f = 27$ y la frecuencia acumulada de la clase anterior es $F = 102$. Calcula $F$ y $H$ (en %) de la clase $[20, 40)$.

**Solución.**

- $F = 102 + 27 = 129$.
- $H = 129/155 = 0{,}8323$, es decir, 83,2 %.

**Interpretación:** el 83,2 % de las películas tuvo una razón ganancia/costo menor al 40 %.
:::

:::llamada 📌 **Para el examen.**
Te pueden pedir completar una tabla con huecos. Usa las relaciones entre columnas: $h_i = f_i/n$, $F_i = F_{i-1} + f_i$, $H_i = F_i/n$, y que las $f_i$ suman $n$. Casi siempre basta con una de ellas para encontrar cada hueco.
:::
