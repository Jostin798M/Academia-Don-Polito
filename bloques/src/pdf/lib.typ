// Biblioteca de maquetación de Bloques para Typst (docs/PDF-EXPORT.md §6).
// El generador solo llama a estas funciones con cadenas escapadas; nunca inserta
// texto del usuario como código.

#let meta = json("/meta.json")
#let cfg = meta.config
#let ink = cfg.ink

// Paleta (tema claro). En ahorro de tinta los fondos se aclaran y los textos se mantienen.
#let fg = (
  default: rgb("#37352f"), gray: rgb("#787774"), brown: rgb("#9f6b53"), orange: rgb("#d9730d"),
  yellow: rgb("#cb912f"), green: rgb("#448361"), blue: rgb("#337ea9"), purple: rgb("#9065b0"),
  pink: rgb("#c14c8a"), red: rgb("#d44c47"),
)
#let bgc = (
  gray: rgb("#f1f1ef"), brown: rgb("#f4eeee"), orange: rgb("#fbecdd"), yellow: rgb("#fbf3db"),
  green: rgb("#edf3ec"), blue: rgb("#e7f3f8"), purple: rgb("#f6f3f9"), pink: rgb("#faf1f5"), red: rgb("#fdebec"),
)
#let tagc = (
  default: rgb("#ebeae8"), gray: rgb("#e3e2e0"), brown: rgb("#eee0da"), orange: rgb("#fadec9"),
  yellow: rgb("#fdecc8"), green: rgb("#dbeddb"), blue: rgb("#d3e5ef"), purple: rgb("#e8deee"),
  pink: rgb("#f5e0e9"), red: rgb("#ffe2dd"),
)
#let soft(c) = if ink { c.lighten(55%) } else { c }
#let muted = rgb("#787774")
#let rule = rgb("#e3e2e0")
#let bg-of(name) = if cfg.backgrounds and name != none and name in bgc { soft(bgc.at(name)) } else { none }

// ---------------------------------------------------------------------------
// Documento
// ---------------------------------------------------------------------------

#let setup(body) = {
  set document(title: cfg.title, author: cfg.author, date: auto)
  set page(
    paper: cfg.paper,
    flipped: cfg.flipped,
    margin: (x: cfg.margin-x * 1pt, top: cfg.margin-top * 1pt, bottom: cfg.margin-bottom * 1pt),
    header: if cfg.header {
      context {
        // Sin encabezado en la primera página: allí ya está el título.
        if counter(page).get().first() > 1 {
          set text(7.5pt, fill: muted)
          grid(columns: (1fr, auto), cfg.title, if cfg.date != none { cfg.date })
          v(-4pt)
          line(length: 100%, stroke: 0.4pt + rule)
        }
      }
    },
    footer: if cfg.footer {
      context {
        set text(7.5pt, fill: muted)
        align(center, counter(page).display("1 / 1", both: true))
      }
    },
  )
  // Sin «calt» en el texto normal: Inter convertiría «->» en flecha y el PDF no coincidiría con
  // lo escrito (las flechas que se quieren ya son «→» gracias a las ligaduras al escribir).
  set text(font: cfg.fonts, size: cfg.size * 1pt, lang: "es", region: "es", hyphenate: cfg.justify, fill: fg.default, features: (calt: 0))
  set par(justify: cfg.justify, leading: 0.68em, spacing: 0.9em)
  // Emojis «de texto» (❤, o cualquiera con FE0F): Inter tiene versiones en negro de algunos; se
  // fuerzan los de color, con su secuencia ZWJ completa (❤️‍🔥) para no partir la ligadura.
  show regex("(\\S\u{FE0F}|❤)(\u{200D}\\S\u{FE0F}?)*"): set text(font: "Twemoji Mozilla")
  show raw: set text(font: cfg.mono, size: 0.86em, features: (calt: if cfg.code-ligatures { 1 } else { 0 }))
  show raw.where(block: false): it => box(fill: if ink { none } else { rgb("#f2f1ee") }, inset: (x: 2.5pt), outset: (y: 2.5pt), radius: 2pt, text(fill: fg.red, it))
  show link: it => if type(it.dest) == str { underline(stroke: 0.5pt + muted, offset: 2pt, it) } else { it }
  set list(spacing: 0.55em, indent: 0.2em, body-indent: 0.6em)
  set enum(spacing: 0.55em, indent: 0.2em, body-indent: 0.6em)
  set heading(numbering: none)
  // Los títulos se pegan al bloque siguiente: nunca quedan solos al pie de página.
  show heading: it => {
    let sizes = (1.75em, 1.4em, 1.18em)
    let above = (1.5em, 1.25em, 1em)
    // Los títulos nunca se justifican ni se dividen con guiones.
    set par(justify: false)
    block(sticky: true, above: above.at(it.level - 1, default: 1em), below: 0.6em,
      text(size: sizes.at(it.level - 1, default: 1em), weight: 600, hyphenate: false, it.body))
  }
  set table(stroke: none)
  // Las filas de tabla son atómicas: una fila nunca se parte entre páginas.
  set table.cell(breakable: false)
  set image(fit: "contain")
  body
}

