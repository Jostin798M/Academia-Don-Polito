// Prueba de punta a punta de los cursos: tablero, secciones, módulos, apuntes protegidos y apuntes privados.
// Requiere el servidor de la materia. Uso: node scripts/e2e-cursos.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { entrarComo, abrirCursoEnBarra, leerEstado, prepararProfesor } from "./e2e-ayuda-sesion.mjs";
import { mkdirSync } from "node:fs";

const URL = process.argv[2] ?? "http://localhost:5180/";
const OUT = process.argv[3] ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 950 } });
await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && errors.push(m.text()));
page.on("dialog", (d) => d.accept());
const ANA = "ana.demo@example.com";
const verComo = (v) => entrarComo(page, v);
const seccion = async (n) => {
  await abrirCursoEnBarra(page);
  await page.click(`.sb-curso-seccion:has-text('${n}')`);
  await page.waitForSelector(`.cu-cab h1:has-text('${n}')`);
};

try {
  await page.goto(URL);
  await prepararProfesor(page);
  await page.waitForTimeout(1500);
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.waitForSelector(".tb");
  await page.evaluate(() => window.__bloques.cargarDemo());
  await page.waitForSelector(".tb-tarjeta");

  // --- Tablero del profesor ---
  const secciones = await page.locator(".tb-titulo").allInnerTexts();
  check("el tablero separa cursos activos y cerrados", secciones.join().toLowerCase() === "cursos activos,cursos cerrados", secciones.join(", "));
  check("hay una tarjeta en cada sección", (await page.locator(".tb-tarjetas:not(.cerrados) .tb-tarjeta").count()) === 1 && (await page.locator(".tb-tarjetas.cerrados .tb-tarjeta").count()) === 1);
  await page.screenshot({ path: `${OUT}/tablero-profesor.png` });

  // Crear un curso copiando el contenido de otro.
  await page.click("button:has-text('Nuevo curso')");
  await page.fill(".hoja input[aria-label='Paralelo']", "Paralelo 2");
  await page.fill(".hoja input[aria-label='Periodo']", "2027");
  await page.selectOption(".hoja select", "demo-a");
  await page.click(".hoja-rgb");
  await page.fill("#color-hex", "#E11D48");
  await page.click("button:has-text('Crear curso')");
  await page.waitForSelector(".cu-cab");
  const curso2 = (await leerEstado(page)).datos.paralelos.find((p) => p.nombre === "Paralelo 2");
  check("copiar conserva módulos y no copia estudiantes", curso2.modulos.length === 3 && curso2.estudiantes.length === 0 && curso2.modulos.every((m) => !m.publicado), `${curso2.modulos.length} módulos`);
  check("el curso guarda el color propio", curso2.color === "#e11d48", curso2.color);
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.waitForSelector(".tb-tarjeta");
  check("la tarjeta usa el color propio", (await page.locator(".tb-tarjeta:has-text('Paralelo 2') .tb-banda").evaluate((e) => getComputedStyle(e).backgroundColor)) === "rgb(225, 29, 72)");
  await page.screenshot({ path: `${OUT}/tablero-color-propio.png` });
  const tarjeta2 = page.locator(".tb-tarjeta", { hasText: "Paralelo 2" });
  await tarjeta2.locator("button:has-text('Cerrar curso')").click();
  await page.waitForSelector(".tb-tarjetas.cerrados .tb-tarjeta:has-text('Paralelo 2')");
  check("cerrar un curso lo pasa a cerrados", (await page.locator(".tb-tarjetas:not(.cerrados) .tb-tarjeta").count()) === 1);
  await page.locator(".tb-tarjeta", { hasText: "Paralelo 2" }).locator("button:has-text('Reabrir')").click();
  await page.waitForSelector(".tb-tarjetas:not(.cerrados) .tb-tarjeta:has-text('Paralelo 2')");
  await page.locator(".tb-tarjeta", { hasText: "Paralelo 2" }).locator("button:has-text('Cerrar curso')").click();
  await page.waitForSelector(".tb-tarjetas.cerrados .tb-tarjeta:has-text('Paralelo 2')");

  // --- Secciones del profesor ---
  await page.locator(".tb-tarjeta", { hasText: "Paralelo demo A" }).locator(".tb-abrir").click();
  await page.waitForSelector(".cu-cab");
  const barra = await page.locator(".sb-curso-seccion").allInnerTexts();
  const esperadas = ["Inicio", "Anuncios", "Módulos", "Tareas", "Exámenes", "Ejercicios", "Recursos", "Clases virtuales", "Calificaciones", "Estudiantes"];
  check("el curso muestra sus secciones bajo Mi espacio", esperadas.every((s) => barra.map((x) => x.toLowerCase()).includes(s.toLowerCase())), barra.join(", "));

  await seccion("Anuncios");
  await page.click("button:has-text('Nuevo anuncio')");
  await page.fill(".pf-form label:has-text('Título') input", "Cambio de horario");
  await page.fill(".pf-form textarea", "La clase del martes empieza a las 19:00.");
  await page.click("button:has-text('Publicar anuncio')");
  await page.waitForSelector(".cu-tarjeta h3:has-text('Cambio de horario')");

  await seccion("Clases virtuales");
  await page.click("button:has-text('Nueva clase virtual')");
  await page.fill(".pf-form label:has-text('Título') input", "Tutoría");
  await page.fill(".pf-form label:has-text('Enlace') input", "javascript:alert(1)");
  await page.click(".pf-form button:has-text('Agregar')");
  check("rechaza un enlace que no es web", (await page.locator(".pf-form [role=alert]").innerText()).includes("https"));
  await page.fill(".pf-form label:has-text('Enlace') input", "https://example.com/tutoria");
  await page.click(".pf-form button:has-text('Agregar')");
  await page.waitForSelector(".cu-tarjeta:has-text('Tutoría') a");
  check("el enlace de clase abre en otra pestaña", (await page.locator(".cu-tarjeta:has-text('Tutoría') a").getAttribute("target")) === "_blank");

  await seccion("Módulos");
  check("el profesor ve los módulos ocultos", (await page.locator(".cu-modulo").count()) === 3);
  await page.screenshot({ path: `${OUT}/modulos-profesor.png`, fullPage: true });
  // Editar un módulo.
  const moduloUno = page.locator(".cu-modulo", { hasText: "Unidad 1" }).first();
  await moduloUno.locator("button:has-text('Editar')").click();
  await page.waitForSelector(".em-items");
  await page.fill(".hoja label:has-text('Título') > input", "Unidad 1: Semana de inicio");
  await page.locator(".em-items textarea").first().fill("Texto corregido por el profesor.");
  await page.locator(".em-items li").nth(2).locator("input").first().fill("Ejercicio de la semana");
  await page.waitForTimeout(280);
  await page.screenshot({ path: `${OUT}/editar-modulo.png` });
  await page.click(".hoja-pie button:has-text('Guardar cambios')");
  await page.waitForSelector(".cu-modulo h2:has-text('Unidad 1: Semana de inicio')");
  const editado = (await leerEstado(page)).datos.paralelos.find((p) => p.id === "demo-a").modulos[0];
  check("editar cambia el título y el contenido del módulo", editado.titulo.includes("Semana de inicio") && editado.items[0].texto.includes("corregido") && editado.items[2].titulo === "Ejercicio de la semana");
  check("editar conserva el apunte referenciado", !!editado.items[1].paginaId);
  // Cambiar el apunte al que lleva un elemento.
  await page.locator(".cu-modulo").nth(1).locator("button:has-text('Editar')").click();
  await page.waitForSelector(".em-items");
  const selectorApunte = page.locator(".em-items select[aria-label^='Cambiar apunte']").first();
  const antesApunte = await selectorApunte.inputValue();
  const destino = await selectorApunte.locator("option", { hasText: "Unidad 4" }).first().getAttribute("value");
  await selectorApunte.selectOption(destino);
  await page.click(".hoja-pie button:has-text('Guardar cambios')");
  await page.waitForSelector(".hoja", { state: "detached" });
  await page.waitForTimeout(600);
  const cambiado = (await leerEstado(page)).datos.paralelos.find((p) => p.id === "demo-a").modulos[1].items.find((i) => i.tipo === "apunte");
  check("se puede cambiar el apunte de un módulo", cambiado.paginaId === destino && cambiado.paginaId !== antesApunte && cambiado.titulo.includes("Unidad 4"), cambiado.titulo);
  check("el apunte nuevo se sube para los estudiantes", !!(await leerEstado(page)).apuntes[destino]);
  const moduloOculto = page.locator(".cu-modulo", { hasText: "Unidad 3" });
  await moduloOculto.locator("button:has-text('Agregar contenido')").click();
  await page.click(".hoja-tipos button:has-text('Apunte')");
  const opcionesApunte = await page.locator(".hoja select[aria-label='Elegir apunte'] option").allInnerTexts();
  check("un módulo puede referenciar apuntes del profesor", opcionesApunte.some((o) => o.includes("Unidad 3")), `${opcionesApunte.length - 1} apuntes`);
  await page.click(".hoja-pie button:has-text('Cancelar')");
  await page.waitForSelector(".hoja", { state: "detached" });

  // --- Estudiante: su propio tablero y apuntes privados ---
  await verComo(ANA);
  await page.waitForSelector(".tb-tarjeta");
  await page.screenshot({ path: `${OUT}/tablero-estudiante.png` });
  check("el estudiante no puede crear cursos ni cerrar", (await page.locator("button:has-text('Nuevo curso')").count()) === 0 && (await page.locator("button:has-text('Cerrar curso')").count()) === 0);
  check("el estudiante ve solo sus cursos", (await page.locator(".tb-tarjeta").count()) === 2 && (await page.locator(".tb-tarjeta:has-text('Paralelo 2')").count()) === 0);
  const apuntes = await page.locator(".sb-section .sb-title").allInnerTexts();
  check("no ve los apuntes privados del profesor", !apuntes.some((t) => t.includes("Unidad 1") || t.includes("Primeros pasos")), apuntes.join(", ") || "sin apuntes");
  check("su sección se llama Mis apuntes", (await page.locator(".sb-heading:has-text('Mis apuntes')").count()) === 1);

  const idProfesor = await page.evaluate(() => {
    const A = window.__bloques.actions;
    const buscar = (ids) => { for (const id of ids) { const b = A.getBlock(id); if (A.pageTitle(b).startsWith("Unidad 1")) return id; const r = buscar(A.childPages(id).map((h) => h.id)); if (r) return r; } return null; };
    return buscar(A.getSpace().pages);
  });
  await page.evaluate((id) => { location.hash = `#/p/${id}`; }, idProfesor);
  await page.waitForTimeout(400);
  check("no abre un apunte ajeno con su dirección directa", (await page.locator(".page-title").count()) === 0 && (await page.locator(".nf-codigo").count()) === 1);
  await page.click(".nf button:has-text('Ir a mis cursos')");
  await page.waitForSelector(".tb");

  await page.click(".sb-row:has-text('Añadir un apunte')");
  await page.waitForFunction(() => document.activeElement?.classList.contains("page-title"));
  await page.keyboard.type("Mis notas de Ana", { delay: 5 });
  await page.keyboard.press("Enter");
  await page.keyboard.type("Texto privado", { delay: 5 });
  await page.waitForTimeout(400);
  check("puede escribir apuntes propios", (await page.locator(".sb-title:has-text('Mis notas de Ana')").count()) === 1);

  // Módulos del estudiante.
  await page.click(".sb-curso-nombre:has-text('Fundamentos')").catch(() => {});
  await page.waitForSelector(".sb-curso-seccion", { state: "attached" }).catch(() => {});
  if (!(await page.locator(".sb-curso-seccion").count())) await page.click(".sb-curso-nombre");
  await seccion("Módulos");
  const titulos = await page.locator(".cu-modulo h2").allInnerTexts();
  check("solo ve los módulos publicados", titulos.length === 2 && !titulos.some((t) => t.includes("Unidad 3")), titulos.join(" | "));
  await page.screenshot({ path: `${OUT}/modulos-estudiante.png` });
  check("no tiene controles de edición", (await page.locator(".cu-agregar, .cu-modulo button:has-text('Quitar')").count()) === 0);

  // --- Apunte protegido ---
  await page.locator(".cu-modulo").first().locator(".cu-enlace:has-text('Apunte')").click();
  await page.waitForSelector(".protegido .py-cell");
  const texto = await page.locator(".protegido .page-content").innerText();
  check("el apunte del profesor se muestra al estudiante", texto.includes("Variables en Python"));
  check("no es editable", (await page.locator(".protegido [contenteditable=true]").count()) === 0 && (await page.locator(".protegido .block-gutter").count()) === 0);
  check("sin selección de texto", (await page.locator(".protegido").evaluate((e) => getComputedStyle(e).userSelect)) === "none");
  const prevenido = await page.locator(".protegido .page-content").evaluate((e) =>
    ["copy", "cut", "contextmenu", "dragstart", "selectstart"].map((t) => {
      const ev = new Event(t, { bubbles: true, cancelable: true });
      e.dispatchEvent(ev);
      return ev.defaultPrevented;
    }),
  );
  check("bloquea copiar, cortar, clic derecho, arrastrar y seleccionar", prevenido.every(Boolean), prevenido.join());
  const teclas = await page.evaluate(() =>
    ["c", "p", "s", "a"].map((key) => {
      const ev = new KeyboardEvent("keydown", { key, ctrlKey: true, bubbles: true, cancelable: true });
      document.dispatchEvent(ev);
      return ev.defaultPrevented;
    }),
  );
  check("bloquea Ctrl+C, Ctrl+P, Ctrl+S y Ctrl+A", teclas.every(Boolean), teclas.join());
  const agua = await page.locator(".ap-agua").evaluate((e) => decodeURIComponent(getComputedStyle(e).backgroundImage));
  check("la marca de agua identifica a quien lee", agua.includes(ANA));
  check("sin botón de copiar código", !(await page.locator(".protegido .b-code-bar").first().isVisible()));
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(100);
  check("se oculta cuando la ventana pierde el foco", (await page.locator(".protegido.oculto").count()) === 1 && (await page.locator(".ap-velo").count()) === 1);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.waitForTimeout(100);
  await page.emulateMedia({ media: "print" });
  check("no se imprime", !(await page.locator(".protegido").isVisible()));
  await page.emulateMedia({ media: "screen" });
  const celda = page.locator(".protegido .b-code:has(.py-cell)").first();
  await celda.locator("button:has-text('▶ Ejecutar')").click();
  await celda.locator(".py-salida").waitFor({ timeout: 60000 });
  check("puede ejecutar el código del apunte", (await celda.locator(".py-salida").innerText()).includes("Ana <class 'str'>"));
  await page.screenshot({ path: `${OUT}/apunte-protegido.png` });

  // Un módulo oculto no se abre con su dirección.
  await page.evaluate(() => { location.hash = "#/curso/demo-a/modulos/demo-m3-a"; });
  await page.waitForTimeout(400);
  check("no abre un apunte de un módulo oculto", (await page.locator(".protegido").count()) === 0 && (await page.locator("text=Esta página no existe").count()) === 1);
  await page.evaluate(() => { location.hash = "#/curso/demo-a/modulos"; });
  await page.waitForSelector(".cu-modulo");
  await page.waitForTimeout(100);
  check("al salir del apunte se puede editar lo propio", await page.evaluate(() => !document.querySelector(".protegido")));

  await seccion("Anuncios");
  check("ve el anuncio", (await page.locator(".cu-tarjeta h3:has-text('Cambio de horario')").count()) === 1 && (await page.locator("button:has-text('Publicar anuncio'), button:has-text('Eliminar')").count()) === 0);
  await seccion("Clases virtuales");
  check("ve el enlace de clase", (await page.locator(".cu-tarjeta:has-text('Tutoría') a").count()) === 1 && (await page.locator(".pf-form").count()) === 0);
  await seccion("Recursos");
  check("ve recursos y PDF, sin las soluciones", (await page.locator("a.pr-item").count()) === 10 && (await page.locator("a:has-text('Tutorial oficial')").count()) === 1 && !(await page.locator(".pr-pagina").innerText()).includes("Soluciones"));
  await seccion("Ejercicios");
  check("ve solo las unidades publicadas", (await page.locator(".pr-unidad h2").allInnerTexts()).every((t) => t.includes("Unidad 1") || t.includes("Unidad 2")));
  await seccion("Calificaciones");
  check("ve sus notas", (await page.locator(".pf-tabla tbody").innerText()).includes("Tarea 1"));
  await page.screenshot({ path: `${OUT}/notas-estudiante.png` });
  check("no ve la sección Estudiantes", (await page.locator(".sb-curso-seccion:has-text('Estudiantes')").count()) === 0);

  // El profesor no ve los apuntes de Ana.
  await verComo("profesor");
  await page.waitForSelector(".tb-tarjeta");
  check("los apuntes de Ana son privados", (await page.locator(".sb-title:has-text('Mis notas de Ana')").count()) === 0 && (await page.locator(".sb-title:has-text('Fundamentos')").count()) === 1);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n").slice(0,3).join(" "));
  await page.screenshot({ path: `${OUT}/cursos-error.png`, fullPage: true });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
