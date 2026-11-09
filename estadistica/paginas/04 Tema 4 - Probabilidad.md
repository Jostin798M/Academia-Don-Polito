# Tema 4 · Probabilidad

**Objetivo del tema:** calcular probabilidades de eventos, usar la probabilidad condicional y decidir si dos eventos son independientes; actualizar una probabilidad con el teorema de Bayes.

**Dónde está:** Primer parcial · semanas 2 y 3.

**Al terminar, puedes:**

- Describir el espacio muestral de un experimento y operar con eventos
- Contar resultados con la regla de multiplicación, permutaciones y combinaciones
- Calcular probabilidades con la regla de la suma y del complemento
- Calcular e interpretar probabilidades condicionales a partir de porcentajes o de una tabla
- Comprobar si dos eventos son independientes
- Aplicar la probabilidad total y el teorema de Bayes

**Apartados:**

- 4.1 Experimento, espacio muestral y eventos
- 4.2 Técnicas de conteo
- 4.3 Cálculo de probabilidades
- 4.4 Probabilidad condicional e independencia
- 4.5 Probabilidad total y teorema de Bayes

## 4.1 Experimento, espacio muestral y eventos

### Por qué estudiamos probabilidad

Muchas decisiones se toman sin saber qué va a pasar: cuánto inventario pedir, si aprobar un crédito, si un examen médico positivo significa enfermedad. La probabilidad mide la incertidumbre con un número entre 0 y 1 y permite decidir con información.

**Definiciones:**

- **Experimento aleatorio:** un proceso cuyo resultado no se conoce de antemano, aunque sí todos los resultados posibles. Ejemplo: lanzar dos monedas.
- **Espacio muestral** $\Omega$: el conjunto de todos los resultados posibles. Para dos monedas: $\Omega = \{CC, CS, SC, SS\}$.
- **Evento:** un subconjunto del espacio muestral. «Sale al menos una cara»: $A = \{CC, CS, SC\}$.

### Operaciones con eventos

| Operación | Notación | Significa |
|---|---|---|
| Unión | A ∪ B | Ocurre A, o B, o ambos |
| Intersección | A ∩ B | Ocurren A y B a la vez |
| Complemento | Aᶜ | No ocurre A |
| Mutuamente excluyentes | A ∩ B = ∅ | No pueden ocurrir juntos |

:::desplegable Ejemplo resuelto: espacio muestral con y sin reemplazo
**Enunciado.** Una caja tiene tres canicas: roja (R), verde (V) y azul (A). Se saca una, se anota y se saca una segunda. Describe $\Omega$ si la primera se devuelve a la caja, y si no se devuelve.

**Solución.**

- Con reemplazo, cada extracción tiene 3 posibilidades: $3 \times 3 = 9$ resultados: $\{RR, RV, RA, VR, VV, VA, AR, AV, AA\}$.
- Sin reemplazo, la segunda canica no puede repetir la primera: $3 \times 2 = 6$ resultados: $\{RV, RA, VR, VA, AR, AV\}$.
:::

## 4.2 Técnicas de conteo

Para usar $P(E) = n(E)/n(\Omega)$ hay que **contar** resultados, y muchas veces son demasiados para escribirlos uno por uno.

**Regla de multiplicación.** Si una tarea se hace en $k$ pasos, con $n_1$ formas el primero, $n_2$ el segundo, etc., el total de formas es $n_1 \times n_2 \times \dots \times n_k$.

*Ejemplo:* una clave tiene 2 letras (de 26) y 3 dígitos: $26 \times 26 \times 10 \times 10 \times 10 = 676\,000$ claves.

**Permutaciones** (importa el orden): formas de ordenar $r$ elementos elegidos de $n$:

$$
{}_nP_r = \frac{n!}{(n-r)!}
$$

*Ejemplo:* de 8 finalistas se premian 1.º, 2.º y 3.º lugar: ${}_8P_3 = 8 \cdot 7 \cdot 6 = 336$ formas.

**Combinaciones** (no importa el orden): formas de elegir $r$ elementos de $n$:

$$
{}_nC_r = \binom{n}{r} = \frac{n!}{r!\,(n-r)!}
$$

*Ejemplo:* un comité de 3 personas de un grupo de 10: $\binom{10}{3} = 120$ comités.

