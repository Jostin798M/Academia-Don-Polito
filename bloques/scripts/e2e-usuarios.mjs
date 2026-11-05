// Prueba de punta a punta de la creación de usuarios y de copiar credenciales.
// Requiere el servidor de la materia con PRUEBAS=1. Uso: node scripts/e2e-usuarios.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { CLAVE_PRUEBA, CORREO_PROFESOR, leerEstado, prepararProfesor } from "./e2e-ayuda-sesion.mjs";

const URL = process.argv[2] ?? "http://localhost:5181/";
const OUT = process.argv[3] ?? "e2e-shots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/brave", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1300, height: 900 } });
await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && errors.push(m.text()));
const campo = (n, p = page) => p.locator(`.ac-campo:has(> span:text-is("${n}")) input`);
const portapapeles = () => page.evaluate(() => navigator.clipboard.readText());
const fila = (t, p = page) => p.locator(".us-fila", { hasText: t });
const claveEn = (texto, correo) => new RegExp(`Correo: ${correo}\\nContraseña: (\\S+)`).exec(texto)?.[1];
const entrar = async (correo, clave, p = page) => {
  await campo("Correo", p).fill(correo);
  await campo("Contraseña", p).fill(clave);
  await p.click(".ac-enviar");
};
const salir = async () => {
  await page.click(".sb-cuenta");
  await page.click(".sb-cuenta-menu button:has-text('Cerrar sesión')");
  await page.waitForSelector(".ac-pagina");
  await page.waitForSelector(".sesion-transicion", { state: "detached" });
};

