# Análisis de Notion: ingeniería inversa en sala limpia

> **Método.** Este análisis es de *sala limpia*: se basa solo en fuentes públicas
> (blog de ingeniería de Notion, documentación de su API pública, centro de ayuda)
> y en el comportamiento observable del producto. **No** se descompiló ni se copió
> código, recursos, iconos ni marca de Notion. Hacerlo violaría sus Términos de
> Servicio y los derechos de autor. "Bloques", el clon, es una implementación
> original que reproduce las *ideas* (el modelo de datos y la interacción), que no
> están protegidas, sin reproducir la *expresión*.

Fuentes principales:
- [The data model behind Notion's flexibility](https://www.notion.com/blog/data-model-behind-notion)
- [How we made Notion available offline](https://www.notion.com/blog/how-we-made-notion-available-offline)
- [Herding elephants: sharding Postgres at Notion](https://www.notion.com/blog/sharding-postgres-at-notion)
- [How we sped up Notion in the browser with WASM SQLite](https://www.notion.com/blog/how-we-sped-up-notion-in-the-browser-with-wasm-sqlite)
- [Faster page load & navigation](https://www.notion.com/blog/faster-page-load-navigation)
- [Data lake (resumen ByteByteGo)](https://blog.bytebytego.com/p/storing-200-billion-entities-notions)
- API: [Block](https://developers.notion.com/reference/block), [Property object](https://developers.notion.com/reference/property-object)
- Ayuda: [Atajos de teclado](https://www.notion.com/help/keyboard-shortcuts), [Vistas, filtros y ordenación](https://www.notion.com/help/views-filters-and-sorts), [Sintaxis de fórmulas](https://www.notion.com/help/formula-syntax)

---

## 1. Visión general de la arquitectura

```
┌──────────────────────── Cliente (web / Electron / móvil) ────────────────────────┐
│  React UI ── Editor de bloques ── Vistas de base de datos                         │
│        │                                                                          │
│  RecordStore en memoria  ◄──►  RecordCache (SQLite nativo │ WASM SQLite │ IDB)    │
│        │                                                                          │
│  TransactionQueue (IndexedDB / SQLite): transacciones pendientes de confirmar     │
└────────┬──────────────────────────────────────────────▲───────────────────────────┘
         │ HTTPS: /saveTransactions, /loadPageChunk,     │ WebSocket (MessageStore):
         │        /syncRecordValues, /search ...         │ "el registro X tiene versión N"
┌────────▼───────────────────────────────────────────────┴──────────────────────────┐
│ API servers ── validación de permisos (sube por parent) ── PostgreSQL fragmentado │
│   480 shards lógicos → 32 instancias físicas (2021) → 96 (2023), clave: workspace │
│ Tareas en segundo plano: snapshots de historial, índice de búsqueda, notificaciones│
│ Data lake: CDC de Postgres → Kafka/Debezium → Hudi sobre S3 → Spark (analítica/IA) │
└───────────────────────────────────────────────────────────────────────────────────┘
```

Conclusiones clave:
1. **Todo es un bloque.** Texto, encabezados, imágenes, páginas, filas de base de datos.
2. **Local primero, optimista.** El cliente aplica el cambio en local al instante y
   después lo confirma con el servidor. La UI nunca espera a la red.
3. **Las operaciones son la unidad de cambio.** No se envía "el documento", sino
   operaciones pequeñas agrupadas en transacciones atómicas.
4. **El servidor tiene la última palabra.** Valida estado *antes/después*, permisos
   y coherencia, y puede rechazar la transacción.
5. **Sincronización por invalidación.** El WebSocket no envía datos, solo avisa
   "hay una versión nueva"; el cliente pide los registros desactualizados.

---

## 2. Modelo de datos (el corazón del producto)

### 2.1 Registro `block`

| Campo | Descripción | Observación de diseño |
|---|---|---|
| `id` | UUID v4 generado **en el cliente** | Permite crear offline sin ida y vuelta al servidor |
| `type` | `text`, `header`, `to_do`, `page`, `collection_view`… | Solo decide **cómo se renderiza** |
| `properties` | Mapa de atributos; `title` = texto enriquecido | Se conservan al cambiar de tipo |
| `content` | Array **ordenado** de IDs hijos ("punteros hacia abajo") | Define orden y anidamiento |
| `parent_id` / `parent_table` | Padre ("puntero hacia arriba") | Se usa para **permisos** y migas de pan |
| `format` | Presentación: color, icono de página, portada, ancho completo… | Separado del contenido |
| `version` | Contador monotónico por registro | Detecta la desactualización en la sincronización |
| `created_time`, `last_edited_time`, `created_by`, `last_edited_by` | Auditoría | Alimentan propiedades de BD automáticas |
| `alive` / `in_trash` | Borrado lógico | Habilita la papelera y deshacer |
| `space_id` | Workspace propietario | Clave de fragmentación (shard) |

**Desacoplo tipo/propiedades.** "Convertir en" solo cambia `type`. Un to-do marcado
que se convierte en encabezado y luego otra vez en to-do *sigue marcado*, porque
`checked` nunca se borró. Bloques lo reproduce igual.

**Árbol de renderizado.** `content` forma un árbol. El tipo decide cómo se muestran
los hijos: las listas los indentan, los toggles los ocultan si están cerrados y las
páginas los muestran **en otra página**.

**La indentación es estructural.** `Tab` mueve el bloque al final del `content` del
hermano anterior. `Shift+Tab` lo saca y lo coloca justo después de su padre; los
hermanos que venían después pasan a ser hijos del bloque movido.

### 2.2 Texto enriquecido

Formato interno de Notion: array de segmentos `[texto, [marcas]]`, por ejemplo
`[["Hola "], ["mundo", [["b"], ["i"]]], ["enlace", [["a", "https://…"]]]]`.
Marcas: `b` negrita, `i` cursiva, `_` subrayado, `s` tachado, `c` código,
`a` enlace, `h` color/fondo, `e` ecuación, `p`/`u`/`d` menciones de página,
usuario o fecha.

API pública: `rich_text[]` con `type` (`text|mention|equation`), `annotations`
(`bold, italic, strikethrough, underline, code, color`), `plain_text` y `href`.

**Colores.** 10 de texto (`default, gray, brown, orange, yellow, green, blue, purple,
pink, red`) y 9 de fondo (`*_background`).

### 2.3 Bases de datos (collections)

- `collection`: el **esquema** (mapa `propId → {name, type, options…}`), nombre e icono.
- `collection_view`: una **vista** con `type` (`table, board, list, gallery, calendar,
  timeline, chart, form…`), `query` (filtros, orden, agrupación) y `format`
  (propiedades visibles, anchos, ajuste de texto, tamaño de tarjeta).
- **Cada fila es un bloque `page`** con `parent = collection`. Sus valores de
  propiedad viven en `properties[propId]`. Por eso cualquier fila se abre como página
  completa con su propio contenido.
- Un bloque `collection_view_page` (BD a página completa) o `collection_view`
  (BD en línea) referencia `collection_id` y `view_ids[]`.

**Tipos de propiedad (24 en la API):** `title, rich_text, number, select, multi_select,
status, date, people, files, checkbox, url, email, phone_number, formula, relation,
rollup, created_time, created_by, last_edited_time, last_edited_by, button,
unique_id, place, verification`.

- `number.format`: number, number_with_commas, percent, dollar, euro, pound, yen y
  decenas de monedas más. **Solo afecta a la visualización.**
- `select/multi_select/status`: opciones `{id, name, color}`; los nombres son únicos
  sin distinguir mayúsculas y no admiten comas. `status` añade grupos
  (Por hacer / En curso / Completado).
- `relation`: unidireccional (`single_property`) o bidireccional (`dual_property`).
- `rollup`: relación + propiedad + función (count, sum, average, median, min, max,
  earliest_date, latest_date, checked, percent_checked, show_original… 24 en total).
- `formula`: lenguaje propio (ver 2.4).

### 2.4 Lenguaje de fórmulas (2.0)

- Tipos: texto, número, booleano, fecha, persona, página, lista y vacío.
- Operadores: `+ - * / % ^`, `== != > >= < <=`, `and/&& or/|| not/!`, ternario y
  **sintaxis de método** (`prop("Tags").length()`).
- Lógica: `if, ifs, empty, equal, unequal, let, lets`.
- Texto: `length, substring, contains, test, match, replace, replaceAll, lower, upper,
  repeat, link, style, unstyle, trim, format, formatNumber, split`.
- Números: `add, subtract, multiply, divide, mod, pow, min, max, sum, mean, median,
  abs, sign, round, ceil, floor, sqrt, cbrt, exp, ln, log10, log2, pi, e, toNumber`.
- Fechas: `now, today, timestamp, fromTimestamp, parseDate, minute, hour, day, date,
  week, month, year, dateAdd, dateSubtract, dateBetween, dateRange, dateStart,
  dateEnd, formatDate`.
- Listas: `at, first, last, slice, concat, sort, reverse, join, unique, flat, includes,
  find, findIndex, filter, some, every, map` (con `current` e `index`).

### 2.5 Otros registros

`space` (workspace), `space_view` (preferencias del usuario en el workspace:
favoritos, orden de la barra lateral), `notion_user`, `discussion` y `comment`
(comentarios anclados a bloque o rango), `activity` (historial) y `snapshot`
(versiones de página).

---

## 3. Modelo de cambios: operaciones y transacciones

### 3.1 Operación

Una operación modifica **un solo registro**:

```jsonc
{ "pointer": { "table": "block", "id": "…" },
  "path": ["properties", "title"],      // ruta dentro del registro
  "command": "set",                     // set | update | listAfter | listBefore | listRemove
  "args": [["Hola"]] }
```

- `set`: sustituye el valor en `path`.
- `update`: fusión superficial de un objeto en `path`.
- `listAfter` / `listBefore`: inserta un ID en un array después o antes de otro
  (`{id, after}`), que es como se reordena `content`.
- `listRemove`: elimina un ID de un array.

### 3.2 Transacción

Lista de operaciones que el servidor confirma o rechaza **en bloque**. Ejemplo:
pulsar Enter para crear un to-do genera
1. `set` del nuevo bloque (`id` generado en el cliente, `type=to_do`, `parent`…),
2. `listAfter` en el `content` del padre.

### 3.3 Ciclo de vida en el cliente

1. Se construye la transacción.
2. Se aplica al **RecordStore en memoria** (y a RecordCache en nativo) y React se
   vuelve a renderizar en milisegundos.
3. Se guarda en **TransactionQueue** (IndexedDB o SQLite) para sobrevivir a cierres y
   cortes de red.
4. Se envía a `/saveTransactions`, una a una y en orden.
5. Si se rechaza, se revierte (se vuelve a cargar el estado del servidor).

### 3.4 Servidor (`/saveTransactions`)

Carga el estado *antes*, aplica las operaciones sobre una copia (*después*), valida
permisos y coherencia con ambos estados, hace commit en Postgres, responde y, en
segundo plano, programa snapshots, indexa para Quick Find y notifica a MessageStore.

### 3.5 Deshacer y rehacer

Se deduce del modelo: cada transacción local guarda sus **operaciones inversas**
(el valor anterior en `path`). Deshacer = aplicar una nueva transacción con las
inversas, así que también se sincroniza.

---

## 4. Lectura y sincronización

- **`loadPageChunk`**: parte de un bloque (normalmente la página), recorre `content`
  en profundidad y devuelve bloques y registros dependientes (usuarios, colecciones),
  **paginado por "chunks"** para pintar pronto la parte de arriba.
- **`syncRecordValues`**: recibe `[{pointer, version}]` y devuelve los registros con
  versión mayor.
- **MessageStore (WebSocket)**: el cliente se suscribe a los registros que pinta. Tras
  cada guardado llega `{pointer, version}`; si es mayor que la local, el cliente llama
  a `syncRecordValues`.
- **Conflictos.** Históricamente gana la última escritura **por campo** (`path`), lo
  que basta para propiedades pero no para texto concurrente. Para offline, Notion
  migró las páginas a un **modelo CRDT** para texto enriquecido (no ha publicado
  detalles del algoritmo).

## 5. Almacenamiento en cliente y modo offline

- Escritorio (Electron) y móvil: **SQLite nativo** como RecordCache. Cargas iniciales
  ~50 % más rápidas. Se dejó IndexedDB por cuotas y rendimiento en Windows.
- Navegador: **WASM SQLite** sobre OPFS en un SharedWorker, con un "tab activo" que
  escribe para evitar corrupción; navegación ~20 % más rápida. Se carga de forma
  asíncrona para no bloquear el arranque.
- Offline: tablas `offline_page` (conjunto offline) y `offline_action` (motivos:
  `origin_page_id`, `from_page_id`, `impacted_page_id`, `type` = toggled | favorite |
  recent | inherited). Invariante: toda página offline tiene al menos un motivo. Las
  BD heredan hasta 50 páginas de la vista actual. Al reconectar se compara
  `lastDownloadedTimestamp` por página con el servidor.

## 6. Backend a escala (contexto, no se replica)

- Postgres fragmentado por `space_id` (todos los datos de un workspace en un shard):
  480 shards lógicos. Motivo: VACUUM estancado y riesgo de desbordar el TXID.
- Más de 200 000 millones de bloques. Data lake propio (CDC → S3/Hudi → Spark) en
  lugar de Fivetran→Snowflake, que no aguantaba una carga con tantas actualizaciones.
- Búsqueda: indexación asíncrona tras cada transacción.

---

## 7. Inventario funcional (comportamiento observable)

### 7.1 Navegación y espacio de trabajo
Barra lateral con árbol de páginas desplegable, Favoritos, Teamspaces, Privado,
Compartido, Papelera (restaurar o borrar para siempre), Plantillas, Ajustes, Buscar
(`Ctrl+K/P`, búsqueda difusa por título y contenido y páginas recientes), Inicio,
migas de pan, Atrás/Adelante (`Ctrl+[ / ]`), pestañas y ventanas en escritorio
(`Ctrl+T`, `Ctrl+Shift+N`), modo oscuro (`Ctrl+Shift+L`).

### 7.2 Página
Icono (emoji o imagen), portada (galería, color, URL o subida, reposicionable), título,
comentarios, retroenlaces, opciones: tipo de letra (Predeterminada / Serif / Mono),
texto pequeño, ancho completo, bloquear página, historial de versiones, exportar
(Markdown, HTML, PDF), importar, publicar en la web, duplicar, mover, eliminar.

### 7.3 Bloques
Texto, H1–H4 (desplegables), lista con viñetas, lista numerada (números, letras o
romanos), to-do, toggle, cita, callout (con icono), divisor, código (resaltado y
lenguaje), ecuación (KaTeX), imagen, vídeo, audio, archivo, PDF, marcador (bookmark),
embed, tabla simple, columnas, tabla de contenidos, migas de pan, bloque sincronizado,
botón, subpágina, enlace a página, BD en línea o a página completa, vista enlazada.

### 7.4 Interacción del editor
- **Menú `/`** con filtrado difuso por nombre y alias.
- **Atajos Markdown** al inicio de la línea + espacio: `#`, `##`, `###`, `-`/`*`/`+`,
  `1.`, `[]`, `>` (toggle), `"` (cita), `---` (divisor), `` ``` `` (código).
- **Inline**: `**negrita**`, `*cursiva*`, `` `código` ``, `~tachado~`.
- `Enter` divide el bloque y `Shift+Enter` hace un salto de línea. `Enter` en un
  bloque de lista vacío lo convierte en texto. `Backspace` al inicio fusiona con el
  anterior (o convierte a texto si es de lista). `Tab`/`Shift+Tab` anidan.
- Flechas arriba/abajo cruzan bloques conservando la columna aproximada.
- **Asa ⋮⋮** para arrastrar y soltar, y menú de bloque (`Ctrl+/`): Convertir en,
  Color, Duplicar (`Ctrl+D`), Mover a, Eliminar, Copiar enlace.
- **Selección de bloques**: `Esc` selecciona el bloque actual, `Shift+↑/↓` amplía,
  `Supr` borra, `Ctrl+Shift+↑/↓` mueve.
- **Barra flotante** sobre la selección de texto: negrita, cursiva, subrayado, tachado,
  código, enlace, color, comentario y "Convertir en".
- Formato: `Ctrl+B/I/U`, `Ctrl+Shift+S`, `Ctrl+E`, `Ctrl+K` (enlace).
- Tipo de bloque: `Ctrl+Shift+0…9`.
- `@` menciones (personas, páginas, fechas, recordatorios), `[[` y `+` enlazan o crean
  páginas.
- Pegar: Markdown/HTML → bloques; URL sobre texto seleccionado → enlace.

### 7.5 Bases de datos
- Vistas: Tabla, Tablero (kanban), Lista, Galería, Calendario, Cronología (timeline),
  Gráfico (barras/líneas/donut), Feed, Mapa, Formulario.
- Por vista: propiedades visibles y su orden, filtros (simples o avanzados AND/OR
  anidados hasta 3 niveles), ordenaciones múltiples arrastrables, agrupación y
  subagrupación (ocultar grupos vacíos, orden manual), cálculos al pie (contar, vacíos,
  únicos, suma, media, mín., máx., % marcado…), abrir como vista lateral, centrada o
  página completa, congelar columna, búsqueda dentro de la BD.
- Operadores de filtro por tipo: texto (`is, is not, contains, does not contain,
  starts/ends with, is empty, is not empty`), número (`= ≠ > < ≥ ≤`, vacío), select
  (`is, is not`, vacío), multi-select (`contains, does not contain`), checkbox
  (`is checked / unchecked`), fecha (`is, before, after, on or before, on or after,
  is within (semana pasada/próxima…)`, vacío).
- Plantillas de fila, botones, automatizaciones.

### 7.6 Colaboración y plataforma
Cursores y presencia en tiempo real, comentarios y discusiones, menciones con
notificaciones, permisos por página (completo / editar / comentar / ver) heredados por
`parent`, grupos, compartir y publicar, API pública (REST + webhooks), integraciones,
IA (redacción, Q&A, autocompletar propiedades), notas de reuniones, Calendario y Mail.

---

## 8. De Notion a Bloques: decisiones de diseño

| Aspecto de Notion | Implementación en Bloques |
|---|---|
| Registro `block` con `type/properties/content/parent/format/version` | **Igual** (`src/core/types.ts`) |
| Operaciones `set/update/listAfter/listBefore/listRemove` + transacciones | **Igual** (`src/core/ops.ts`), con inversas automáticas para deshacer y rehacer |
| RecordStore en memoria + RecordCache | Store en memoria + adaptador de persistencia |
| SQLite nativo en escritorio | **SQLite en Rust** (rusqlite) mediante comandos de Tauri |
| IndexedDB / WASM SQLite en web | **IndexedDB** (registros y log de transacciones) |
| TransactionQueue | Cola persistida con escritura agrupada (debounce) y atómica |
| Electron | **Tauri 2** (WebView del sistema): binarios de ~10 MB frente a ~150 MB |
| `collection` + `collection_view` + filas como `page` | **Igual** |
| Texto enriquecido `[[texto, marcas]]` | Segmentos `{t, m}` equivalentes, con conversión a y desde HTML seguro |
| Fórmulas 2.0 | Intérprete propio (tokenizer + parser Pratt + evaluador) con un subconjunto amplio |
| Servidor, MessageStore, multiusuario | **Fuera del alcance de v1**: la app es *local-first* y monousuario. El modelo de operaciones deja lista la base para añadir sincronización (las ops ya son serializables y llevan versión) |
| CRDT para texto offline | Fuera de v1 (no hay concurrencia monousuario) |

### 8.1 Alcance de la versión 1 (implementado)
- Barra lateral: árbol, favoritos, nueva página, papelera (restaurar o borrar),
  ajustes y tema claro/oscuro/sistema.
- Búsqueda `Ctrl+K` por título y contenido.
- Página: icono emoji, portada (degradados o URL), título, ancho completo, texto
  pequeño, fuente, migas de pan, retroenlaces, exportar a Markdown/HTML e importar
  Markdown.
- Bloques: texto, H1–H3, viñetas, numerada, to-do, toggle, cita, callout, divisor,
  código, ecuación, imagen, marcador, subpágina, enlace a página, tabla de contenidos,
  BD en línea y a página completa.
- Editor: menú `/`, atajos Markdown, formato inline, barra flotante, Enter/Backspace/
  Tab/flechas, arrastrar y soltar, menú de bloque, selección múltiple, deshacer y
  rehacer, menciones `@` y `[[` de páginas.
- BD: propiedades título, texto, número, select, multi-select, estado, fecha, casilla,
  URL, email, teléfono, fórmula, relación, creado y editado. Vistas Tabla, Tablero,
  Lista, Galería y Calendario. Filtros, orden, agrupación y cálculos al pie. Las filas
  se abren como página (vista lateral o completa).
- Escritorio con Tauri 2: Linux (deb, rpm, AppImage) compilado y probado en esta
  máquina; Windows (msi/nsis) y macOS (dmg/app) mediante el flujo de GitHub Actions
  (Tauri no permite compilarlos desde Linux).
- Web como PWA instalable que funciona sin conexión.

### 8.2 Pendiente (hoja de ruta)
Servidor de sincronización (WebSocket + `syncRecordValues`), multiusuario y permisos,
comentarios, historial de versiones, timeline, formularios, rollups, bloques
sincronizados, publicar en la web e IA. (Columnas, hoja de cálculo con gráficos y
lienzo ya están hechos: ver §8.3, `HOJA-DE-CALCULO.md` y `LIENZO.md`.)

### 8.3 Columnas de bloques
**Cómo lo hace Notion** (API pública y comportamiento observable): un bloque
`column_list` cuyos hijos son bloques `column`; cada columna contiene bloques normales y
guarda su ancho como fracción (`format.column_ratio`). Se crean arrastrando un bloque al
borde izquierdo o derecho de otro, o con `/2 columnas` … `/5 columnas`; una línea azul
vertical marca dónde caerá. El hueco entre columnas es un tirador para cambiar anchos.
Si una columna se queda sin bloques desaparece, y si la fila se queda con una sola
columna se deshace y sus bloques vuelven a la página. No hay columnas dentro de
columnas, y en el móvil se apilan.

**En Bloques:**
- `src/core/columns.ts`: `dropBeside` (crear fila o añadir columna repartiendo el ancho),
  `createColumns`, `setColumnRatios` y un **normalizador** registrado en el store que
  aplica las reglas de limpieza dentro de la misma transacción. Así funcionan con
  cualquier acción (mover, borrar, fusionar con Retroceso…) y Ctrl+Z las deshace en un
  solo paso.
- `src/ui/editor/Columns.tsx`: columnas con `flex-grow` proporcional, separador
  arrastrable (doble clic iguala anchos) y zona para soltar al final de cada columna.
- Mayús+Tab no saca un bloque de su columna. Por debajo de 480 px de ancho (móvil, vista
  lateral) las columnas se apilan con una *container query*.
- Markdown: el contenido sale en orden de lectura (columna a columna). PDF: rejilla de
  Typst con los mismos anchos; si la página es estrecha para tantas columnas, se apilan.
  Una fila que cabe en una página no se parte: si no entra en lo que queda, pasa entera
  a la siguiente; solo una fila más alta que una página se reparte.
- Verificación: 6 pruebas unitarias (`columns.test.ts`) y `scripts/e2e-columns.mjs`
  (18/18 en Chromium: arrastrar a los bordes, tercera columna, separador y deshacer,
  Enter y Mayús+Tab dentro de columnas, limpieza automática, `/3 columnas`, soltar al
  final de una columna, persistencia, apilado en móvil, Markdown y PDF).

## 9. Verificación

| Prueba | Qué cubre | Resultado |
|---|---|---|
| `npm test` (Vitest) | Operaciones e inversas, deshacer/rehacer con agrupación, indentar/desindentar con la semántica de Notion, "Convertir en" conservando propiedades, papelera, duplicar BD, texto enriquecido, Markdown, fórmulas, consultas (filtro, orden, grupos, cálculos) e IndexedDB | 17/17 |
| `npm run typecheck` | TypeScript estricto en todo el proyecto | Sin errores |
| `cargo test` + `cargo clippy` | Esquema SQLite y reapertura | 1/1, sin avisos |
| `scripts/e2e.mjs` (Chromium real) | Atajos Markdown, Tab, Enter/Retroceso, formato en línea, menú `/`, menciones `@` y navegación, ecuación en línea, deshacer, BD en línea, persistencia tras recargar, tablero con arrastre, fórmulas, calendario, vista lateral, filtros, búsqueda, tema oscuro, papelera, móvil sin desbordamiento, sin errores de consola | 30/30 |
| `scripts/e2e-desktop.mjs` (tauri-driver + WebKitGTK) | App nativa real: arranque, atajos, BD, cierre y reapertura con los datos recuperados de SQLite | 8/8 |

Hallazgos durante la verificación que se corrigieron:
- **WebKitGTK en Wayland con NVIDIA** cerraba la app al arrancar ("Error 71 (Protocol
  error) dispatching to Wayland display"). El binario fija
  `WEBKIT_DISABLE_DMABUF_RENDERER=1` en Linux si el usuario no la ha definido.
- El foco se aplicaba un frame tarde tras cambiar el tipo de bloque, y al escribir
  rápido las teclas iban al bloque anterior. Ahora se aplica en una microtarea, tras el
  render de React y antes de la siguiente tecla.
- Tras `**negrita**`, el texto siguiente heredaba la negrita (comportamiento del
  navegador). Ahora se corta la marca, como en Notion.
- `confirm()`/`prompt()` se sustituyeron por diálogos propios (no son fiables en
  WKWebView de macOS).

No verificado en esta máquina: los instaladores de Windows y macOS (los genera la CI) y
el funcionamiento en WebView2 (Windows) y WKWebView (macOS).