// ---------------------------------------------------------------------------
// Elementos en línea
// ---------------------------------------------------------------------------

#let colored(name, body) = if name != none and name in fg { text(fill: fg.at(name), body) } else { body }
#let marked(name, body) = if name != none and name in bgc { highlight(fill: soft(bgc.at(name)), extent: 1pt, radius: 2pt, body) } else { body }

#let tag(name, color) = box(
  fill: soft(tagc.at(color, default: tagc.default)), inset: (x: 4.5pt, y: 2.2pt), outset: (y: 0.5pt), radius: 3pt, baseline: 0.15em,
  text(0.86em, fill: fg.default, name),
)
#let status(name, color) = box(
  fill: soft(tagc.at(color, default: tagc.default)), inset: (x: 5pt, y: 2.2pt), outset: (y: 0.5pt), radius: 7pt, baseline: 0.15em,
  text(0.86em, [#box(circle(radius: 2.4pt, fill: fg.at(color, default: muted)), baseline: -0.05em) #name]),
)
#let mention(body) = text(weight: 500, body)

// Ecuaciones: SVG de MathJax medidos en "ex" (1ex ≈ 0.442em en las fuentes TeX).
#let EX = 0.442em
#let eq-inline(id) = {
  let m = meta.math.at(id)
  if m.error { raw(m.tex) } else {
    box(baseline: -m.va * EX, image("/eq/" + id + ".svg", height: m.h * EX))
  }
}
#let eq-block(id) = {
  let m = meta.math.at(id)
  block(width: 100%, breakable: false, above: 1em, below: 1em,
    align(center, if m.error { raw(m.tex, block: true) } else { image("/eq/" + id + ".svg", height: m.h * EX) }))
}

// ---------------------------------------------------------------------------
// Bloques
// ---------------------------------------------------------------------------

#let para(body, color: none, bg: none) = {
  let c = bg-of(bg)
  if c == none { colored(color, body) } else {
    block(fill: c, inset: (x: 4pt, y: 3pt), radius: 3pt, width: 100%, colored(color, body))
  }
}

#let hd(level, body, color: none, bg: none) = {
  let c = bg-of(bg)
  let h = heading(level: level, colored(color, body))
  if c == none { h } else { block(fill: c, inset: (x: 4pt, y: 2pt), radius: 3pt, width: 100%, sticky: true, h) }
}

#let nested(children) = if children != none { block(above: 0.55em, below: 0em, pad(left: 1.45em, children)) }

#let marker-row(marker, body, children, struck: false) = block(above: 0.55em, below: 0.55em, {
  grid(columns: (1.15em, 1fr), column-gutter: 0.45em,
    align(center, marker),
    if struck { text(fill: muted, strike(stroke: 0.5pt + muted, body)) } else { body })
  nested(children)
})

#let todo(checked, body, children: none) = marker-row(
  box(baseline: 0.12em, rect(width: 0.82em, height: 0.82em, radius: 1.5pt,
    stroke: if checked { none } else { 0.8pt + muted }, fill: if checked { fg.blue } else { none },
    if checked { align(center + horizon, text(0.62em, fill: white, weight: 700, "✓")) })),
  body, children, struck: checked,
)

#let toggle(body, children: none) = marker-row(text(0.78em, fill: muted, "▼"), body, children)

#let quote-block(body) = block(
  stroke: (left: 2.5pt + fg.default), inset: (left: 12pt, y: 3pt), width: 100%, breakable: true, above: 0.9em, below: 0.9em,
  text(size: 1.06em, body),
)

#let callout(icon, body, bg: "gray", breakable: false) = block(
  fill: bg-of(if bg == none { "gray" } else { bg }), stroke: if ink or not cfg.backgrounds { 0.6pt + rule } else { none },
  inset: (x: 12pt, y: 11pt), radius: 4pt, width: 100%, breakable: breakable, above: 1em, below: 1em,
  grid(columns: (auto, 1fr), column-gutter: 9pt, text(1.15em, icon), body),
)

