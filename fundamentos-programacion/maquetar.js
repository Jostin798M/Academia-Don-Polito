// Organiza la página de inicio con los bloques de Bloques (columnas, avisos y desplegable).
// Markdown no tiene esos bloques: la fuente sigue siendo lineal y aquí se reordena tras importarla.
// Se inyecta en el navegador desde servidor.mjs. Si falta una sección, avisa y deja la página tal cual.
async function maquetarInicio(A, inicio, subpaginas) {
  const { createColumns } = window.__bloques.columns;
  const hijos = () => inicio().content.map((id) => A.getBlock(id)).filter((b) => b?.alive);
  const texto = (b) => (b.properties.title ?? []).map((s) => s[0]).join("");
  const esTitulo = (b) => ["header", "sub_header", "sub_sub_header"].includes(b.type);

  const seccion = (nombre) => {
    const lista = hijos();
    const i = lista.findIndex((b) => esTitulo(b) && texto(b) === nombre);
    if (i < 0) throw new Error("Falta la sección: " + nombre);
    const resto = lista.slice(i + 1);
    const fin = resto.findIndex((b) => esTitulo(b) || b.type === "page");
    return { titulo: lista[i], cuerpo: fin < 0 ? resto : resto.slice(0, fin) };
  };
  const parrafo = (inicioTexto) => {
    const b = hijos().find((x) => x.type === "text" && texto(x).startsWith(inicioTexto));
    if (!b) throw new Error("Falta el párrafo: " + inicioTexto);
    return b;
  };
  const pagina = (titulo) => {
    const p = subpaginas.find((x) => A.pageTitle(A.getBlock(x.id)) === titulo);
    if (!p) throw new Error("Falta la página: " + titulo);
    return p;
  };

  // Se reúne todo antes de mover nada.
  const mapa = seccion("Mapa del curso");
  const docs = seccion("Documentos y recursos");
  const reglas = seccion("Reglas de estilo del curso");
  const revisar = seccion("Para revisar antes de dictar");
  const recursos = seccion("Recursos por añadir");
  const fuentes = parrafo("Fuentes:");
  const numeracion = parrafo("Numeración:");
  const explicacion = parrafo("Cada tema es una página");
  const aviso = hijos().find((b) => b.type === "quote");
  const separador = hijos().find((b) => b.type === "divider");
  if (!aviso) throw new Error("Falta el aviso inicial");

  const detalle = (b) => {
    const t = texto(b);
    const d = t.slice(t.indexOf(":") + 1).trim();
    return d.charAt(0).toUpperCase() + d.slice(1);
  };
  const unidades = mapa.cuerpo.filter((b) => b.type === "numbered_list");
  const datosUnidades = unidades.map(detalle);
  const documentos = docs.cuerpo.filter((b) => b.type === "bulleted_list");
  const datosDocs = documentos.map(detalle);
  const nombresUnidades = unidades.map((b) => texto(b).split(" — ")[0]);
  if (unidades.length !== 16 || documentos.length !== 4) throw new Error("Mapa o documentos con otro tamaño");

  const gris = { block_color: "gray" };
  const fila = (despuesDe) => {
    const primero = createColumns(2, despuesDe);
    const columna = A.getBlock(primero).parent_id;
    const [a, b] = A.getBlock(A.getBlock(columna).parent_id).content;
    return { a, b, relleno: A.getBlock(a).content.concat(A.getBlock(b).content), lista: A.getBlock(columna).parent_id };
  };
  const mover = (col, ...bloques) => bloques.forEach((b) => A.moveBlock(b.id, col, "inside"));
  const nuevo = (col, tipo, t, format = {}) => A.insertInside(col, tipo, { properties: { title: [[t]] }, format });
  const tarjeta = (col, p, t) => {
    A.moveBlock(p.id, col, "inside");
    nuevo(col, "text", t, gris);
  };

  // Aviso a todo el ancho y fila 1: unidades | documentos.
  const destacado = A.insertAfter(aviso.id, "callout", { properties: { title: aviso.properties.title }, format: { callout_icon: "💡", block_color: "blue_background" } });
  const f1 = fila(destacado.id);
  mover(f1.a, mapa.titulo);
  A.setTitle(mapa.titulo.id, [["Temas"]]);
  const suma = (patron) => unidades.reduce((n, b) => n + Number(texto(b).match(patron)[1]), 0);
  nuevo(f1.a, "text", `16 temas, ${suma(/(\d+) apartados/)} apartados y ${suma(/(\d+) ejercicios/)} ejercicios.`, gris);
  let parcialActual = "";
  unidades.forEach((b, i) => {
    const parcial = texto(b).split(" — ")[1].split(":")[0];
    if (parcial !== parcialActual) {
      nuevo(f1.a, "sub_sub_header", parcial);
      parcialActual = parcial;
    }
    A.moveBlock(pagina(nombresUnidades[i]).id, f1.a, "inside");
  });
  A.moveBlock(pagina("Banco de ejercicios").id, f1.a, "inside");

  mover(f1.b, docs.titulo);
  A.setTitle(docs.titulo.id, [["Documentos"]]);
  tarjeta(f1.b, pagina("Sílabo y programa"), datosDocs[0]);
  tarjeta(f1.b, pagina("Exámenes y recursos desde 2023"), datosDocs[1]);
  tarjeta(f1.b, pagina("Ayudantías"), datosDocs[2]);
  tarjeta(f1.b, pagina("PyWeekend"), datosDocs[3]);

  // Fila 2: reglas | recursos y fuentes.
  const f2 = fila(f1.lista);
  mover(f2.a, reglas.titulo, ...reglas.cuerpo);
  mover(f2.b, recursos.titulo, ...recursos.cuerpo);
  nuevo(f2.b, "sub_sub_header", "Sobre las fuentes");
  mover(f2.b, fuentes, numeracion);

  // Abajo, a todo el ancho: lo que hay que confirmar, plegado.
  const puntos = revisar.cuerpo.filter((b) => b.type === "to_do");
  const plegable = A.insertAfter(f2.lista, "toggle", { properties: { title: [[`${puntos.length} puntos por confirmar con la coordinación`, [["b"]]]] }, format: { toggle_open: false } });
  A.moveBlock(revisar.titulo.id, plegable.id, "before");
  puntos.forEach((b) => A.moveBlock(b.id, plegable.id, "inside"));

  // Limpieza: lo que ya se muestra de otra forma y los bloques vacíos de relleno.
  A.deleteBlocks([
    ...f1.relleno, ...f2.relleno, ...unidades.map((b) => b.id), ...documentos.map((b) => b.id),
    ...revisar.cuerpo.filter((b) => b.type !== "to_do").map((b) => b.id),
    explicacion.id, aviso.id, ...(separador ? [separador.id] : []),
  ]);
}
