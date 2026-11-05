# Bloque de hoja de cálculo: análisis de Excel y diseño

> Igual que con Notion, es un análisis de **sala limpia** basado en documentación
> pública de Microsoft y en el comportamiento observable. El motor de fórmulas es una
> implementación propia: no usa código de Excel ni de bibliotecas con licencias
> restrictivas.

Fuentes: [Operadores y precedencia en Excel (Microsoft)](https://support.microsoft.com/en-us/excel/calculation-operators-and-precedence-in-excel),
[Exceljet: fechas de Excel y el error de 1900](https://exceljet.net/glossary/excel-date),
[Diccionario de funciones de Professor Excel](https://professor-excel.com/dictionary-for-excel-formulas),
[BetterSolutions: traducciones al español](https://bettersolutions.com/excel/functions/translations-spanish.htm).

## 1. Cómo funciona Excel (lo que hay que reproducir)

### 1.1 Celdas y referencias
- Cada celda guarda una **entrada** (lo que escribe el usuario) y muestra un **valor**
  calculado. Si la entrada empieza por `=`, es una fórmula.
- Referencias `A1` (columna en letras, fila en número), relativas o absolutas con `$`
  (`$A$1`, `A$1`, `$A1`). Rangos `A1:C5`; columnas y filas completas (`A:A`, `3:3`).
- **Al copiar o rellenar**, las referencias relativas se desplazan lo mismo que la
  celda; las absolutas (`$`) no. Si un desplazamiento sale de la hoja: `#¡REF!`.
- **Al insertar o eliminar filas y columnas**, Excel reescribe todas las fórmulas que
  apuntan a las celdas movidas, y las que apuntaban a celdas eliminadas pasan a `#¡REF!`.

### 1.2 Operadores y precedencia (de mayor a menor)
1. Referencia: `:` (rango), espacio (intersección), `,` (unión)
2. Negación `-`
3. Porcentaje `%` (sufijo: `50%` = 0,5)
4. Potencia `^`
5. `*` y `/`
6. `+` y `-`
7. Concatenación `&`
8. Comparación `=  <>  <  >  <=  >=`

A igual precedencia, de izquierda a derecha. Particularidad conocida: en Excel
`=-2^2` da **4**, porque la negación tiene más precedencia que la potencia (al revés
que en matemáticas).

### 1.3 Tipos y coerción
- Tipos: número, texto, lógico (`VERDADERO`/`FALSO`), error y vacío. Las fechas son
  números (días de serie).
- En aritmética: vacío → 0, `VERDADERO` → 1, texto numérico `"3"` → 3, otro texto →
  `#¡VALOR!`.
- En concatenación: vacío → `""`, números con su representación general.
- Comparación de textos **sin distinguir mayúsculas**. Entre tipos distintos el orden
  es número < texto < lógico.
- Los errores se **propagan**: cualquier operación con un error devuelve ese error,
  salvo en las funciones que los capturan (`SI.ERROR`, `ESERROR`…).
- En funciones de agregado sobre **rangos** (`SUMA`, `PROMEDIO`…), el texto y los
  lógicos de las celdas se **ignoran**; como **argumentos directos** sí se convierten.

### 1.4 Errores
| Excel (inglés) | Excel (español) | Causa |
|---|---|---|
| `#DIV/0!` | `#¡DIV/0!` | División por cero |
| `#N/A` | `#N/D` | Valor no disponible (búsquedas sin resultado) |
| `#NAME?` | `#¿NOMBRE?` | Función o nombre desconocido |
| `#REF!` | `#¡REF!` | Referencia no válida |
| `#VALUE!` | `#¡VALOR!` | Tipo de argumento incorrecto |
| `#NUM!` | `#¡NUM!` | Número no válido (p. ej. `RAIZ(-1)`) |
| `#SPILL!` | `#¡DESBORDAMIENTO!` | Una matriz dinámica no cabe |
| — | `#¡CIRC!` (propio) | Referencia circular (Excel muestra 0 y un aviso) |

### 1.5 Fechas: el sistema 1900 y su error heredado
- Una fecha es el número de días desde el 0-ene-1900 (1 = 1-ene-1900).
- Excel considera **bisiesto 1900**, que no lo fue (compatibilidad con Lotus 1-2-3): la
  serie 60 es el inexistente 29-feb-1900, y todas las fechas desde el 1-mar-1900 van
  desplazadas un día respecto al calendario real. Se reproduce para que los números de
  serie coincidan con los de Excel (`=FECHA(2026;1;1)` → 46023).
- Las horas son la parte decimal (0,5 = 12:00).

### 1.6 Matrices dinámicas (Excel 365)
Una fórmula que devuelve varios valores (`=ORDENAR(A2:A10)`, `=UNICOS(...)`,
`=SECUENCIA(5)`) se **desborda** a las celdas vecinas. Si alguna está ocupada, el ancla
muestra `#¡DESBORDAMIENTO!`. Las celdas desbordadas se pueden referenciar normalmente.

### 1.7 Configuración regional
- En el Excel en español, los nombres de función están traducidos (`SUMA`, `BUSCARV`,
  `SI.ERROR`), el separador de argumentos es `;` y el decimal es `,`.
- En inglés, el separador es `,` y el decimal `.`.
- **Bloques acepta las dos formas:** nombres en español o en inglés; si la fórmula
  contiene `;` se interpreta con convención española (`;` separa y `,` es decimal), y
  si no, con la inglesa. Las entradas de celda aceptan `1,5` y `1.5`.

### 1.8 Experiencia de uso que define a Excel
- Barra de fórmulas con la dirección de la celda y su contenido.
- Escribir sobre una celda la reemplaza; `F2` o doble clic la edita; Intro baja y Tab
  avanza a la derecha.
- **Modo señalar:** mientras se escribe una fórmula, hacer clic o arrastrar sobre
  celdas inserta su referencia; las referencias se colorean en la hoja.
- Autocompletado de funciones con su sintaxis.
- **Controlador de relleno:** arrastrar la esquina de la selección copia ajustando
  referencias, o continúa series (1, 2 → 3, 4…).
- Barra de estado con suma, promedio y recuento de la selección.
- Copiar y pegar como texto separado por tabulaciones (interoperable con Excel y
  Google Sheets).
- Gráficos vinculados a un rango que se actualizan con los datos.

## 2. Diseño en Bloques

| Pieza | Diseño |
|---|---|
| Bloque | Nuevo tipo `sheet`; los datos viven en `properties.sheet`. Cada edición es una operación sobre **una sola celda** (`["properties","sheet","cells","B3"]`), así deshacer y la sincronización futura son baratos |
| Celda | `{ v: entrada, f?: formato }`. Formato: negrita, cursiva, tachado, alineación, color de texto y de fondo, formato numérico (general, número, moneda, porcentaje, fecha, texto) y decimales |
| Motor | Tokenizador → parser de precedencia → evaluador con memoización, detección de ciclos y desbordamiento. Recalcula la hoja entera en cada cambio (instantáneo para hojas de miles de celdas) |
| Funciones | 142, con nombre en español e inglés, firma y descripción para el autocompletado (§3) |
| Gráficos | Columnas, barras, líneas, área, anillo, dispersión con línea de tendencia y R², e histograma. Vinculados a un rango y actualizados en vivo. Paleta validada para daltonismo, marcas finas, sin doble eje, leyenda con 2 o más series y etiquetas selectivas |
| Exportación | Markdown: tabla con los valores calculados. PDF: tabla tipográfica con los formatos, y los gráficos como SVG vectorial |

## 3. Funciones incluidas

- **Matemáticas:** SUMA, SUMAR.SI, SUMAR.SI.CONJUNTO, PRODUCTO, SUMAPRODUCTO,
  REDONDEAR(.MAS/.MENOS), ENTERO, TRUNCAR, RESIDUO, ABS, SIGNO, POTENCIA, RAIZ, EXP, LN,
  LOG, LOG10, PI, ALEATORIO, ALEATORIO.ENTRE, MULTIPLO.SUPERIOR/INFERIOR, FACT, COMBINAT,
  M.C.D, M.C.M.
- **Estadística:** PROMEDIO, PROMEDIO.SI(.CONJUNTO), MEDIANA, MODA, MIN, MAX,
  MIN.SI.CONJUNTO, MAX.SI.CONJUNTO, CONTAR, CONTARA, CONTAR.BLANCO, CONTAR.SI(.CONJUNTO),
  DESVEST(.M/.P), VAR(.S/.P), K.ESIMO.MAYOR/MENOR, JERARQUIA, PERCENTIL, CUARTIL,
  COEF.DE.CORREL, PENDIENTE, INTERSECCION.EJE, COEFICIENTE.R2, PRONOSTICO, MEDIA.GEOM,
  MEDIA.ARMO, DISTR.NORM.N, NORMALIZACION.
- **Lógica:** SI, SI.CONJUNTO, Y, O, NO, XO, SI.ERROR, SI.ND, CAMBIAR, VERDADERO, FALSO.
- **Texto:** CONCAT, CONCATENAR, UNIRCADENAS, IZQUIERDA, DERECHA, EXTRAE, LARGO,
  MAYUSC, MINUSC, NOMPROPIO, ESPACIOS, SUSTITUIR, REEMPLAZAR, ENCONTRAR, HALLAR, TEXTO,
  VALOR, REPETIR, IGUAL, CARACTER, CODIGO, LIMPIAR.
- **Búsqueda:** BUSCARV, BUSCARH, BUSCARX, INDICE, COINCIDIR, COINCIDIRX, ELEGIR,
  FILA(S), COLUMNA(S), TRANSPONER, ORDENAR, FILTRAR, UNICOS, SECUENCIA.
- **Fecha y hora:** HOY, AHORA, FECHA, AÑO, MES, DIA, HORA, MINUTO, SEGUNDO, DIASEM,
  NUM.DE.SEMANA, SIFECHA, FECHA.MES, FIN.MES, DIAS, DIAS.LAB, DIA.LAB.
- **Información:** ESBLANCO, ESNUMERO, ESTEXTO, ESLOGICO, ESERROR, ESNOD, NOD.
- **Finanzas:** PAGO, VF, VA, VNA, TIR, NPER, TASA.

## 4. Fuera del alcance de esta versión
Varias hojas por bloque y referencias entre hojas, nombres definidos, formato
condicional, tablas dinámicas, validación de datos, combinar celdas, importar o
exportar `.xlsx` (sí se pega desde Excel y Google Sheets), funciones de matriz
avanzadas (`LAMBDA`, `LET`) y gráficos combinados.

## 5. Implementación

| Pieza | Archivo |
|---|---|
| Direcciones, rangos y columnas en letras | `src/sheet/address.ts` |
| Tipos, coerción, errores en español y fechas del sistema 1900 | `src/sheet/values.ts` |
| Tokenizador y parser (precedencia de Excel, convención española o inglesa, reescritura de referencias) | `src/sheet/parser.ts` |
| 142 funciones con nombre en español e inglés, firma y descripción | `src/sheet/functions.ts` |
| Motor: memoización, ciclos y desbordamiento de matrices | `src/sheet/engine.ts` |
| Formatos de número, moneda, porcentaje y fecha | `src/sheet/format.ts` |
| Gráficos: datos desde un rango y renderizado SVG (pantalla y PDF) | `src/sheet/chart.ts` |
| Operaciones: celdas, formato, filas y columnas, relleno, pegado TSV, orden | `src/sheet/actions.ts` |
| Interfaz de la hoja y de los gráficos | `src/ui/sheet/SheetBlock.tsx`, `src/ui/sheet/Charts.tsx` |

Gráficos: paleta validada con `validate_palette.js` (pasa todas las comprobaciones en
claro y oscuro; en claro, tres tonos están por debajo de 3:1 frente a la superficie, lo
que se compensa con la leyenda, las etiquetas y la propia hoja como vista de tabla).
Barras de 24 px como máximo con extremo de datos redondeado, líneas de 2 px, 2 px de
separación entre marcas, cuadrícula fina, un solo eje, leyenda con 2 o más series,
etiqueta solo del máximo o del final, anillo con 6 segmentos como máximo (el resto en
«Otros», gris), dispersión con 3 series como máximo y tooltip con zonas de interacción
de 24 px o más.

## 6. Verificación

| Prueba | Resultado |
|---|---|
| Tests del motor: precedencia (incluido `-2^2 = 4`), coerción, errores, convenciones española e inglesa, agregados frente a texto, criterios con comodines, búsquedas exactas y aproximadas, fechas 1900 (serie 60 = 29-feb-1900), desbordamiento y `#¡DESBORDAMIENTO!`, estadística, `PAGO`, `TIR`, desplazamiento de referencias e inserción de filas, formatos | 11/11 |
| `scripts/e2e-sheet.mjs` (navegador real): recálculo en cadena, edición, Intro y Tab como Excel, Tab en la última columna, autocompletado y ayuda de sintaxis, modo señalar con referencias coloreadas, paréntesis autocerrado, fórmulas en inglés, errores en español, series y relleno de fórmulas, barra de estado, pegar desde Excel, formato de moneda, negrita, insertar fila, gráfico con tooltip y exportación a Markdown | 27/27 |
| App de escritorio (WebKitGTK): fórmulas y gráficos | correcto |
| PDF de la página de ejemplo: tabla con formatos y gráficos vectoriales; un gráfico que no cabe pasa entero a la página siguiente | revisado |

Fallos encontrados y corregidos durante la verificación:
- Se perdía el **primer carácter** de cada celda al escribir rápido tras Tab o Intro (el
  foco volvía a la cuadrícula un frame tarde).
- Intro tras una secuencia de Tab no volvía a la columna inicial, como hace Excel.
- Las referencias de rango se coloreaban solo en sus extremos.
- Ampliar la hoja escribía en el store durante un render de React.
- Los números de 4 cifras no llevaban separador de miles (regla del español en `Intl`;
  Excel sí lo pone).
- Las cabeceras fijas eran semitransparentes al resaltarse y tapaban la columna A.