#let code-block(src, lang: none, label: none) = block(
  fill: if ink { none } else { rgb("#f7f6f3") }, stroke: if ink { 0.6pt + rule } else { none },
  inset: (x: 12pt, y: 10pt), radius: 4pt, width: 100%, breakable: true, above: 1em, below: 1em,
  {
    if lang != none { place(top + right, dx: 4pt, dy: -4pt, text(6.5pt, fill: muted, if label != none { label } else { upper(lang) })) }
    // Pseudocódigo: gramática propia (la carga el worker desde src/code/pseudocode.ts).
    raw(src, lang: lang, block: true, syntaxes: "/pseudocode.sublime-syntax")
  },
)

#let divider() = block(above: 1em, below: 1em, line(length: 100%, stroke: 0.6pt + rule))

// Imagen: se reduce para caber en el ancho útil y en `maxh` de alto, sin deformarse.
#let img(path, width: none, maxh: 500pt) = block(breakable: false, width: 100%, above: 1em, below: 1em, layout(size => {
  let natural = measure(image(path))
  let w = if width != none { calc.min(width, size.width) } else { calc.min(natural.width, size.width) }
  let h = if natural.width > 0pt { w * (natural.height / natural.width) } else { 0pt }
  if h > maxh { w = w * (maxh / h) }
  align(center, image(path, width: w))
}))

#let missing-image(src) = block(
  stroke: (paint: rule, dash: "dashed"), inset: 12pt, radius: 4pt, width: 100%, breakable: false,
  text(fill: muted, size: 0.9em, [🖼 Imagen no disponible: #src]),
)

// Imagen resuelta por el cliente (meta.images): ruta en el sistema de archivos virtual o error.
#let img-asset(id, width: none) = {
  let m = meta.images.at(id)
  if m.ok { img(m.path, width: width, maxh: cfg.maxh * 1pt) } else { missing-image(m.src) }
}

#let bookmark(url, label) = block(
  stroke: 0.6pt + rule, inset: (x: 12pt, y: 10pt), radius: 4pt, width: 100%, breakable: false, above: 0.9em, below: 0.9em,
  link(url)[#text(weight: 500, label) \ #text(0.85em, fill: muted, url)],
)

#let page-link(body) = block(above: 0.6em, below: 0.6em, text(weight: 500, body))

#let toc() = block(above: 1em, below: 1em, outline(title: none, depth: 3, indent: 1.2em))

// Cabecera de página: portada, icono, título y propiedades de la fila.
#let page-title(title, icon: none, cover: none, cover-image: none, props: (), outlined: false) = {
  let below = if icon != none { -20pt } else { 18pt }
  if cover-image != none and meta.images.at(cover-image).ok {
    block(width: 100%, height: 96pt, radius: 4pt, clip: true, below: below,
      image(meta.images.at(cover-image).path, width: 100%, height: 96pt, fit: "cover"))
  } else if cover != none {
    block(width: 100%, height: 96pt, radius: 4pt, clip: true, fill: cover, below: below, [])
  }
  // Capítulos (subpáginas): entrada invisible en el índice y en los marcadores del PDF.
  if outlined { place(hide(heading(level: 1, title))) }
  // Los emojis de color bajan algo por debajo de la línea base: la caja llega hasta el descendente.
  if icon != none { block(above: 0pt, below: 8pt, pad(left: 4pt, text(36pt, top-edge: "ascender", bottom-edge: "descender", icon))) }
  block(below: 0.9em, { set par(justify: false); text(2.15em, weight: 700, hyphenate: false, title) })
  if props.len() > 0 {
    block(below: 0.8em, grid(columns: (auto, 1fr), column-gutter: 14pt, row-gutter: 7pt,
      ..props.map(p => (text(fill: muted, size: 0.92em, p.at(0)), p.at(1))).flatten()))
  }
  block(above: 0.4em, below: 1.2em, line(length: 100%, stroke: 0.6pt + rule))
}

