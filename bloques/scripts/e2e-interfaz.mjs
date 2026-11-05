// Prueba de la interfaz de la plataforma: barra lateral, desplegables, carga, exportación, teléfono y temas.
// Requiere el servidor de la materia con PRUEBAS=1. Uso: node scripts/e2e-interfaz.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { abrirCursoEnBarra, apiPruebas, prepararProfesor } from "./e2e-ayuda-sesion.mjs";

const URL = process.argv[2] ?? "http://localhost:5181/";
const OUT = process.argv[3] ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 860 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
const csp = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  const t = m.text();
  if (/Content Security Policy|Content-Security-Policy/i.test(t)) csp.push(t);
  if (m.type() === "error" && !/status of 4\d\d/.test(t)) errors.push(t);
});
page.on("dialog", (d) => d.accept());
const fondoBarra = (p = page) => p.locator(".sidebar").evaluate((e) => getComputedStyle(e).backgroundColor);
const crearCurso = async () => {
  await page.click("button:has-text('Nuevo curso')");
  await page.fill(".hoja input[aria-label='Paralelo']", "Paralelo 1");
  await page.fill(".hoja input[aria-label='Periodo']", "2026");
  await page.click("button:has-text('Crear curso')");
  await page.waitForSelector(".sb-curso-nombre");
};

