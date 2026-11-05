# Bloque «Gráfico estadístico»

Gráficos de estadística descriptiva con su tabla de datos (editable o pegada desde Excel),
resumen numérico e interpretación. Se eligieron los gráficos del análisis exploratorio de
datos (Tukey) y de los temarios de estadística descriptiva:

| Para qué | Gráficos |
|---|---|
| Distribución de una variable (o varios grupos) | Histograma (curva normal, media y mediana), diagrama de caja con atípicos, violín, puntos, tallo y hojas, Q-Q normal, polígono de frecuencias y ojiva |
| Categorías | Barras (agrupadas o apiladas, ordenadas), Pareto, sectores |
| Relación y evolución | Dispersión con recta de regresión, líneas |

## Criterios estadísticos

- **Cuantiles:** tipo 7 de Hyndman y Fan (interpolación lineal), como `CUARTIL.INC` de Excel y
  `quantile()` de R, para que los resultados coincidan con los de otras herramientas.
- **Atípicos (Tukey):** leves fuera de [Q1 − 1,5·RIC, Q3 + 1,5·RIC] (círculo hueco), extremos
  fuera de 3·RIC (círculo relleno). Los bigotes llegan al último dato dentro de las vallas.
- **Dispersión:** varianza y desviación típica muestrales (n − 1); el resumen indica también CV.
- **Forma:** asimetría y curtosis (exceso) muestrales ajustadas, como `COEFICIENTE.ASIMETRIA` y
  `CURTOSIS` de Excel.
- **Clases del histograma:** Sturges (por defecto), raíz de n, Freedman–Diaconis (resistente a
  atípicos), Scott o manual; anchos redondeados a 1, 2, 2,5 o 5 por una potencia de 10. Cada
  dato cae en [a, b), el último en [a, b].
- **Densidad (violín):** núcleo gaussiano con el ancho de banda de Silverman.
- **Q-Q normal:** posiciones de Blom, recta por los cuartiles (como `qqline` de R) y la
  correlación del gráfico como indicador de normalidad.
- **Regresión:** mínimos cuadrados con r y R², e interpretación de la fuerza de la relación.

## Diseño

- **Pareto sin dos ejes:** las barras son el % del total y la línea el % acumulado sobre el mismo
  eje de 0 a 100 %; las causas que llegan al 80 % se destacan.
- **Sectores:** como mucho 6 categorías (el resto se agrupa en «Otros», siempre al final), con
  leyenda que muestra valor y porcentaje (la identidad no depende solo del color).
- **Paleta** de los gráficos de la hoja (validada para daltonismo en claro y oscuro), barras con
  el extremo redondeado y 2 px de separación, líneas de 2 px, marcadores de 8 px, cuadrícula
  recesiva y tooltip en cada elemento.
- **Varios grupos:** el histograma usa pequeños múltiplos con el mismo eje; caja, violín y puntos
  ponen una banda por grupo.

## Datos

Cada tipo lee la tabla a su manera (la ayuda del editor lo explica): columnas numéricas como
grupos; categoría + series; una sola columna de texto se cuenta como frecuencias; X, Y y grupo
en la dispersión. Se aceptan números con coma o punto decimal, y al pegar desde Excel, Google
Sheets o un CSV se detecta la cabecera.

## Implementación y verificación

- `src/stats/stats.ts` (cálculo), `model.ts` (tipos y lectura de la tabla), `render.ts` (SVG y
  zonas de tooltip), `describe.ts` (filas del resumen e interpretación, compartidas con el PDF),
  `src/ui/stats/StatChartBlock.tsx` (bloque).
- `src/core/__tests__/stats.test.ts` (12 pruebas: valores de referencia de Excel/R, atípicos,
  clases, normal inversa, KDE, regresión, tallo y hojas, lectura de datos y los 12 dibujos en
  claro y oscuro) y `scripts/e2e-stats.mjs` (18/18 en Chromium).