try {
  await page.goto(URL);
  await prepararProfesor(page);
  await page.click(".sb-row:has-text('Usuarios')");
  await page.waitForSelector(".us");
  check("el profesor tiene una sección de usuarios", (await page.evaluate(() => location.hash)) === "#/usuarios");
  check("sin correos no se puede crear", await page.locator("button:has-text('Crear usuario')").isDisabled());

  // Un solo correo.
  await page.fill(".us-campo textarea", "maria.rodriguez@espol.edu.ec");
  check("cuenta los correos mientras se escribe", (await page.locator(".us-pie .muted").innerText()).includes("1 correo válido"));
  await page.click("button:has-text('Crear usuario')");
  await fila("maria.rodriguez@espol.edu.ec").waitFor();
  check("con un solo correo se genera un usuario", (await page.locator(".us-fila").count()) === 2);
  check("el nombre sale del correo", (await fila("maria.rodriguez@espol.edu.ec").innerText()).includes("Maria Rodriguez"));

  // Una lista mezclada.
  await page.fill(".us-campo textarea", "ana@espol.edu.ec\nLuis Paz <luis@espol.edu.ec>\nmarta@espol.edu.ec, Marta Vera\npedro@espol.edu.ec carla@espol.edu.ec; sofia@espol.edu.ec\nmal-correo\nana@espol.edu.ec\nMARIA.RODRIGUEZ@espol.edu.ec\n" + CORREO_PROFESOR);
  check("cuenta válidos y errores", (await page.locator(".us-pie .muted").innerText()).includes("8 correos válidos · 1 con error"), await page.locator(".us-pie .muted").innerText());
  await page.click("button:has-text('Crear 8 usuarios')");
  await page.waitForSelector(".us-resultado:has-text('6 usuarios creados')");
  const res = await page.locator(".us-resultado").innerText();
  check("explica lo que no se creó", res.includes("1 ya tenía cuenta") && res.includes("1 con correo inválido") && res.includes("tu propia cuenta"), res.replace(/\n/g, " | "));
  check("los correos inválidos quedan para corregir", (await page.inputValue(".us-campo textarea")) === "mal-correo");
  check("la lista tiene a todos, sin repetidos, y tu cuenta", (await page.locator(".us-fila").count()) === 8);
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${OUT}/usuarios.png`, fullPage: true });

  // Copiar una.
  const copiarDe = (t) => fila(t).locator("button:has-text('Copiar credenciales')");
  await copiarDe("ana@espol.edu.ec").click();
  await fila("ana@espol.edu.ec").locator("button:has-text('Copiadas')").waitFor();
  const unaVez = await portapapeles();
  const claveAna = claveEn(unaVez, "ana@espol.edu.ec");
  check("el botón de cada fila copia su credencial", !!claveAna && /Entrada: https?:\/\/\S+/.test(unaVez) && !unaVez.includes("luis@"), unaVez.replace(/\n/g, " | "));
  await page.waitForTimeout(100);
  await copiarDe("ana@espol.edu.ec").click();
  await page.waitForTimeout(150);
  check("copiar dos veces no cambia la contraseña", claveEn(await portapapeles(), "ana@espol.edu.ec") === claveAna);

  // Ver una.
  check("la contraseña está oculta por defecto", (await fila("ana@espol.edu.ec").locator("code").innerText()).includes("•"));
  await fila("ana@espol.edu.ec").locator(".ac-ojo").click();
  await page.waitForFunction((c) => [...document.querySelectorAll(".us-fila code")].some((e) => e.textContent === c), claveAna);
  check("el ojo la revela", true);

  // Copiar todas.
  await page.click("button:has-text('Copiar todas las credenciales (7)')");
  await page.waitForTimeout(250);
  const todas = await portapapeles();
  const correos = ["maria.rodriguez", "ana", "luis", "marta", "pedro", "carla", "sofia"];
  check("copiar todas incluye a cada persona", correos.every((c) => !!claveEn(todas, `${c}@espol.edu.ec`)), `${(todas.match(/Correo:/g) ?? []).length} credenciales`);
  check("copiar todas respeta las contraseñas vigentes", claveEn(todas, "ana@espol.edu.ec") === claveAna);
  check("las contraseñas son distintas", new Set(correos.map((c) => claveEn(todas, `${c}@espol.edu.ec`))).size === 7);
  const guardado = JSON.stringify(await leerEstado(page)) + (await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })));
  check("ninguna contraseña queda guardada en texto", correos.every((c) => !guardado.includes(claveEn(todas, `${c}@espol.edu.ec`))));
  check("el texto copiado trae correo y contraseña", /Correo: ana@espol\.edu\.ec\nContraseña: \S+/.test(todas));

  // Sigue disponible al recargar y al volver a entrar.
  await page.reload();
  await page.waitForSelector(".us");
  await copiarDe("ana@espol.edu.ec").click();
  await page.waitForTimeout(250);
  check("recargar conserva la credencial", claveEn(await portapapeles(), "ana@espol.edu.ec") === claveAna);
  await salir();
  await entrar(CORREO_PROFESOR, CLAVE_PRUEBA);
  await page.waitForSelector(".tb");
  await page.click(".tb-hero button:has-text('Usuarios')");
  await page.waitForSelector(".us");
  await copiarDe("ana@espol.edu.ec").click();
  await page.waitForTimeout(250);
  check("volver a entrar conserva la credencial", claveEn(await portapapeles(), "ana@espol.edu.ec") === claveAna);

  await salir();

  // Una estudiante entra con lo copiado.
  await entrar("ana@espol.edu.ec", claveAna);
  await page.waitForFunction(() => document.querySelector("h1")?.textContent === "Crea tu contraseña");
  check("la credencial copiada sirve para entrar", true);
  await campo("Contraseña temporal").fill(claveAna);
  await campo("Contraseña nueva").fill("Mi-Clave-Propia-7");
  await campo("Repite la contraseña nueva").fill("Mi-Clave-Propia-7");
  await page.click(".ac-enviar");
  await page.waitForSelector(".tb");
  await page.evaluate(() => { location.hash = "#/usuarios"; });
  await page.waitForSelector(".nf");
  check("un estudiante no abre Usuarios", (await page.locator(".us").count()) === 0 && (await page.locator(".sb-row:has-text('Usuarios')").count()) === 0);
  await salir();
  await entrar(CORREO_PROFESOR, CLAVE_PRUEBA);
  await page.waitForSelector(".tb");
  await page.click(".sb-row:has-text('Usuarios')");
  await fila("ana@espol.edu.ec").waitFor();
  const filaAna = await fila("ana@espol.edu.ec").innerText();
  check("quien ya entró aparece como tal", filaAna.includes("Ya creó su contraseña") && filaAna.includes("Generar y copiar credenciales"));
  check("su contraseña temporal se borró", !(await leerEstado(page)).temporales["ana@espol.edu.ec"]);
  await page.click("button:has-text('Copiar todas las credenciales (6)')");
  await page.waitForTimeout(400);
  check("copiar todas omite a quien ya tiene contraseña propia", !(await portapapeles()).includes("ana@espol.edu.ec"));
  await fila("ana@espol.edu.ec").locator("button:has-text('Generar y copiar')").click();
  await page.click(".dialog button:has-text('Reemplazar')");
  await page.waitForFunction(() => [...document.querySelectorAll(".us-fila")].some((f) => f.textContent.includes("ana@espol.edu.ec") && f.textContent.includes("Copiar credenciales")));
  const reemplazo = claveEn(await portapapeles(), "ana@espol.edu.ec");
  check("nueva contraseña la genera y la copia", !!reemplazo && reemplazo !== claveAna);

  // Agregar a un curso.
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.click("button:has-text('Nuevo curso')");
  await page.fill(".hoja input[aria-label='Paralelo']", "Paralelo 1");
  await page.fill(".hoja input[aria-label='Periodo']", "2026");
  await page.click("button:has-text('Crear curso')");
  await page.waitForSelector(".cu-cab");
  await page.click(".sb-row:has-text('Usuarios')");
  await page.waitForSelector(".us");
  await page.locator(".us-crear select").selectOption({ index: 1 });
  await page.fill(".us-campo textarea", "pedro@espol.edu.ec\nnuevo@espol.edu.ec");
  await page.click("button:has-text('Crear 2 usuarios')");
  await page.waitForSelector(".us-resultado:has-text('1 usuario creado')");
  check("agrega al curso elegido", (await fila("nuevo@espol.edu.ec").innerText()).includes("Paralelo 1") && (await fila("pedro@espol.edu.ec").innerText()).includes("Paralelo 1"));
  await page.click(".us-resultado button:has-text('Copiar credenciales')");
  await page.waitForTimeout(250);
  const soloNueva = await portapapeles();
  check("el resultado copia solo lo recién creado", soloNueva.includes("nuevo@espol.edu.ec") && !soloNueva.includes("pedro@"));

  // Buscar y eliminar.
  await page.fill(".us-buscar", "carla");
  check("buscar filtra la lista", (await page.locator(".us-fila").count()) === 1);
  await fila("carla@espol.edu.ec").locator("button:has-text('Eliminar')").click();
  await page.click(".dialog button:has-text('Eliminar')");
  await page.waitForFunction(() => !document.querySelector(".us-fila"));
  await page.fill(".us-buscar", "");
  check("eliminar quita la cuenta", (await fila("carla@espol.edu.ec").count()) === 0 && !(await leerEstado(page)).cuentas["carla@espol.edu.ec"]);
  const claveCarla = claveEn(todas, "carla@espol.edu.ec");
  await salir();
  await entrar("carla@espol.edu.ec", claveCarla);
  await page.waitForSelector(".ac-error");
  check("una cuenta eliminada ya no entra", (await page.locator(".ac-error").innerText()).includes("incorrectos"));
  await entrar(CORREO_PROFESOR, CLAVE_PRUEBA);
  await page.waitForSelector(".tb");

  // Dispositivos: tres navegadores distintos para una misma cuenta.
  await page.click(".sb-row:has-text('Usuarios')");
  await fila("marta@espol.edu.ec").waitFor();
  check("sin sesión lo indica", (await fila("marta@espol.edu.ec").locator(".us-contador").innerText()).includes("Sin dispositivos"));
  check("tu cuenta cuenta este dispositivo", (await fila(CORREO_PROFESOR).locator(".us-contador").innerText()).includes("1 dispositivo"));
  await copiarDe("marta@espol.edu.ec").click();
  await page.waitForTimeout(250);
  const claveMarta = claveEn(await portapapeles(), "marta@espol.edu.ec");
  const contextos = [
    await browser.newContext({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }),
    await browser.newContext({ userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36" }),
  ];
  const primer = await contextos[0].newPage();
  await primer.goto(URL);
  await primer.waitForSelector(".ac-pagina");
  await entrar("marta@espol.edu.ec", claveMarta, primer);
  await primer.waitForFunction(() => document.querySelector("h1")?.textContent === "Crea tu contraseña");
  await campo("Contraseña temporal", primer).fill(claveMarta);
  await campo("Contraseña nueva", primer).fill("Propia-Segura-22");
  await campo("Repite la contraseña nueva", primer).fill("Propia-Segura-22");
  await primer.click(".ac-enviar");
  await primer.waitForSelector(".tb");
  const segundo = await contextos[1].newPage();
  await segundo.goto(URL);
  await segundo.waitForSelector(".ac-pagina");
  await entrar("marta@espol.edu.ec", "Propia-Segura-22", segundo);
  await segundo.waitForSelector(".tb");
  await page.reload();
  await fila("marta@espol.edu.ec").waitFor();
  const contador = fila("marta@espol.edu.ec").locator(".us-contador");
  await page.waitForFunction(() => [...document.querySelectorAll(".us-fila")].some((f) => f.textContent.includes("marta@") && f.textContent.includes("2 dispositivos")));
  check("cuenta los dispositivos de cada cuenta", (await contador.innerText()).includes("2 dispositivos"));
  const resumen = await page.locator(".us-resumen").innerText();
  check("el resumen suma los dispositivos conectados", /3\s+dispositivos conectados/.test(resumen) && /2\s+cuentas con sesión activa/.test(resumen), resumen.replace(/\n/g, " "));
  await contador.click();
  const detalle = await fila("marta@espol.edu.ec").locator(".us-dispositivos ul").innerText();
  check("identifica cada dispositivo", detalle.includes("Safari en iPhone") && detalle.includes("Chrome en Windows") && detalle.includes("Conectado ahora"), detalle.replace(/\n/g, " | "));
  await page.screenshot({ path: `${OUT}/usuarios-dispositivos.png` });
  await page.reload();
  await fila("marta@espol.edu.ec").locator(".us-contador").click();
  // Volver a entrar desde el mismo navegador no suma otro dispositivo.
  await segundo.evaluate(async () => { await fetch("/api/salir", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); });
  await segundo.reload();
  await segundo.waitForSelector(".ac-pagina");
  await entrar("marta@espol.edu.ec", "Propia-Segura-22", segundo);
  await segundo.waitForSelector(".tb");
  const usuarios = (await (await page.request.get(new globalThis.URL("/api/usuarios", page.url()).href)).json()).usuarios;
  check("volver a entrar desde el mismo navegador no suma otro", usuarios.find((u) => u.correo === "marta@espol.edu.ec").dispositivos.length === 2);
  await fila("marta@espol.edu.ec").locator(".us-dispositivos li", { hasText: "Safari en iPhone" }).locator("button:has-text('Cerrar sesión')").click();
  await primer.waitForSelector(".ac-pagina", { timeout: 30000 });
  check("el profesor puede cerrar la sesión de un dispositivo", (await primer.locator(".ac-aviso").innerText()).includes("por seguridad"));
  check("el otro dispositivo sigue dentro", (await segundo.evaluate(async () => (await (await fetch("/api/sesion")).json()).sesion?.correo)) === "marta@espol.edu.ec");

  // Historial: cerrar sesión no borra el dispositivo.
  await page.waitForFunction(() => [...document.querySelectorAll(".us-fila")].some((f) => f.textContent.includes("marta@") && f.textContent.includes("2 dispositivos · 1 con sesión")));
  const hist = fila("marta@espol.edu.ec").locator(".us-dispositivos li", { hasText: "Safari en iPhone" });
  check("el dispositivo sigue en el historial tras cerrar sesión", (await hist.innerText()).includes("Último uso"));
  const lista2 = (await (await page.request.get(new globalThis.URL("/api/usuarios", page.url()).href)).json()).usuarios.find((u) => u.correo === "marta@espol.edu.ec").historial;
  check("cuenta los accesos de cada dispositivo", lista2.find((h) => h.etiqueta === "Chrome en Windows").accesos >= 2, JSON.stringify(lista2));
  check("el resumen muestra el historial", /\d+\s+dispositivos en el historial/.test(await page.locator(".us-resumen").innerText()));
  await page.screenshot({ path: `${OUT}/usuarios-historial.png` });
  const chrome = lista2.find((h) => h.etiqueta === "Chrome en Windows").id;
  const noQuita = await page.evaluate(async (d) => (await fetch("/api/usuarios/dispositivo/olvidar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ correo: "marta@espol.edu.ec", dispositivo: d }) })).status, chrome);
  check("no se quita un dispositivo con sesión abierta", noQuita === 400);
  await hist.locator("button:has-text('Quitar')").click();
  await page.waitForFunction(() => [...document.querySelectorAll(".us-fila")].some((f) => f.textContent.includes("marta@") && f.textContent.includes("1 dispositivo · 1 con sesión")));
  check("el profesor puede quitarlo del historial", true);
  const propios = await segundo.evaluate(async () => (await (await fetch("/api/mis-dispositivos")).json()).dispositivos);
  check("el estudiante recibe solo su historial, sin identificadores", propios.length === 1 && !("id" in propios[0]), JSON.stringify(propios));
  check("un estudiante no puede quitar dispositivos", (await segundo.evaluate(async () => (await fetch("/api/usuarios/dispositivo/olvidar", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).status)) === 403);

  // Permisos en el servidor.
  const sinSesion = await contextos[0].request;
  const estadoDe = async (r) => (await r).status();
  const base = new globalThis.URL("/", page.url()).href;
  check("sin sesión no hay datos", (await estadoDe(sinSesion.get(`${base}api/datos`))) === 401 && (await estadoDe(sinSesion.get(`${base}api/usuarios`))) === 401);
  check("sin sesión no hay soluciones", (await estadoDe(sinSesion.get(`${base}materia-profesor/soluciones.json`))) === 403);
  const html = await (await sinSesion.get(base)).text();
  check("la página no incluye huellas ni cuentas", !html.includes("huella") && !html.includes(CORREO_PROFESOR));
  const comoEstudiante = await segundo.evaluate(async () => {
    const pedir = async (ruta, cuerpo) => (await fetch(ruta, cuerpo ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) } : undefined)).status;
    return {
      usuarios: await pedir("/api/usuarios"),
      soluciones: await pedir("/materia-profesor/soluciones.json"),
      crear: await pedir("/api/usuarios", { lista: [{ correo: "intruso@example.com", nombre: "x" }] }),
      credenciales: await pedir("/api/usuarios/credenciales", { correos: ["ana@espol.edu.ec"] }),
      curso: await pedir("/api/datos/guardarParalelo", { id: "x", estudiantes: [] }),
      entregaAjena: await pedir("/api/datos/guardarEntrega", { tareaId: "t", ejercicioId: "e", correo: "ana@espol.edu.ec", codigo: "" }),
      demo: await pedir("/api/demo", { accion: "borrar" }),
    };
  });
  check("un estudiante no puede usar nada del profesor", Object.values(comoEstudiante).every((x) => x === 403), JSON.stringify(comoEstudiante));
  const datosMarta = await segundo.evaluate(async () => JSON.stringify(await (await fetch("/api/datos")).json()));
  check("un estudiante no recibe correos de otros", !datosMarta.includes("ana@espol.edu.ec") && !datosMarta.includes("pedro@espol.edu.ec"));
  const externo = await page.evaluate(async () => (await fetch("/api/salir", { method: "POST", body: "{}" })).status);
  check("rechaza pedidos que no son JSON", externo === 415, String(externo));
  for (const c of contextos) await c.close();

  // Teléfono.
  const movil = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, storageState: await ctx.storageState() });
  const tel = await movil.newPage();
  await tel.goto(URL + "#/usuarios");
  await tel.waitForSelector(".us");
  await tel.waitForTimeout(400);
  const ancho = await tel.evaluate(() => { const m = document.querySelector(".main-scroll"); return `${m.scrollWidth}/${m.clientWidth}`; });
  check("en el teléfono no se desborda", ancho === "390/390", ancho);
  await tel.screenshot({ path: `${OUT}/usuarios-movil.png` });
  await tel.evaluate(() => document.querySelector(".us-lista").scrollIntoView());
  await tel.waitForTimeout(200);
  await tel.screenshot({ path: `${OUT}/usuarios-movil-lista.png` });
  await tel.tap(".nav-movil button:has-text('Apuntes')");
  await tel.waitForTimeout(400);
  await tel.screenshot({ path: `${OUT}/usuarios-movil-menu.png` });
  check("en el teléfono se llega desde el menú", await tel.locator(".sb-row:has-text('Usuarios')").isVisible());
  await movil.close();
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n").slice(0, 3).join(" "));
  await page.screenshot({ path: `${OUT}/usuarios-error.png`, fullPage: true });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