try {
  await page.goto(URL);
  await prepararProfesor(page);
  await page.click(".ac-pagina", { timeout: 1 }).catch(() => {});
  await crearCurso();

  // Ventana de nuevo curso.
  await page.click(".sb-marca");
  await page.waitForSelector(".tb");
  await page.click("button:has-text('Nuevo curso')");
  await page.waitForSelector(".hoja");
  await page.waitForTimeout(320);
  await page.screenshot({ path: `${OUT}/ui-nuevo-curso.png` });
  const hojaCaja = await page.locator(".hoja").boundingBox();
  check("la ventana queda centrada", Math.abs(hojaCaja.x + hojaCaja.width / 2 - 650) < 2);
  check("es de cristal", (await page.locator(".hoja").evaluate((e) => getComputedStyle(e).backdropFilter)).includes("blur"));
  check("el foco entra en el primer campo pendiente", await page.evaluate(() => document.activeElement?.getAttribute("aria-label") === "Paralelo"));
  await page.fill(".hoja input[aria-label='Paralelo']", "Paralelo 9");
  check("muestra cómo quedará el curso", (await page.locator(".hoja-vista-texto").innerText()).includes("Paralelo 9"));
  check("sin datos no se puede crear", await page.locator(".hoja-pie button:has-text('Crear curso')").isDisabled());
  // Color: azules primero y, al lado, la rueda RGB propia.
  const banda = () => page.locator(".hoja-vista .tb-banda").evaluate((e) => getComputedStyle(e).backgroundColor);
  check("ofrece primero los azules", (await page.locator(".color-fila label").count()) === 8 && (await page.locator(".color-fila > *").last().getAttribute("class")).includes("hoja-rgb"));
  check("el círculo RGB muestra todo el espectro", (await page.locator(".hoja-rgb").evaluate((e) => getComputedStyle(e).backgroundImage)).includes("conic-gradient"));
  await page.click(".hoja-rgb");
  await page.waitForSelector(".color-rueda");
  check("no usa el selector de color del navegador", (await page.locator(".hoja input[type=color]").count()) === 0);
  await page.waitForTimeout(280);
  const rueda = await page.locator(".color-rueda").boundingBox();
  await page.mouse.click(rueda.x + rueda.width / 2, rueda.y + 6);
  check("tocar arriba de la rueda elige rojo", (await page.inputValue("#color-hex")).startsWith("#f") && (await banda()).startsWith("rgb(2"), await page.inputValue("#color-hex"));
  await page.screenshot({ path: `${OUT}/ui-color-rueda.png` });
  await page.mouse.move(rueda.x + rueda.width - 6, rueda.y + rueda.height / 2);
  await page.mouse.down();
  await page.mouse.move(rueda.x + rueda.width / 2, rueda.y + rueda.height - 6, { steps: 4 });
  await page.mouse.up();
  const trasArrastrar = await page.inputValue("#color-hex");
  check("arrastrar hasta abajo elige cian", /^#[0-3][0-9a-f][e-f][0-9a-f][e-f][0-9a-f]$/.test(trasArrastrar), trasArrastrar);
  const controles = await page.evaluate(() => {
    const caja = (q) => document.querySelector(q).getBoundingClientRect();
    const hex = document.querySelector("#color-hex");
    const brillo = document.querySelector(".color-brillo");
    return {
      brillo: caja(".color-brillo").width > 100 && caja(".color-brillo").height >= 10 && getComputedStyle(brillo).opacity === "1" && getComputedStyle(brillo).backgroundImage.includes("gradient"),
      codigo: caja("#color-hex").width > 60 && caja("#color-hex").height >= 30 && getComputedStyle(hex).opacity === "1",
      etiqueta: caja(".color-control label").height < 24 && caja(".color-control label").width > 30,
    };
  });
  check("el brillo y el código se ven completos", controles.brillo && controles.codigo && controles.etiqueta, JSON.stringify(controles));
  await page.locator(".color-rueda").focus();
  await page.keyboard.press("ArrowRight");
  check("la rueda funciona con teclado", (await page.inputValue("#color-hex")) !== trasArrastrar);
  await page.locator(".color-brillo").fill("40");
  check("el brillo oscurece el color", (await page.locator(".color-rueda-brillo").evaluate((e) => getComputedStyle(e).opacity)) === "0.6");
  await page.fill("#color-hex", "#E11D48");
  check("acepta un código escrito", (await banda()) === "rgb(225, 29, 72)");
  check("el color propio no queda teñido de azul", (await page.locator(".hoja-vista .tb-banda").evaluate((e) => getComputedStyle(e).backgroundImage)).includes("255, 255, 255"));
  check("ningún azul queda marcado", (await page.locator(".color-fila input:checked").count()) === 0 && (await page.locator(".hoja-rgb.elegido").count()) === 1);
  await page.fill("#color-hex", "url(x)");
  check("un código inválido no cambia el color", (await banda()) === "rgb(225, 29, 72)");
  await page.fill("#color-hex", "#ffe600");
  check("sobre un color claro el texto se vuelve oscuro", (await page.locator(".hoja-vista-texto").evaluate((e) => getComputedStyle(e).color)) === "rgb(10, 23, 48)");
  await page.keyboard.press("Enter");
  check("Enter en el código no crea el curso", (await page.locator(".hoja").count()) === 1);
  await page.locator(".color-fila label").nth(1).click();
  check("volver a un azul cierra la rueda", (await page.locator(".color-rueda").count()) === 0 && (await banda()) === "rgb(17, 84, 166)");
  await page.click(".hoja-cuerpo .sel-boton");
  await page.waitForSelector(".sel-lista");
  await page.keyboard.press("Escape");
  check("Escape cierra primero el desplegable", (await page.locator(".sel-lista").count()) === 0 && (await page.locator(".hoja").count()) === 1);
  await page.keyboard.press("Escape");
  await page.waitForSelector(".hoja", { state: "detached" });
  check("Escape cierra la ventana", true);
  await page.click("button:has-text('Nuevo curso')");
  await page.waitForSelector(".hoja");
  await page.mouse.click(20, 400);
  await page.waitForSelector(".hoja", { state: "detached" });
  check("tocar fuera cierra la ventana", true);

  // Barra lateral.
  await page.click(".sb-marca");
  await page.waitForSelector(".tb");
  await page.reload();
  await page.waitForSelector(".sb-curso-nombre");
  check("el curso viene plegado", (await page.locator(".sb-curso-nombre").getAttribute("aria-expanded")) === "false");
  await abrirCursoEnBarra(page);
  check("al desplegarlo aparecen sus secciones", await page.locator(".sb-curso-seccion:has-text('Módulos')").isVisible());
  check("sin indicador del motor de PDF", (await page.locator(".engine-status").count()) === 0);

  const claro = await fondoBarra();
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  await page.waitForTimeout(450);
  const oscuro = await fondoBarra();
  check("la barra cambia con el tema", claro !== oscuro, `${claro} / ${oscuro}`);
  const filtro = await page.locator(".sidebar").evaluate((e) => getComputedStyle(e).backdropFilter);
  check("la barra es de cristal", filtro.includes("blur"), filtro);
  await page.screenshot({ path: `${OUT}/ui-oscuro.png` });
  await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${OUT}/ui-claro.png` });

  const anchoAntes = await page.locator(".main").evaluate((e) => e.getBoundingClientRect().left);
  await page.click(".sb-cab .sb-btn");
  await page.waitForTimeout(450);
  const estado = await page.locator(".sidebar").evaluate((e) => ({ t: getComputedStyle(e).transform, v: getComputedStyle(e).visibility }));
  const anchoDespues = await page.locator(".main").evaluate((e) => e.getBoundingClientRect().left);
  check("la barra se desliza fuera y el contenido ocupa su sitio", estado.t !== "none" && estado.v === "hidden" && anchoDespues < anchoAntes, JSON.stringify(estado));
  await page.click(".barra-abrir");
  await page.waitForTimeout(450);
  check("vuelve a abrirse", (await page.locator(".sidebar").evaluate((e) => getComputedStyle(e).visibility)) === "visible");

  // Desplegable de cristal.
  await page.click(".sb-curso-seccion:has-text('Exámenes')");
  await page.click("button:has-text('Nuevo examen')").catch(() => {});
  const sel = page.locator(".sel").first();
  await sel.waitFor({ timeout: 8000 });
  check("el desplegable nativo no se ve", (await sel.locator("select").evaluate((e) => getComputedStyle(e).opacity)) === "0");
  const antes = await sel.locator(".sel-texto").innerText();
  await sel.locator(".sel-boton").click();
  await page.waitForSelector(".sel-lista");
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/ui-desplegable.png` });
  check("la lista abierta es de cristal", (await page.locator(".sel-lista").evaluate((e) => getComputedStyle(e).backdropFilter)).includes("blur"));
  const opciones = await page.locator(".sel-op").allInnerTexts();
  const otra = opciones.find((o) => o !== antes);
  await page.click(`.sel-op:has-text("${otra}")`);
  check("elegir una opción la aplica", (await sel.locator(".sel-texto").innerText()) === otra && (await page.locator(".sel-lista").count()) === 0, `${antes} → ${otra}`);
  await sel.locator(".sel-boton").focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForSelector(".sel-lista");
  await page.keyboard.press("Escape");
  check("funciona con teclado y Escape la cierra", (await page.locator(".sel-lista").count()) === 0);

  const barraScroll = await page.evaluate(() => getComputedStyle(document.querySelector(".main-scroll"), "::-webkit-scrollbar-thumb").borderRadius);
  check("los deslizadores tienen estilo propio", barraScroll === "999px", barraScroll);

  // Exportar a PDF, sin diálogo.
  await page.click(".sb-row:has-text('Añadir un apunte')");
  await page.waitForSelector(".page-title");
  await page.keyboard.type("Apunte de prueba");
  const descarga = page.waitForEvent("download", { timeout: 120000 });
  await page.locator(".topbar button[title*='Más'], .topbar .icon-only").last().click();
  await page.click(".menu-item:has-text('Exportar a PDF')");
  check("no abre el diálogo de exportación", (await page.locator(".pdf-dialog, .modal:has-text('Exportar')").count()) === 0);
  const d = await descarga;
  check("el PDF se descarga de una vez", d.suggestedFilename().endsWith(".pdf"), d.suggestedFilename());

  check("la política de seguridad no bloquea nada", csp.length === 0, csp.slice(0, 2).join(" | "));

  // Cambio de tema animado.
  await page.click(".sb-cuenta");
  const temaAntes = await page.evaluate(() => document.documentElement.dataset.theme ?? "");
  await page.click(".sb-cuenta-menu button:has-text('Cambiar a tema')");
  const animaTema = await page.waitForFunction(() => document.getAnimations().some((a) => a.effect?.pseudoElement?.includes("view-transition-new")), null, { polling: "raf", timeout: 2000 }).then(() => true, () => false);
  await page.waitForTimeout(230);
  await page.screenshot({ path: `${OUT}/ui-tema-transicion.png` });
  await page.waitForTimeout(700);
  check("el tema se abre en círculo", animaTema);
  check("el tema queda cambiado", (await page.evaluate(() => document.documentElement.dataset.theme)) !== temaAntes);
  await page.waitForFunction(() => !document.getAnimations().some((a) => a.effect?.pseudoElement?.includes("view-transition")));
  await page.click(".sb-cuenta");
  await page.click(".sb-cuenta-menu button:has-text('Cambiar a tema')");
  await page.waitForTimeout(700);

  // Salir y entrar con transición.
  await page.click(".sb-cuenta");
  await page.click(".sb-cuenta-menu button:has-text('Cerrar sesión')");
  await page.waitForSelector(".sesion-transicion:has-text('Hasta pronto, Profesor')");
  check("salir borra la sesión al instante", (await page.request.get(new globalThis.URL("/api/sesion", page.url()).href).then((r) => r.json())).sesion === null);
  await page.waitForTimeout(280);
  await page.screenshot({ path: `${OUT}/ui-salir.png` });
  await page.waitForSelector(".ac-pagina");
  await page.waitForSelector(".sesion-transicion", { state: "detached" });
  check("la despedida termina en la entrada", (await page.evaluate(() => location.hash)) === "#/entrar");
  await page.waitForFunction(() => !document.documentElement.dataset.sesion);
  await page.locator(".ac-campo:has(> span:text-is('Correo')) input").fill("profesor@example.com");
  await page.locator(".ac-campo:has(> span:text-is('Contraseña')) input").fill("mala-clave-1");
  await page.click(".ac-enviar");
  await page.waitForSelector(".ac-error");
  check("una contraseña mala no muestra la bienvenida", (await page.locator(".sesion-transicion").count()) === 0);
  await page.locator(".ac-campo:has(> span:text-is('Contraseña')) input").fill("demo1234");
  await page.click(".ac-enviar");
  await page.waitForSelector(".sesion-transicion:has-text('Hola, Profesor')");
  await page.waitForTimeout(280);
  await page.screenshot({ path: `${OUT}/ui-entrar.png` });
  await page.waitForSelector(".tb");
  await page.waitForSelector(".sesion-transicion", { state: "detached" });
  check("la bienvenida termina en el tablero", await page.locator(".sidebar").isVisible());

  // Quien pide menos movimiento no ve la transición.
  const quieto = await browser.newContext({ viewport: { width: 1300, height: 860 }, reducedMotion: "reduce" });
  const pq = await quieto.newPage();
  await pq.goto(URL);
  await pq.waitForSelector(".ac-pagina");
  await pq.evaluate(() => {
    window.__vio = false;
    new MutationObserver(() => { if (document.querySelector(".sesion-transicion")) window.__vio = true; }).observe(document.body, { childList: true, subtree: true });
  });
  await pq.locator(".ac-campo:has(> span:text-is('Correo')) input").fill("profesor@example.com");
  await pq.locator(".ac-campo:has(> span:text-is('Contraseña')) input").fill("demo1234");
  await pq.click(".ac-enviar");
  await pq.waitForSelector(".tb");
  check("con movimiento reducido entra sin animación", !(await pq.evaluate(() => window.__vio)));
  await quieto.close();

  // Teléfono.
  const movil = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, storageState: await ctx.storageState() });
  const tel = await movil.newPage();
  await tel.goto(URL);
  await tel.waitForSelector(".nav-movil");
  await tel.waitForTimeout(500);
  const desborde = () => tel.evaluate(() => {
    const ancho = document.documentElement.clientWidth;
    const fuera = [...document.querySelectorAll(".main-scroll *")].filter((e) => {
      const r = e.getBoundingClientRect();
      if (r.width === 0 || r.right <= ancho + 1) return false;
      for (let p = e.parentElement; p; p = p.parentElement) if (["auto", "scroll", "hidden"].includes(getComputedStyle(p).overflowX) && !p.classList.contains("main-scroll") && p !== document.body && !p.classList.contains("app") && !p.classList.contains("main")) return false;
      return true;
    });
    return fuera.slice(0, 3).map((e) => `${e.tagName}.${e.className}`).join(", ");
  });
  check("en el teléfono la barra empieza cerrada", (await tel.locator(".sidebar").evaluate((e) => getComputedStyle(e).visibility)) === "hidden");
  check("hay barra inferior", await tel.locator(".nav-movil").isVisible());
  await tel.screenshot({ path: `${OUT}/ui-movil-tablero.png` });
  check("el tablero no se desborda", (await desborde()) === "", await desborde());
  check("el tablero no muestra secciones de curso", (await tel.locator(".cu-nav").count()) === 0);
  await tel.tap(".nav-movil button:has-text('Apuntes')");
  await tel.waitForTimeout(450);
  const cajon = await tel.locator(".sidebar").boundingBox();
  check("los apuntes se abren como cajón", cajon.x >= 0 && cajon.width <= 340, JSON.stringify(cajon));
  check("el cajón es solo de apuntes", !(await tel.locator(".sb-cursos").isVisible()) && !(await tel.locator(".sb-fila-cursos").isVisible()) && (await tel.locator(".sb-heading:has-text('Mis apuntes')").isVisible()));
  await tel.screenshot({ path: `${OUT}/ui-movil-menu.png` });
  await tel.tap(".sidebar-backdrop", { position: { x: 380, y: 400 } });
  await tel.waitForTimeout(400);

  // Dentro del curso, las secciones están en una barra propia.
  await tel.tap(".tb-abrir");
  await tel.waitForSelector(".cu-nav");
  await tel.waitForTimeout(300);
  await tel.screenshot({ path: `${OUT}/ui-movil-curso.png` });
  check("el curso trae su barra de secciones", (await tel.locator(".cu-nav button[aria-current='page']").innerText()) === "Inicio");
  check("la barra de secciones se desliza sin desbordar la página", await tel.locator(".cu-nav").evaluate((e) => e.scrollWidth > e.clientWidth && e.getBoundingClientRect().right <= innerWidth + 1));
  for (const seccion of ["Módulos", "Tareas", "Exámenes", "Calificaciones", "Estudiantes"]) {
    await tel.locator(`.cu-nav button:has-text('${seccion}')`).tap();
    await tel.waitForSelector(`.cu-cab h1:has-text('${seccion}')`);
    await tel.waitForTimeout(350);
    const r = await desborde();
    const visible = await tel.locator(".cu-nav button[aria-current='page']").evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
    check(`${seccion} cambia sin abrir el menú y cabe`, r === "" && visible && (await tel.locator(".sidebar").evaluate((e) => getComputedStyle(e).visibility)) === "hidden", r);
  }
  await tel.screenshot({ path: `${OUT}/ui-movil-seccion.png` });

  // Ventanas de creación en el teléfono.
  await tel.locator(".cu-nav button:has-text('Módulos')").tap();
  await tel.waitForSelector("button:has-text('Nuevo módulo')");
  await tel.tap("button:has-text('Nuevo módulo')");
  await tel.waitForSelector(".hoja");
  await tel.waitForTimeout(350);
  const hojaMovil = await tel.locator(".hoja").boundingBox();
  check("en el teléfono la ventana sube desde abajo", Math.abs(hojaMovil.y + hojaMovil.height - 780) < 2 && hojaMovil.width === 390, JSON.stringify(hojaMovil));
  await tel.screenshot({ path: `${OUT}/ui-movil-hoja.png` });
  await tel.tap(".hoja-cerrar");
  await tel.waitForSelector(".hoja", { state: "detached" });
  await tel.locator(".cu-nav button:has-text('Tareas')").tap();
  await tel.tap("button:has-text('Nueva tarea')");
  await tel.waitForSelector(".hoja");
  await tel.waitForTimeout(350);
  const pie = await tel.locator(".hoja-pie").boundingBox();
  check("una ventana larga mantiene sus botones a la vista", pie.y + pie.height <= 780 && (await tel.locator(".hoja-cuerpo").evaluate((e) => e.scrollHeight > e.clientHeight)));
  await tel.screenshot({ path: `${OUT}/ui-movil-tarea.png` });
  await tel.tap(".hoja-cerrar");
  await tel.waitForSelector(".hoja", { state: "detached" });
  await tel.tap(".nav-movil button:has-text('Cuenta')");
  await tel.waitForSelector(".ac-cuenta");
  await tel.waitForTimeout(300);
  await tel.screenshot({ path: `${OUT}/ui-movil-cuenta.png` });
  check("Mi cuenta cabe en el teléfono", (await desborde()) === "", await desborde());
  // Un correo largo no desborda.
  const LARGO = "maria.fernanda.rodriguez.villacis.estudiante@espol.edu.ec";
  await apiPruebas(tel, "clave", { correo: LARGO, clave: "demo1234", nombre: "María Rodríguez" });
  await tel.evaluate(async () => { await fetch("/api/salir", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); });
  await tel.reload();
  await tel.waitForSelector(".ac-pagina");
  await tel.locator(".ac-campo:has(> span:text-is('Correo')) input").fill(LARGO);
  await tel.locator(".ac-campo:has(> span:text-is('Contraseña')) input").fill("demo1234");
  await tel.tap(".ac-enviar");
  await tel.waitForSelector(".tb");
  await tel.waitForSelector(".sesion-transicion", { state: "detached" });
  await tel.tap(".nav-movil button:has-text('Cuenta')");
  await tel.waitForSelector(".ac-cuenta");
  await tel.waitForTimeout(300);
  await tel.screenshot({ path: `${OUT}/ui-movil-correo-largo.png` });
  const medidas = await tel.evaluate((largo) => {
    const dd = [...document.querySelectorAll(".ac-datos dd")].find((e) => e.textContent === largo);
    const m = document.querySelector(".main-scroll");
    const r = dd.getBoundingClientRect();
    return { pagina: m.scrollWidth <= m.clientWidth, dentro: r.right <= innerWidth && dd.scrollWidth <= dd.clientWidth };
  }, LARGO);
  check("un correo largo se ve completo en Mi cuenta", medidas.pagina && medidas.dentro, JSON.stringify(medidas));
  const caja = await tel.locator(".ac-datos").evaluate((e) => { const c = getComputedStyle(e); return { fondo: c.backgroundColor, sombra: c.boxShadow, filtro: c.backdropFilter }; });
  check("los datos de la cuenta no llevan un recuadro dentro de la tarjeta", caja.fondo === "rgba(0, 0, 0, 0)" && caja.sombra === "none" && caja.filtro === "none", JSON.stringify(caja));
  await movil.close();
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n").slice(0, 2).join(" "));
  await page.screenshot({ path: `${OUT}/ui-error.png`, fullPage: true });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