:::llamada 💡 **¿Permutación o combinación?**
Pregúntate: si cambio el orden de los elegidos, ¿obtengo un resultado distinto? Presidente-secretario-tesorero: sí, es permutación. Un comité de tres iguales: no, es combinación.
:::

## 4.3 Cálculo de probabilidades

### Definición clásica

Si todos los resultados de $\Omega$ son igualmente probables:

$$
P(E) = \frac{n(E)}{n(\Omega)}
$$

### Axiomas y reglas

- $0 \le P(A) \le 1$, $P(\Omega) = 1$ y $P(\varnothing) = 0$.
- **Complemento:** $P(A^c) = 1 - P(A)$. Muy útil para «al menos uno».
- **Regla de la suma:**

$$
P(A \cup B) = P(A) + P(B) - P(A \cap B)
$$

Se resta la intersección porque se contó dos veces. Si $A$ y $B$ son mutuamente excluyentes, $P(A \cap B) = 0$.

### Ejemplo con combinaciones

Un lote tiene 12 piezas, 4 defectuosas. Se eligen 3 al azar. ¿Probabilidad de que exactamente una sea defectuosa?

$$
P = \frac{\binom{4}{1}\binom{8}{2}}{\binom{12}{3}} = \frac{4 \cdot 28}{220} = 0{,}5091
$$

¿Y de que al menos una sea defectuosa? Por el complemento: $1 - P(\text{ninguna}) = 1 - \binom{8}{3}/\binom{12}{3} = 1 - 56/220 = 0{,}7455$.

### Ejemplo de la regla de la suma

En una universidad, el 70 % de los estudiantes hace actividad física al menos tres veces por semana ($F$), el 50 % participa en deportes organizados ($D$) y el 40 % hace ambas cosas.

$$
P(F \cup D) = 0{,}70 + 0{,}50 - 0{,}40 = 0{,}80
$$

El 80 % hace actividad física frecuente, deporte organizado o ambas cosas; el 20 % no hace ninguna de las dos.

## 4.4 Probabilidad condicional e independencia

### Probabilidad condicional

$P(B \mid A)$ es la probabilidad de $B$ **sabiendo que ocurrió** $A$. Al saber que ocurrió $A$, el espacio muestral se reduce a $A$:

$$
P(B \mid A) = \frac{P(A \cap B)}{P(A)}, \qquad P(A) > 0
$$

**Regla de multiplicación:** $P(A \cap B) = P(A)\,P(B \mid A)$.

Con el ejemplo anterior:

- Entre quienes hacen actividad frecuente, ¿qué proporción hace deporte organizado? $P(D \mid F) = 0{,}40/0{,}70 = 0{,}5714$.
- Entre quienes hacen deporte organizado, ¿qué proporción hace actividad frecuente? $P(F \mid D) = 0{,}40/0{,}50 = 0{,}80$.

:::llamada ⚠️ **$P(B \mid A)$ y $P(A \mid B)$ son distintas.**
Las dos tienen el mismo numerador, pero dividen para grupos diferentes. Lee con cuidado quién es la «población de referencia»: la palabra *entre*, *si* o *dado que* te la dice.
:::

### Independencia

$A$ y $B$ son **independientes** si saber que ocurrió uno no cambia la probabilidad del otro: $P(B \mid A) = P(B)$. Equivale a:

$$
P(A \cap B) = P(A)\,P(B)
$$

Con el ejemplo: $P(F)\,P(D) = 0{,}70 \times 0{,}50 = 0{,}35$, pero $P(F \cap D) = 0{,}40$. No son independientes. Como $0{,}40 > 0{,}35$, ocurren juntas más de lo que se esperaría por azar: quienes hacen actividad física frecuente tienden a participar más en el deporte organizado ($0{,}5714 > 0{,}50$).

:::llamada ⚠️ **Independientes no es lo mismo que excluyentes.**
Dos eventos excluyentes con probabilidad positiva **nunca** son independientes: si ocurre uno, el otro ya no puede ocurrir, así que saberlo cambia muchísimo su probabilidad.
:::

### Tablas de contingencia

Cuando los datos vienen en una tabla de doble entrada, las probabilidades se leen dividiendo para el total que corresponda.

| Carrera | Aprobó | Reprobó | Total |
|---|---|---|---|
| Computación | 48 | 12 | =B2+C2 |
| Industrial | 35 | 25 | =B3+C3 |
| Economía | 57 | 23 | =B4+C4 |
| Total | =SUMA(B2:B4) | =SUMA(C2:C4) | =SUMA(D2:D4) |