// Tabla de base de datos. `cols` son anchos relativos (fr); `size` la escala del texto.
// `cols`: anchos ya calculados (auto para columnas cortas, fr para las de texto).
#let db-table(header, rows, cols: none, aligns: none, size: 1, footer: none) = {
  set text(size: size * 1em, hyphenate: false)
  // En una celda la justificación solo abre huecos: alineación natural.
  set par(justify: false)
  block(width: 100%, breakable: true, above: 0.8em, below: 1em, table(
    columns: if cols == none { header.len() } else { cols },
    align: if aligns == none { left + top } else { (x, y) => aligns.at(x) + top },
    inset: (x: 6pt, y: 5.5pt),
    fill: (x, y) => if y == 0 and not ink { rgb("#f7f6f3") },
    stroke: (x, y) => (bottom: 0.5pt + rule, top: if y == 0 { 0.5pt + rule }),
    table.header(..header.map(h => text(fill: muted, weight: 500, size: 0.92em, h))),
    ..rows.flatten(),
    ..if footer != none { (table.footer(repeat: false, ..footer.map(f => text(fill: muted, size: 0.88em, f))),) } else { () },
  ))
}

#let db-title(icon, title, count) = block(sticky: true, above: 1.2em, below: 0.4em,
  text(weight: 600, size: 1.08em, [#if icon != none [#icon ] #title #h(4pt) #text(0.8em, weight: 400, fill: muted, count)]))

#let db-group(label, count) = block(sticky: true, above: 0.9em, below: 0.3em, [#label #h(3pt) #text(0.85em, fill: muted, count)])

// Fichas: para bases de datos con demasiadas columnas para cualquier ancho de página.
#let db-cards(cards, columns: 1) = block(width: 100%, above: 0.8em, below: 1em, {
  set par(justify: false)
  let card-box(card) = block(stroke: 0.6pt + rule, inset: (x: 11pt, y: 9pt), radius: 4pt, width: 100%, breakable: false, {
      text(weight: 600, card.title)
      if card.props.len() > 0 {
        v(4pt)
        set text(0.9em)
        grid(columns: (auto, 1fr), column-gutter: 12pt, row-gutter: 5pt,
          ..card.props.map(p => (text(fill: muted, p.at(0)), p.at(1))).flatten())
      }
    })
  // En dos columnas cuando hay ancho: las fichas no desperdician media página.
  grid(columns: (1fr,) * columns, column-gutter: 8pt, row-gutter: 8pt, ..cards.map(card-box))
})

// Hoja de cálculo: rejilla fina, cabecera repetida si la primera fila es encabezado.
#let sheet-table(cols, cells, header: false, ncols: 1, size: 1) = {
  set text(size: size * 1em, hyphenate: false)
  set par(justify: false)
  block(width: 100%, breakable: true, above: 0.8em, below: 1em, table(
    columns: cols,
    inset: (x: 6pt, y: 4.5pt),
    stroke: 0.5pt + rule,
    fill: (x, y) => if header and y == 0 and not ink { rgb("#f7f6f3") },
    ..if header { (table.header(..cells.slice(0, ncols)),) } else { () },
    ..if header { cells.slice(ncols) } else { cells },
  ))
}

#let chart-block(title, id) = block(width: 100%, breakable: false, above: 1em, below: 1.2em, {
  if title != none { block(below: 0.5em, sticky: true, text(weight: 600, size: 0.95em, title)) }
  let m = meta.images.at(id)
  if m.ok { image(m.path, width: 100%) } else { missing-image("gráfico") }
})

// Figura vectorial a su tamaño natural (sin pasar del ancho disponible), centrada.
#let svg-figure(id, natural) = block(width: 100%, breakable: false, above: 1em, below: 1.2em, layout(size => {
  let m = meta.images.at(id)
  if m.ok { align(center, image(m.path, width: calc.min(natural, size.width))) } else { missing-image("figura") }
}))

// Columnas de bloques: anchos proporcionales; en un PDF estrecho se apilan como en el móvil.
// Una fila que cabe en una página no se parte: si no entra en lo que queda, pasa entera a la
// siguiente (como una imagen). Solo una fila más alta que una página se reparte entre varias.
#let columns-block(ratios, cells) = layout(size => {
  if size.width < 300pt or ratios.len() * 110pt > size.width {
    block(width: 100%, above: 0.8em, below: 0.8em, stack(spacing: 1em, ..cells))
  } else {
    let row = grid(columns: ratios.map(r => r * 1fr), column-gutter: 1.6em, ..cells.map(c => block(width: 100%, c)))
    let h = measure(block(width: size.width, row)).height
    block(width: 100%, above: 0.8em, below: 0.8em, breakable: h > cfg.usable-h * 1pt, row)
  }
})

#let chapter-break() = pagebreak(weak: true)
