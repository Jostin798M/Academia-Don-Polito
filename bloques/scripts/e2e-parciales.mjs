// Prueba del acceso por parcial con personas en navegadores separados: lo que no compró no debe llegarle.
// Requiere el servidor con PRUEBAS=1. Uso: node scripts/e2e-parciales.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { apiPruebas, leerEstado, prepararProfesor } from "./e2e-ayuda-sesion.mjs";

const URL_BASE = process.argv[2] ?? "http://localhost:5181/";
const OUT = process.argv[3] ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const errors = [];
const nuevaPagina = async (opciones = { viewport: { width: 1300, height: 900 } }) => {
  const ctx = await browser.newContext(opciones);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && errors.push(m.text()));
  return p;
};
const page = await nuevaPagina();
const CLAVE = "Clave-Segura-1";
const pedir = (p, ruta, cuerpo) => p.evaluate(async ({ ruta, cuerpo }) => {
  const r = await fetch(ruta, cuerpo ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) } : undefined);
  return { estado: r.status, datos: await r.json().catch(() => null) };
}, { ruta, cuerpo });
const entrar = async (correo) => {
  await apiPruebas(page, "clave", { correo, clave: CLAVE });
  const p = await nuevaPagina();
  await p.goto(URL_BASE);
  await p.waitForSelector(".ac-pagina", { timeout: 60000 });
  await p.locator(".ac-campo:has(> span:text-is('Correo')) input").fill(correo);
  await p.locator(".ac-campo:has(> span:text-is('Contraseña')) input").fill(CLAVE);
  await p.click(".ac-enviar");
  await p.waitForSelector(".tb");
  await p.waitForSelector(".sesion-transicion", { state: "detached" });
  return p;
};
const pdf = (u) => `/materia/pdfs/${encodeURIComponent(u === 1 ? "Guía Unidad 1 - Variables y Tipos de Datos.pdf" : "Guía Unidad 4 - Diccionarios.pdf")}`;
const estadoDe = (p, ruta) => p.evaluate(async (r) => (await fetch(r)).status, ruta);
const unidades = async (p) => (await pedir(p, "/materia/ejercicios.json")).datos.unidades.map((u) => u.unidad);
const fila = (t) => page.locator(".us-fila", { hasText: t });
const esperar = async (condicion, ms = 30000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await condicion()) return;
    await new Promise((ok) => setTimeout(ok, 300));
  }
  throw new Error("La condición no se cumplió a tiempo");
};

