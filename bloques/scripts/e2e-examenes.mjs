// Prueba de punta a punta de los exámenes: creación, rendición, envío automático, moderación y calificación.
// Requiere el servidor de la materia. Uso: node scripts/e2e-examenes.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { apiPruebas, entrarComo, abrirCursoEnBarra, leerEstado, prepararProfesor } from "./e2e-ayuda-sesion.mjs";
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
const page = await (await browser.newContext({ viewport: { width: 1300, height: 950 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && errors.push(m.text()));
page.on("dialog", (d) => d.accept());

const ANA = "ana.demo@example.com";
const LUIS = "luis.demo@example.com";
const MARTA = "marta.demo@example.com";
const verComo = (v) => entrarComo(page, v);
const tab = async (n) => {
  await abrirCursoEnBarra(page);
  await page.click(`.sb-curso-seccion:has-text('${n}')`);
  await page.waitForSelector(`.cu-cab h1:has-text('${n}')`);
};
const abrirCurso = async () => {
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.waitForSelector(".tb-tarjeta");
  await page.locator(".tb-tarjeta", { hasText: "Paralelo demo A" }).locator(".tb-abrir").click();
  await page.waitForSelector(".cu-cab");
};
const verExamenes = async (v) => {
  await verComo(v);
  await abrirCurso();
  await tab("Exámenes");
  await page.waitForSelector(".ex-fila");
};
const leer = async () => (await leerEstado(page)).datos;
const escribir = (d) => apiPruebas(page, "datos", d);
const intentoDe = async (correo, examen = "demo-e1") => (await leer()).intentos.filter((i) => i.correo === correo && i.examenId === examen).sort((a, b) => b.numero - a.numero)[0];
const abrirPanel = async () => {
  await verComo("profesor");
  await abrirCurso();
};
const empezarSimulacro = async () => {
  await page.click(".ex-fila:has-text('Simulacro')");
  await page.waitForSelector(".ex-portada");
};

/** Marca la opción con ese texto exacto, que puede tener saltos de línea. */
async function marcarOpcion(caja, texto) {
  const textos = await caja.locator(".ex-opcion-texto").allTextContents();
  const i = textos.indexOf(texto);
  if (i < 0) throw new Error(`Opción no encontrada: ${texto} en ${textos.join(" | ")}`);
  await caja.locator(".ex-opcion input").nth(i).check();
}

/** Responde con la respuesta correcta leída de los datos de la demostración. */
async function responderBien(correo) {
  const d = await leer();
  const ex = d.examenes.find((e) => e.id === "demo-e1");
  const it = await intentoDe(correo);
  const preguntas = ex.grupos.flatMap((g) => g.preguntas);
  for (const v of it.version) {
    const p = preguntas.find((x) => x.id === v.preguntaId);
    const caja = page.locator(`[id="pregunta-${p.id}"]`);
    if (p.tipo === "opcion" || p.tipo === "vf") {
      await marcarOpcion(caja, p.opciones.find((o) => o.correcta).texto);
    } else if (p.tipo === "multiple") {
      for (const o of p.opciones.filter((x) => x.correcta)) await marcarOpcion(caja, o.texto);
    } else if (p.tipo === "corta") await caja.locator("input.ex-corta").fill(p.aceptadas[0]);
    else if (p.tipo === "numerica") await caja.locator("input.ex-corta").fill(String(p.numerica.valor));
    else if (p.tipo === "emparejar") {
      for (const par of p.pares) await caja.locator("label.ex-par", { has: page.locator(`code:text-is(${JSON.stringify(par.izq)})`) }).locator("select").selectOption(par.der);
    } else if (p.tipo === "codigo") await caja.locator("textarea.pr-editor").fill(p.codigo.solucion);
  }
}

try {
  await page.goto(URL);
  await prepararProfesor(page);
  await page.waitForTimeout(1500);
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.evaluate(() => window.__bloques.cargarDemo());
  await page.waitForSelector(".tb-tarjeta");
  await abrirCurso();

  // --- Crear un examen desde cero ---
  await tab("Exámenes");
  await page.click("button:has-text('Nuevo examen')");
  await page.click(".ex-guardar button:has-text('Publicar')");
  check("un examen incompleto no se publica", (await page.locator(".ex-problemas").innerText()).includes("título"));
  await page.locator(".ex-editor > label:has-text('Título') input").fill("Lección corta");
  await page.locator(".ex-casillas label:has-text('Una pregunta a la vez') input").check();
  await page.locator(".ex-casillas label:has-text('Sin volver') input").check();
  await page.locator(".ex-editor .pf-linea label:has-text('Ver resultados') select").selectOption("siempre");
  await page.click("button:has-text('Nuevo grupo')");
  const grupo = page.locator(".ex-grupo");
  await grupo.locator("label:has-text('Elegir') input").fill("2");
  await grupo.locator("label:has-text('Puntos por pregunta') input").fill("5");
  const agregar = grupo.locator(".ex-agregar select");
  await agregar.selectOption("vf");
  await grupo.locator(".ex-editar-pregunta").nth(0).locator("textarea").first().fill("Una lista puede cambiar después de creada.");
  await agregar.selectOption("corta");
  await grupo.locator(".ex-editar-pregunta").nth(1).locator("textarea").first().fill("¿Qué método agrega al final de una lista?");
  await page.click(".ex-guardar button:has-text('Publicar')");
  check("avisa si falta la respuesta aceptada", (await page.locator(".ex-problemas").innerText()).includes("aceptadas"));
  await grupo.locator(".ex-editar-pregunta").nth(1).locator("label:has-text('Respuestas aceptadas') textarea").fill("append");
  await page.screenshot({ path: `${OUT}/examen-editor.png`, fullPage: true });
  await page.click(".ex-guardar button:has-text('Vista previa')");
  await page.waitForSelector(".ex-toma");
  check("la vista previa no guarda intentos", (await leer()).intentos.length === 0 && (await page.locator(".pf-demo:has-text('No se guarda')").count()) === 1);
  await page.click("button:has-text('Volver a editar')");
  await page.click(".ex-guardar button:has-text('Publicar')");
  await page.waitForSelector(".pf-tabla tbody tr:has-text('Lección corta')");
  check("el examen queda publicado", (await page.locator(".pf-tabla tbody tr:has-text('Lección corta')").innerText()).includes("Publicado"));

  // --- Estudiante: portada ---
  await verExamenes(ANA);
  await empezarSimulacro();
  const empezar = page.locator("button:has-text('Empezar el examen')");
  check("no empieza sin aceptar el compromiso de honor", await empezar.isDisabled());
  await page.locator(".ex-compromiso input").check();
  await page.fill(".ex-codigo-acceso", "MAL");
  await empezar.click();
  check("rechaza un código de acceso incorrecto", (await page.locator("[role=alert]").innerText()).includes("código"));
  await page.fill(".ex-codigo-acceso", "DEMO");
  await empezar.click();
  await page.waitForSelector(".ex-toma");

  // --- Rendición ---
  const inicial = await intentoDe(ANA);
  check("el examen sale del grupo: 4 + 3 + 1 preguntas", inicial.version.length === 8 && (await page.locator(".ex-pregunta").count()) === 8);
  const reloj1 = await page.locator(".ex-reloj").innerText();
  check("muestra el tiempo restante", /^4[45]:\d\d$/.test(reloj1), reloj1);
  const html = await page.locator(".ex-toma").innerHTML();
  const soluciones = (await leer()).examenes.find((e) => e.id === "demo-e1").grupos.flatMap((g) => g.preguntas).filter((p) => p.tipo === "codigo").map((p) => p.codigo.solucion.split("\n")[0]);
  check("la pantalla no muestra soluciones ni respuestas", !soluciones.some((s) => html.includes(s)) && !/correcta|aceptadas|esperada/i.test(html));
  const orden = await page.locator(".ex-pregunta").evaluateAll((l) => l.map((e) => e.id));
  await responderBien(ANA);
  await page.locator(".ex-pregunta button:has-text('Marcar')").first().click();
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/examen-toma.png` });

  // Recarga: conserva respuestas, orden y reloj.
  const antes = await intentoDe(ANA);
  await page.waitForTimeout(1200);
  await page.reload();
  await page.waitForSelector(".ex-toma");
  const orden2 = await page.locator(".ex-pregunta").evaluateAll((l) => l.map((e) => e.id));
  const despues = await intentoDe(ANA);
  check("recargar conserva respuestas, orden y vencimiento", JSON.stringify(orden) === JSON.stringify(orden2) && Object.keys(despues.respuestas).length === 8 && despues.vence === antes.vence, `${Object.keys(despues.respuestas).length} respuestas`);
  check("registra la salida de la página", despues.eventos.some((e) => e.tipo === "salio") && despues.eventos.some((e) => e.tipo === "volvio"));
  check("marca la pregunta", (await page.locator(".ex-celda.marcada").count()) === 1);

  // El código se puede probar durante el examen.
  await page.locator("button:has-text('Probar mi código')").click();
  await page.locator(".ex-codigo .py-salida").waitFor({ timeout: 60000 });
  check("puede probar su código sin ver las pruebas ocultas", (await page.locator(".ex-codigo").innerText()).includes("ocultas"));

  // Enviar.
  await page.click(".ex-enviar");
  check("confirma antes de enviar", (await page.locator(".ex-modal").innerText()).includes("Respondiste todas"));
  await page.click(".ex-modal button:has-text('Sí, enviar')");
  await page.waitForSelector(".ex-resultado");
  await page.screenshot({ path: `${OUT}/examen-resultado.png`, fullPage: true });
  const resultado = await page.locator(".ex-nota").innerText();
  check("califica sola lo objetivo y deja el código por revisar", resultado.includes("70") && resultado.includes("100") && resultado.includes("1 por revisar"), resultado);
  check("permite un segundo intento", (await page.locator("button:has-text('Volver a intentar')").count()) === 1);
  check("muestra respuestas correctas según la configuración", (await page.locator(".ex-correcta").count()) >= 7);

  // --- Otra versión y envío automático ---
  await verExamenes(LUIS);
  await empezarSimulacro();
  await page.locator(".ex-compromiso input").check();
  await page.fill(".ex-codigo-acceso", "DEMO");
  await page.locator("button:has-text('Empezar el examen')").click();
  await page.waitForSelector(".ex-toma");
  const deLuis = await intentoDe(LUIS);
  const distinto = JSON.stringify(deLuis.version) !== JSON.stringify(inicial.version);
  check("otro estudiante recibe otra versión", distinto);
  const textoCuerpo = page.locator(".ex-pregunta").first();
  if ((await textoCuerpo.locator("input[type=radio]").count()) > 0) await textoCuerpo.locator("input[type=radio]").first().check();
  // Una prórroga dada durante el examen llega sin recargar y no la borra el guardado del estudiante.
  const d0 = await leer();
  d0.intentos.find((i) => i.correo === LUIS).vence = new Date(Date.now() + 2 * 3600_000).toISOString();
  await escribir(d0);
  await page.waitForFunction(() => /^\d:\d\d:\d\d$/.test(document.querySelector(".ex-reloj")?.textContent ?? ""), null, { timeout: 12000 });
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(200);
  check("la prórroga llega al estudiante y su guardado no la borra", new Date((await intentoDe(LUIS)).vence) > new Date(Date.now() + 3600_000), await page.locator(".ex-reloj").innerText());
  const d1 = await leer();
  d1.intentos.find((i) => i.correo === LUIS).vence = new Date(Date.now() - 1000).toISOString();
  await escribir(d1);
  await page.reload();
  await page.waitForSelector(".ex-resultado");
  const auto = await intentoDe(LUIS);
  check("un intento vencido se envía solo al reabrir", !!auto.enviado && auto.autoenviado === true && (await page.locator(".ex-intento-linea").innerText()).includes("se envió solo"));

  // Una pestaña vieja no puede cambiar nada después de enviado.
  check("Luis ya no tiene intentos en curso", (await page.locator(".ex-toma").count()) === 0);

  // --- Una pregunta a la vez, sin retroceder ---
  await verExamenes(MARTA);
  await page.click(".ex-fila:has-text('Lección corta')");
  await page.locator("button:has-text('Empezar el examen')").click();
  await page.waitForSelector(".ex-toma");
  check("muestra una pregunta a la vez", (await page.locator(".ex-pregunta").count()) === 1);
  const vistaVf = (await page.locator(".ex-pregunta").innerText()).includes("Una lista");
  if (vistaVf) await page.locator(".ex-opcion:has-text('Verdadero') input").check();
  else await page.fill(".ex-corta", "append");
  await page.click("button:has-text('Siguiente')");
  check("no puede volver a la anterior", (await page.locator("button:has-text('Anterior')").isDisabled()) && (await page.locator(".ex-celda").first().isDisabled()));
  if (vistaVf) await page.fill(".ex-corta", "APPEND ");
  else await page.locator(".ex-opcion:has-text('Verdadero') input").check();
  await page.click(".ex-enviar");
  await page.click(".ex-modal button:has-text('Sí, enviar')");
  await page.waitForSelector(".ex-nota");
  check("corrige sin distinguir mayúsculas ni espacios", (await page.locator(".ex-nota").innerText()).includes("10"), await page.locator(".ex-nota").innerText());

  // --- Profesor: moderar ---
  await abrirPanel();
  await tab("Exámenes");
  await page.click(".pf-tabla tbody tr:has-text('Simulacro') button:has-text('Moderar')");
  await page.waitForSelector("h2:has-text('Moderar')");
  const filaAna = page.locator(".pf-tabla tbody tr:has-text('Ana Demo')");
  check("moderar muestra las salidas de la página", (await filaAna.locator("td.ex-salidas").innerText()) !== "0");
  check("moderar avisa que una salida no prueba una falta", (await page.locator("main").innerText()).includes("no una prueba de falta"));
  await page.click("button:has-text('Ejecutar pruebas de código')");
  await page.waitForFunction(() => document.querySelector("[role=status]")?.textContent.includes("ejecutadas"), null, { timeout: 120000 });
  await page.waitForTimeout(300);
  const filaTexto = await filaAna.innerText();
  check("las pruebas ocultas completan la nota", filaTexto.includes("100 de 100"), filaTexto.replace(/\s+/g, " "));
  await page.screenshot({ path: `${OUT}/examen-moderar.png` });

  // Prórroga.
  const filaLuis = page.locator(".pf-tabla tbody tr:has-text('Luis Demo')");
  await filaLuis.locator("button:has-text('Prórroga')").click();
  await page.fill(".ex-prorroga label:has-text('Minutos extra') input", "10");
  await page.fill(".ex-prorroga label:has-text('Intentos extra') input", "1");
  await page.click(".ex-prorroga button:has-text('Guardar')");
  await page.waitForSelector(".pf-tabla tbody tr:has-text('+10 min')");

  // Calificar.
  await filaAna.locator("button:has-text('Calificar')").click();
  await page.waitForSelector(".pf-revision");
  check("el registro del intento está disponible", (await page.locator(".pr-referencia summary:has-text('Registro')").count()) === 1);
  await page.locator("input[aria-label='Puntos de la pregunta 8']").fill("20");
  await page.locator("input[aria-label='Comentario de la pregunta 8']").fill("Revisa los nombres de variables.");
  await page.locator("input[aria-label='Comentario de la pregunta 8']").blur();
  await page.waitForTimeout(200);
  await page.locator("input[aria-label='Ajuste de puntos']").fill("2");
  await page.locator("input[aria-label='Ajuste de puntos']").blur();
  await page.waitForTimeout(200);
  const conNota = await intentoDe(ANA);
  const pregunta8 = conNota.version[7].preguntaId;
  check("guarda puntos, comentario y ajuste", conNota.manual[pregunta8]?.puntos === 20 && conNota.manual[pregunta8]?.comentario.includes("nombres") && conNota.ajuste === 2);
  check("la nota refleja la corrección", (await page.locator("h2:has-text('Ana Demo') + span").innerText()).includes("92 de 100"), await page.locator("h2:has-text('Ana Demo') + span").innerText());
  await page.screenshot({ path: `${OUT}/examen-calificar.png`, fullPage: true });
  await page.click("button:has-text('Volver a moderar')");
  await page.click("button:has-text('Volver a exámenes')");
  await page.click(".pf-tabla tbody tr:has-text('Simulacro') button:has-text('Estadísticas')");
  await page.waitForSelector(".pf-datos");
  check("las estadísticas muestran entregas y aciertos", (await page.locator(".pf-datos").innerText()).includes("2") && (await page.locator(".ex-barra.correcta").count()) > 0);
  await page.screenshot({ path: `${OUT}/examen-estadisticas.png`, fullPage: true });
  await tab("Calificaciones");
  const notas = await page.locator(".pf-tabla").innerText();
  check("el examen aparece en calificaciones", notas.includes("Simulacro") && notas.includes("92"), notas.replace(/\s+/g, " ").slice(0, 120));

  // Regla del curso en una pregunta de código.
  const d2 = await leer();
  const conBreak = d2.intentos.find((i) => i.correo === ANA);
  const idCodigo = conBreak.version.find((v) => d2.examenes.find((e) => e.id === "demo-e1").grupos.flatMap((g) => g.preguntas).find((p) => p.id === v.preguntaId)?.tipo === "codigo").preguntaId;
  conBreak.respuestas[idCodigo] = "def contar_mayores(numeros, limite):\n    cantidad = 0\n    for numero in numeros:\n        if numero > limite:\n            cantidad = cantidad + 1\n        else:\n            pass\n    return cantidad";
  conBreak.manual = {};
  conBreak.codigo = {};
  conBreak.ajuste = 0;
  await escribir(d2);
  await page.reload();
  await page.waitForSelector(".sb-item");
  await page.waitForTimeout(800);
  await abrirCurso();
  await tab("Exámenes");
  await page.click(".pf-tabla tbody tr:has-text('Simulacro') button:has-text('Moderar')");
  await page.click("button:has-text('Ejecutar pruebas de código')");
  await page.waitForFunction(() => document.querySelector("[role=status]")?.textContent.includes("ejecutadas"), null, { timeout: 120000 });
  check("usar pass no aprueba aunque la salida coincida", (await intentoDe(ANA)).codigo[idCodigo].aprobados === 0);

  // --- Estudiante: vuelve a ver y la prórroga surte efecto ---
  await verExamenes(LUIS);
  await empezarSimulacro();
  check("la prórroga da otro intento y más tiempo", (await page.locator("button:has-text('Volver a intentar')").count()) === 1 && (await page.locator(".ex-datos").innerText()).includes("55 minutos"));
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n")[0]);
  await page.screenshot({ path: `${OUT}/examen-error.png`, fullPage: true });
}
// Lo que un estudiante puede leer desde las herramientas de desarrollador.
try {
  await verComo(ANA);
  const crudo = await page.evaluate(async () => (await fetch("/api/datos")).text());
  check("nunca recibe el código de acceso ni las pruebas ocultas", !crudo.includes('"codigoAcceso"') && !crudo.includes('"esperada"'));
  const vista = JSON.parse(crudo);
  for (const e of vista.examenes) {
    const propios = vista.intentos.filter((i) => i.examenId === e.id);
    const texto = JSON.stringify(e);
    if (!propios.length) check(`sin empezar no recibe preguntas: ${e.titulo}`, e.grupos.every((g) => g.preguntas.length === 0));
    if (!e.verCorrectas || propios.some((i) => !i.enviado) || !propios.length) check(`sin permiso no recibe respuestas: ${e.titulo}`, !['"correcta"', '"aceptadas"', '"numerica"', '"distractores"', '"comentarioCorrecto"'].some((c) => texto.includes(c)));
  }
  const forzado = await page.evaluate(async () => (await fetch("/api/datos/guardarIntento", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: "x", examenId: "demo-e1", correo: "ana.demo@example.com", version: [], respuestas: {} }) })).status);
  check("un estudiante no puede fabricar un intento", forzado === 403);
  const noEmpieza = await page.evaluate(async () => (await fetch("/api/examen/iniciar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ examenId: "no-existe" }) })).status);
  check("no puede empezar un examen ajeno", noEmpieza === 404);
  const m = await page.evaluate(async () => (await fetch("/materia/ejercicios.json")).json());
  const casos = m.unidades.flatMap((u) => u.ejercicios);
  check("una traza no trae su respuesta", casos.filter((e) => e.tipo === "traza").every((e) => e.casos.every((c) => c.esperada === undefined)));
  check("solo llega la salida de ejemplo", casos.every((e) => e.casos.slice(1).every((c) => c.esperada === undefined)));
  check("los archivos privados siguen cerrados", (await page.evaluate(async () => (await fetch("/materia-profesor/soluciones.json")).status)) === 403 && (await page.evaluate(async () => (await fetch("/materia/ruta.json")).status)) === 404);
} catch (e) { check("comprobaciones de seguridad sin excepciones", false, e.message.split("\n")[0]); }
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