- $P(\text{Aprobó}) = 140/200 = 0{,}70$ (total de la columna sobre el gran total).
- $P(\text{Computación} \cap \text{Aprobó}) = 48/200 = 0{,}24$.
- $P(\text{Aprobó} \mid \text{Computación}) = 48/60 = 0{,}80$ (se divide para la **fila** de Computación).
- ¿Son independientes «Computación» y «Aprobó»? $P(\text{Comp.})\,P(\text{Aprobó}) = 0{,}30 \times 0{,}70 = 0{,}21 \ne 0{,}24$: no. En Computación se aprueba más que en general.

```grafico bar
titulo: Resultado por carrera
opciones: {"stacked": true}
Carrera, Aprobó, Reprobó
Computación, 48, 12
Industrial, 35, 25
Economía, 57, 23
```

## 4.5 Probabilidad total y teorema de Bayes

### Probabilidad total

Si los eventos $B_1, B_2, \dots, B_k$ forman una **partición** de $\Omega$ (no se superponen y entre todos lo cubren), cualquier evento $A$ se puede calcular por partes:

$$
P(A) = \sum_{i=1}^{k} P(B_i)\,P(A \mid B_i)
$$

### Teorema de Bayes

Responde la pregunta al revés: si ocurrió $A$, ¿qué tan probable es que viniera de $B_r$?

$$
P(B_r \mid A) = \frac{P(B_r)\,P(A \mid B_r)}{\sum_{i=1}^{k} P(B_i)\,P(A \mid B_i)}
$$

### Ejemplo: tres máquinas

Una fábrica produce con tres máquinas: la M1 hace el 50 % de las piezas, la M2 el 30 % y la M3 el 20 %. Producen defectuosas el 2 %, 3 % y 5 % de sus piezas, respectivamente.

| Máquina | P(Bᵢ) | P(D \| Bᵢ) | P(Bᵢ) · P(D \| Bᵢ) |
|---|---|---|---|
| M1 | 0.50 | 0.02 | =B2*C2 |
| M2 | 0.30 | 0.03 | =B3*C3 |
| M3 | 0.20 | 0.05 | =B4*C4 |
| Total | =SUMA(B2:B4) |  | =SUMA(D2:D4) |

- **Probabilidad total:** $P(D) = 0{,}010 + 0{,}009 + 0{,}010 = 0{,}029$. El 2,9 % de toda la producción sale defectuosa.
- **Bayes:** si una pieza es defectuosa, ¿qué tan probable es que venga de M3? $P(M3 \mid D) = 0{,}010/0{,}029 = 0{,}3448$.

M3 hace solo el 20 % de las piezas, pero produce el 34,5 % de las defectuosas: es la máquina a revisar.

:::desplegable Ejemplo resuelto: una prueba médica
**Enunciado.** Una enfermedad afecta al 1 % de la población. Una prueba la detecta en el 95 % de los enfermos (sensibilidad) y da negativo en el 90 % de los sanos (especificidad). Si una persona da positivo, ¿qué tan probable es que esté enferma?

**Solución.**

- $P(E) = 0{,}01$, $P(+ \mid E) = 0{,}95$, $P(+ \mid E^c) = 1 - 0{,}90 = 0{,}10$.
- Probabilidad total: $P(+) = 0{,}01(0{,}95) + 0{,}99(0{,}10) = 0{,}0095 + 0{,}099 = 0{,}1085$.
- Bayes: $P(E \mid +) = 0{,}0095 / 0{,}1085 = 0{,}0876$.

**Interpretación:** aunque la prueba parece buena, solo el 8,8 % de los positivos está realmente enfermo. Como la enfermedad es rara, la mayoría de los positivos son falsos positivos entre los muchos sanos. Por eso un positivo se confirma con una segunda prueba.
:::

:::desplegable Comprueba con Python
```python
previas = [0.50, 0.30, 0.20]       # P(M1), P(M2), P(M3)
defecto = [0.02, 0.03, 0.05]       # P(D | Mi)

conjuntas = [p * d for p, d in zip(previas, defecto)]
total = sum(conjuntas)
print("P(D) =", round(total, 4))
for i, c in enumerate(conjuntas, start=1):
    print(f"P(M{i} | D) =", round(c / total, 4))
```
:::