try {
  // Mientras carga, la estructura depende de si hay sesión.
  const lento = await nuevaPagina();
  await lento.route("**/api/sesion*", async (r) => {
    await new Promise((ok) => setTimeout(ok, 900));
    await r.continue();
  });
  await lento.goto(URL_BASE);
  await lento.waitForSelector(".sk-entrada", { timeout: 20000 });
  check("sin sesión, la carga muestra la estructura de la entrada", (await lento.locator(".sk-tarjeta, .sk-lateral, .tb-tarjetas").count()) === 0);
  await lento.screenshot({ path: `${OUT}/carga-entrada.png` });
  await lento.waitForSelector(".ac-pagina");

  // Lo público.
  const anonimo = await nuevaPagina();
  await anonimo.goto(URL_BASE);
  await anonimo.waitForSelector(".ac-pagina", { timeout: 60000 });
  await apiPruebas(anonimo, "reiniciar");
  const html = await (await anonimo.request.get(URL_BASE)).text();
  check("la página no lleva el material dentro", !html.includes("Variables y Tipos de Datos") && !html.includes("Diccionarios") && !html.includes("huella"));
  check("sin sesión no hay ejercicios", (await unidades(anonimo)).length === 0);
  check("sin sesión no hay PDF", (await estadoDe(anonimo, pdf(1))) === 403);
  check("sin sesión no hay material", (await estadoDe(anonimo, "/api/material")) === 401);
  check("el logo sigue siendo público", (await estadoDe(anonimo, "/materia/marca/logo-color.png")) === 200);

  // El profesor arma el curso.
  await page.goto(URL_BASE);
  await prepararProfesor(page);
  check("no aparece nada de datos de prueba", (await page.locator("text=/datos de prueba|demostración|ficticia/i").count()) === 0 && (await page.locator(".pf-demo").count()) === 0);
  check("no hay páginas de ejemplo", (await page.locator(".sb-item:has-text('Primeros pasos'), .sb-item:has-text('Presupuesto')").count()) === 0);
  await page.waitForSelector(".sb-item:has-text('Fundamentos de Programación')", { timeout: 30000 });
  check("el profesor recibe su material", true);
  await page.click("button:has-text('Nuevo curso')");
  await page.fill(".hoja input[aria-label='Paralelo']", "Paralelo 1");
  await page.fill(".hoja input[aria-label='Periodo']", "2026");
  await page.click("button:has-text('Crear curso')");
  await page.waitForSelector(".cu-cab");
  const cursoId = (await leerEstado(page)).datos.paralelos[0].id;

  // Unidades: la 1 a 3 son del primero, 4 y 5 del segundo; se puede cambiar.
  await page.click(".sb-curso-seccion:has-text('Ejercicios')");
  await page.waitForSelector("select[aria-label='Parcial de la Unidad 3']");
  check("cada unidad indica su parcial", (await page.inputValue("select[aria-label='Parcial de la Unidad 1']")) === "p1" && (await page.inputValue("select[aria-label='Parcial de la Unidad 4']")) === "p2");
  await page.screenshot({ path: `${OUT}/parciales-unidades.png` });
  const publicar = async (n) => page.locator("tr", { hasText: `Unidad ${n} ·` }).locator("button:has-text('Publicar ahora')").click();
  for (const n of [1, 4]) {
    await publicar(n);
    await page.waitForTimeout(200);
  }

  // Módulos de cada parcial con apuntes del profesor.
  await page.click(".sb-curso-seccion:has-text('Módulos')");
  const crearModulo = async (titulo, parcial, apunte) => {
    await page.click("button:has-text('Nuevo módulo')");
    await page.fill(".hoja label:has-text('Título') input", titulo);
    await page.selectOption(".hoja select[aria-label='Parcial del módulo']", parcial);
    await page.click(".hoja-pie button:has-text('Crear módulo')");
    const m = page.locator(".cu-modulo", { hasText: titulo });
    await m.waitFor();
    await m.locator("button:has-text('Agregar contenido')").click();
    await page.click(".hoja-tipos button:has-text('Apunte')");
    const valor = await page.locator(".hoja select[aria-label='Elegir apunte'] option", { hasText: apunte }).first().getAttribute("value");
    await page.selectOption(".hoja select[aria-label='Elegir apunte']", valor);
    const subida = page.waitForResponse((r) => r.url().includes("/api/apuntes") && r.ok());
    await page.click(".hoja-pie button:has-text('Agregar')");
    await subida;
    await m.locator("button:has-text('Publicar')").click();
    await page.waitForTimeout(200);
  };
  await crearModulo("Semana 1", "p1", "Unidad 1");
  await crearModulo("Semana 9", "p2", "Unidad 4");
  const estado = await leerEstado(page);
  check("los apuntes quedan en el servidor", Object.keys(estado.apuntes).length === 2 && JSON.stringify(estado.apuntes).includes("Unidad 1"));
  await page.screenshot({ path: `${OUT}/parciales-modulos.png` });

  // Tareas y exámenes de cada parcial.
  const base = { paraleloId: cursoId, publicada: true, puntos: 10, abre: new Date(Date.now() - 3600_000).toISOString(), cierra: new Date(Date.now() + 86400_000).toISOString() };
  await pedir(page, "/api/datos/guardarTarea", { ...base, id: "t1", titulo: "Tarea de la Unidad 1", ejercicios: ["u1-01"] });
  await pedir(page, "/api/datos/guardarTarea", { ...base, id: "t4", titulo: "Tarea de la Unidad 4", ejercicios: ["u4-01"] });
  await pedir(page, "/api/datos/guardarTarea", { ...base, id: "t14", titulo: "Tarea mixta", ejercicios: ["u1-02", "u4-02"] });
  await pedir(page, "/api/datos/guardarExamen", { id: "e1", paraleloId: cursoId, titulo: "Examen uno", publicado: true, parcial: "p1", grupos: [] });
  await pedir(page, "/api/datos/guardarExamen", { id: "e2", paraleloId: cursoId, titulo: "Examen dos", publicado: true, parcial: "p2", grupos: [] });

  // Cuentas con distintos parciales, desde Usuarios.
  await page.click(".sb-row:has-text('Usuarios')");
  await page.waitForSelector(".us");
  await page.locator(".us-crear select").selectOption(cursoId);
  await page.waitForSelector(".us-crear .pa-opciones");
  await page.click(".us-crear .pa-opcion:has-text('Primer parcial')");
  await page.fill(".us-campo textarea", "uno@example.com");
  await page.click("button:has-text('Crear usuario')");
  await fila("uno@example.com").waitFor();
  await page.click(".us-crear .pa-opcion:has-text('Primer parcial')");
  await page.click(".us-crear .pa-opcion:has-text('Segundo parcial')");
  await page.fill(".us-campo textarea", "dos@example.com");
  await page.click("button:has-text('Crear usuario')");
  await fila("dos@example.com").waitFor();
  await page.click(".us-crear .pa-opcion:has-text('Primer parcial')");
  await page.fill(".us-campo textarea", "ambos@example.com");
  await page.click("button:has-text('Crear usuario')");
  await fila("ambos@example.com").waitFor();
  await page.click(".us-crear .pa-opcion:has-text('Primer parcial')");
  await page.click(".us-crear .pa-opcion:has-text('Segundo parcial')");
  await page.fill(".us-campo textarea", "nada@example.com");
  await page.click("button:has-text('Crear usuario')");
  await fila("nada@example.com").waitFor();
  await page.waitForFunction(() => document.querySelector(".us-fila.nuevo .pa-opciones"));
  await page.waitForTimeout(300);
  const parcialesDe = async () => Object.fromEntries((await leerEstado(page)).datos.paralelos[0].estudiantes.map((e) => [e.correo.split("@")[0], [...(e.parciales ?? [])].sort().join()]));
  const inicial = await parcialesDe();
  check("cada cuenta queda con lo que compró", inicial.uno === "p1" && inicial.dos === "p2" && inicial.ambos === "p1,p2" && inicial.nada === "", JSON.stringify(inicial));
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${OUT}/parciales-usuarios.png`, fullPage: true });

  // Solo el primer parcial.
  const uno = await entrar("uno@example.com");
  check("primer parcial: recibe sus unidades", (await unidades(uno)).join() === "1,2,3", (await unidades(uno)).join());
  check("primer parcial: abre sus PDF", (await estadoDe(uno, pdf(1))) === 200);
  check("primer parcial: no abre los del segundo", (await estadoDe(uno, pdf(4))) === 403);
  const datosUno = (await pedir(uno, "/api/datos")).datos;
  check("primer parcial: solo sus tareas", datosUno.tareas.map((t) => t.id).join() === "t1", datosUno.tareas.map((t) => t.id).join());
  check("primer parcial: solo sus exámenes", datosUno.examenes.map((e) => e.id).join() === "e1");
  const modUno = datosUno.paralelos[0].modulos;
  check("primer parcial: del otro módulo solo llega el nombre", modUno.find((m) => m.titulo === "Semana 9").items.length === 0 && modUno.find((m) => m.titulo === "Semana 9").bloqueado === true && modUno.find((m) => m.titulo === "Semana 1").items.length === 1);
  await uno.locator(".tb-abrir").click();
  await uno.waitForSelector(".pa-mios");
  check("primer parcial: ve lo que tiene", (await uno.locator(".pa-estado.activo").allInnerTexts()).join().includes("Primer parcial") && (await uno.locator(".pa-estado.activo").count()) === 1);
  await uno.screenshot({ path: `${OUT}/parciales-inicio.png` });
  await abrirSeccion(uno, "Módulos");
  await uno.waitForSelector(".cu-modulo:has-text('Semana 9') .pa-bloqueado");
  check("primer parcial: el módulo del segundo sale bloqueado", (await uno.locator(".cu-modulo:has-text('Semana 9') .pa-bloqueado").innerText()).includes("segundo parcial"));
  await uno.waitForTimeout(350);
  await uno.screenshot({ path: `${OUT}/parciales-bloqueado.png` });

  // El apunte llega desde otro navegador, y no a quien no lo compró.
  await uno.locator(".cu-modulo:has-text('Semana 1') .cu-enlace").first().click();
  await uno.waitForSelector(".protegido .page-title");
  check("un apunte del profesor abre en otro navegador", (await uno.locator(".protegido .page-title").innerText()).includes("Unidad 1"));
  check("el apunte sigue protegido", (await uno.locator(".ap-agua").count()) === 1);
  const estadoFinal = await leerEstado(page);
  const itemId = (titulo) => estadoFinal.datos.paralelos[0].modulos.find((m) => m.titulo === titulo).items[0].id;
  check("no recibe el apunte del otro parcial", (await pedir(uno, `/api/apunte?curso=${cursoId}&item=${itemId("Semana 9")}`)).estado === 403);
  await abrirSeccion(uno, "Ejercicios");
  await uno.waitForSelector(".pa-unidad");
  const bloqueadas = await uno.locator(".pa-unidad h2").allInnerTexts();
  check("las unidades del otro parcial salen bloqueadas", bloqueadas.join().includes("Unidad 4") && bloqueadas.join().includes("Unidad 5"), bloqueadas.join(" | "));
  const entregaAjena = await pedir(uno, "/api/datos/guardarEntrega", { tareaId: "t4", ejercicioId: "u4-01", correo: "uno@example.com", codigo: "x" });
  check("no puede entregar una tarea del otro parcial", entregaAjena.estado === 403);
  const propio = await pedir(uno, "/api/datos/guardarParalelo", { id: cursoId, estudiantes: [{ correo: "uno@example.com", parciales: ["p1", "p2"] }] });
  check("no puede darse acceso a sí mismo", propio.estado === 403);

  // Solo el segundo parcial.
  const dos = await entrar("dos@example.com");
  check("segundo parcial: recibe sus unidades", (await unidades(dos)).join() === "4,5", (await unidades(dos)).join());
  check("segundo parcial: no abre los PDF del primero", (await estadoDe(dos, pdf(1))) === 403 && (await estadoDe(dos, pdf(4))) === 200);
  const datosDos = (await pedir(dos, "/api/datos")).datos;
  check("segundo parcial: solo sus tareas y exámenes", datosDos.tareas.map((t) => t.id).join() === "t4" && datosDos.examenes.map((e) => e.id).join() === "e2");
  check("segundo parcial: no recibe el apunte del primero", (await pedir(dos, `/api/apunte?curso=${cursoId}&item=${itemId("Semana 1")}`)).estado === 403);

  // Ambos.
  const ambos = await entrar("ambos@example.com");
  check("ambos parciales: recibe todo", (await unidades(ambos)).join() === "1,2,3,4,5");
  const datosAmbos = (await pedir(ambos, "/api/datos")).datos;
  check("ambos parciales: incluye la tarea mixta", datosAmbos.tareas.map((t) => t.id).sort().join() === "t1,t14,t4");
  check("ambos parciales: nada bloqueado", datosAmbos.paralelos[0].modulos.every((m) => !m.bloqueado));
  check("no recibe los correos de los demás", !JSON.stringify(datosAmbos).includes("uno@example.com"));

  // Sin parciales.
  const nada = await entrar("nada@example.com");
  check("sin parciales: ve el curso", (await nada.locator(".tb-tarjeta").count()) === 1);
  check("sin parciales: no recibe contenido", (await unidades(nada)).length === 0 && (await estadoDe(nada, pdf(1))) === 403);
  await nada.locator(".tb-abrir").click();
  await nada.waitForSelector(".pa-mios");
  check("sin parciales: se le explica qué hacer", (await nada.locator(".pa-mios").innerText()).includes("Escríbele a tu profesor"));

  // El profesor cambia el acceso y surte efecto al instante.
  await page.reload();
  await fila("dos@example.com").waitFor();
  await fila("dos@example.com").locator(".pa-opcion:has-text('Primer parcial')").click();
  await page.waitForFunction(() => [...document.querySelectorAll(".us-fila")].find((f) => f.textContent.includes("dos@example.com"))?.querySelector(".pa-opcion[aria-pressed='true']"));
  await page.waitForTimeout(300);
  check("dar otro parcial surte efecto", (await unidades(dos)).join() === "1,2,3,4,5" && (await estadoDe(dos, pdf(1))) === 200);
  await fila("uno@example.com").locator(".pa-opcion:has-text('Primer parcial')").click();
  await page.waitForTimeout(400);
  check("quitar un parcial surte efecto", (await unidades(uno)).length === 0 && (await estadoDe(uno, pdf(1))) === 403 && (await pedir(uno, `/api/apunte?curso=${cursoId}&item=${itemId("Semana 1")}`)).estado === 403);
  check("la app también se entera", (await pedir(uno, "/api/datos")).datos.tareas.length === 0);

  // Mover una unidad de parcial cambia a quién le llega.
  await fila("nada@example.com").locator(".pa-opcion:has-text('Primer parcial')").click();
  await page.waitForTimeout(300);
  check("con el primer parcial recibe de la 1 a la 3", (await unidades(nada)).join() === "1,2,3", (await unidades(nada)).join());
  await page.click(".sb-curso-nombre");
  await page.click(".sb-curso-seccion:has-text('Ejercicios')");
  await page.selectOption("select[aria-label='Parcial de la Unidad 3']", "p2");
  await page.waitForTimeout(300);
  check("mover una unidad cambia a quién le llega", (await unidades(nada)).join() === "1,2", (await unidades(nada)).join());
  check("el profesor sigue viéndolo todo", (await pedir(page, "/api/usuarios")).estado === 200 && (await unidades(page)).length === 5);
  await page.click(".sb-row:has-text('Usuarios')");

  // El profesor entra desde otra dirección o navegador: sus páginas allí tienen otros identificadores.
  const refAntes = (await leerEstado(page)).datos.paralelos[0].modulos.map((m) => m.items[0].paginaId).join();
  const otroProfesor = await nuevaPagina();
  await otroProfesor.goto(URL_BASE);
  await otroProfesor.waitForSelector(".ac-pagina");
  await otroProfesor.locator(".ac-campo:has(> span:text-is('Correo')) input").fill("profesor@example.com");
  await otroProfesor.locator(".ac-campo:has(> span:text-is('Contraseña')) input").fill("demo1234");
  await otroProfesor.click(".ac-enviar");
  await otroProfesor.waitForSelector(".tb");
  await otroProfesor.waitForSelector(".sb-item:has-text('Fundamentos de Programación')", { timeout: 30000 });
  await otroProfesor.waitForTimeout(800);
  check("otro navegador del profesor no cambia las referencias", (await leerEstado(page)).datos.paralelos[0].modulos.map((m) => m.items[0].paginaId).join() === refAntes);
  await otroProfesor.waitForSelector(".sesion-transicion", { state: "detached" });
  await otroProfesor.evaluate((c) => { location.hash = `#/curso/${c}/modulos`; }, cursoId);
  await otroProfesor.locator(".cu-modulo:has-text('Semana 1') .cu-enlace").first().click();
  await otroProfesor.waitForSelector(".protegido .page-title");
  check("el profesor abre el apunte desde otro navegador", (await otroProfesor.locator(".protegido .page-title").innerText()).includes("Unidad 1"));
  await otroProfesor.context().close();

  // El servidor pierde un apunte y el profesor vuelve a entrar, con un título que no coincide exacto.
  const roto = await leerEstado(page);
  roto.datos.paralelos[0].modulos[0].items[0] = { ...roto.datos.paralelos[0].modulos[0].items[0], titulo: "Apunte de la Unidad 1", paginaId: "ya-no-existe", paginaTitulo: undefined };
  await apiPruebas(page, "datos", roto.datos);
  const sinApunte = await pedir(ambos, `/api/apunte?curso=${cursoId}&item=${itemId("Semana 1")}`);
  check("sin apunte en el servidor se avisa que aún no está", sinApunte.estado === 409);
  await page.reload();
  await esperar(async () => {
    const d = await leerEstado(page);
    const id = d.datos.paralelos[0].modulos[0].items[0].paginaId;
    return id !== "ya-no-existe" && !!d.apuntes[id];
  });
  const trasReparar = await leerEstado(page);
  const reparado = trasReparar.datos.paralelos[0].modulos[0].items[0];
  check("una referencia rota se reconecta por su unidad", reparado.paginaTitulo.startsWith("Unidad 1") && JSON.stringify(trasReparar.apuntes[reparado.paginaId]).includes("Unidad 1"), reparado.paginaTitulo);

  // Un apunte con subpáginas: se abren dentro de la vista protegida.
  await page.waitForSelector(".sb-item:has-text('Fundamentos de Programación')");
  const conSub = (await leerEstado(page));
  // Solo en desarrollo, donde la prueba puede crear páginas directamente.
  const raizId = await page.evaluate(() => {
    const A = window.__bloques?.actions;
    if (!A) return null;
    const raiz = A.createPage({ title: "Apunte con subpágina" });
    const hija = A.createPage({ title: "Subpágina de prueba" });
    A.movePageTo(hija.id, raiz.id);
    return raiz.id;
  });
  if (raizId) {
    conSub.datos.paralelos[0].modulos[0].items.push({ id: "con-sub", tipo: "apunte", titulo: "Inicio del curso", paginaId: raizId });
    await apiPruebas(page, "datos", conSub.datos);
    await page.reload();
    await esperar(async () => !!(await leerEstado(page)).apuntes[raizId]);
    await ambos.evaluate((c) => { location.hash = `#/curso/${c}/modulos/con-sub`; }, cursoId);
    await ambos.reload();
    await ambos.waitForSelector(".protegido .page-title");
    const sub = ambos.locator(".protegido .b-pagelink").first();
    check("el apunte trae sus subpáginas", (await sub.count()) === 1 || (await ambos.locator(".protegido .b-pagelink").count()) > 0);
    await sub.click();
    await ambos.waitForSelector(".ap-volver", { timeout: 8000 });
    check("una subpágina abre protegida", (await ambos.locator(".ap-agua").count()) === 1 && (await ambos.locator(".nf").count()) === 0 && (await ambos.evaluate(() => location.hash)).includes("con-sub"));
    await ambos.click(".ap-volver");
    await ambos.waitForSelector(".ap-volver", { state: "detached" });
  }

  // Si el material se vuelve a cargar, las referencias siguen funcionando.
  const idAntes = (await leerEstado(page)).datos.paralelos[0].modulos[0].items[0].paginaId;
  await page.evaluate(() => localStorage.removeItem("materiaVersion"));
  await page.reload();
  await esperar(async () => {
    const d = await leerEstado(page);
    const id = d.datos.paralelos[0].modulos[0].items[0].paginaId;
    return id !== idAntes && !!d.apuntes[id];
  });
  check("recargar el material reconecta las referencias", true);
  const ambosDeNuevo = await pedir(ambos, `/api/apunte?curso=${cursoId}&item=${itemId("Semana 1")}`);
  check("el estudiante sigue abriendo el apunte", ambosDeNuevo.estado === 200 && JSON.stringify(ambosDeNuevo.datos).includes("Unidad 1"));

  // Teléfono.
  const movil = await nuevaPagina({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, storageState: await page.context().storageState() });
  await movil.goto(`${URL_BASE}#/usuarios`);
  await movil.waitForSelector(".us-fila");
  await movil.waitForTimeout(400);
  const ancho = await movil.evaluate(() => { const m = document.querySelector(".main-scroll"); return `${m.scrollWidth}/${m.clientWidth}`; });
  check("en el teléfono el acceso cabe", ancho === "390/390", ancho);
  await movil.evaluate(() => document.querySelector(".us-lista").scrollIntoView());
  await movil.waitForTimeout(200);
  await movil.screenshot({ path: `${OUT}/parciales-movil.png` });
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n").slice(0, 3).join(" "));
  await page.screenshot({ path: `${OUT}/parciales-error.png`, fullPage: true });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);

async function abrirSeccion(p, nombre) {
  await p.locator(".sb-curso-nombre").first().evaluate((b) => b.getAttribute("aria-expanded") === "false" && b.click());
  await p.waitForSelector(".sb-plegable.abierto");
  await p.click(`.sb-curso-seccion:has-text('${nombre}')`);
}
