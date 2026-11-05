// Prueba de punta a punta del acceso: sin registro, credenciales del profesor, primer ingreso, salir, Mi cuenta, 404 y páginas legales.
// Requiere el servidor de la materia. Uso: node scripts/e2e-sesion.mjs [url] [carpeta-capturas]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { apiPruebas, leerEstado } from "./e2e-ayuda-sesion.mjs";

const URL = process.argv[2] ?? "http://localhost:5180/";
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
// El rechazo de una contraseña no es un error de la app.
page.on("console", (m) => m.type() === "error" && !/status of 4\d\d/.test(m.text()) && errors.push(m.text()));
page.on("dialog", (d) => d.accept());

const PROFESOR = "profesor@example.com";
const CLAVE = "demo1234";
const campo = (n) => page.locator(`.ac-campo:has(> span:text-is("${n}")) input`);
const error = () => page.locator(".ac-error").innerText();
const entrar = async (correo, clave) => {
  await campo("Correo").fill(correo);
  await campo("Contraseña").fill(clave);
  await page.click(".ac-enviar");
};
const salir = async () => {
  await page.click(".sb-cuenta");
  await page.click(".sb-cuenta-menu button:has-text('Cerrar sesión')");
  await page.waitForSelector(".ac-pagina");
};

try {
  await page.goto(URL);
  await page.waitForSelector(".ac-pagina", { timeout: 60000 });
  await apiPruebas(page, "reiniciar");
  await page.reload();
  await page.waitForSelector(".ac-pagina");
  check("sin sesión solo se ve la pantalla de entrada", (await page.locator(".sidebar, .page-content, .sb-item").count()) === 0);
  check("la dirección es la de la entrada", (await page.evaluate(() => location.hash)) === "#/entrar");
  check("no se ofrece crear una cuenta", (await page.locator("h1").innerText()) === "Iniciar sesión" && (await page.locator("text=primera vez").count()) === 0 && (await campo("Nombre").count()) === 0);
  await page.screenshot({ path: `${OUT}/acceso-inicial.png` });
  await campo("Contraseña").fill("abc");
  check("la contraseña se muestra con un ojo, sin texto", (await page.locator(".ac-ojo svg").count()) === 1 && (await page.locator(".ac-ojo").innerText()) === "" && (await campo("Contraseña").getAttribute("type")) === "password");
  await page.click(".ac-ojo");
  check("el ojo revela la contraseña", (await campo("Contraseña").getAttribute("type")) === "text");
  await page.click(".ac-ojo");
  await entrar(PROFESOR, CLAVE);
  await page.waitForSelector(".tb");
  check("el profesor entra a su tablero", (await page.locator("h1").innerText()) === "Mis cursos");

  const guardado = await leerEstado(page);
  check("la contraseña no se guarda en texto", !JSON.stringify(guardado).includes(CLAVE) && guardado.cuentas[PROFESOR].huella.length === 64);
  const navegador = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage, cookies: document.cookie }));
  check("nada de la cuenta queda al alcance del navegador", !navegador.includes("huella") && !navegador.includes("adp_sesion"));
  check("muestra quién tiene la sesión", (await page.locator(".sb-cuenta").innerText()).includes("Profesor Demo"));
  const posiciones = await page.evaluate(() => { const t = (s) => document.querySelector(s).getBoundingClientRect().top; return [t(".sb-acciones"), t(".sb-cuenta")]; });
  check("el perfil queda debajo de Importar y Papelera", posiciones[1] > posiciones[0]);

  await page.reload();
  await page.waitForSelector(".sidebar");
  check("recargar conserva la sesión", (await page.locator(".ac-pagina").count()) === 0);

  // Crear datos: curso con una estudiante en su lista.
  await page.click(".sb-row:has-text('Mis cursos')");
  await page.click("button:has-text('Nuevo curso')");
  await page.fill(".hoja input[aria-label='Paralelo']", "Paralelo 1");
  await page.fill(".hoja input[aria-label='Periodo']", "2026");
  await page.click("button:has-text('Crear curso')");
  await page.click(".sb-curso-seccion:has-text('Estudiantes')");
  await page.fill(".py-entradas textarea", "Eva Paz <eva@example.com>");
  await page.click("button:has-text('Crear cuentas')");
  await page.waitForSelector(".cr-panel li:has-text('eva@example.com')");
  const claveTemporal = await page.locator(".cr-panel code").innerText();
  check("el profesor recibe una contraseña temporal fuerte", /^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/.test(claveTemporal), claveTemporal);
  check("la temporal no queda guardada en texto", !JSON.stringify(await leerEstado(page)).includes(claveTemporal));
  await page.screenshot({ path: `${OUT}/credenciales.png` });
  await page.click(".cr-panel li button:has-text('Copiar')");
  await page.waitForFunction(() => document.querySelector(".cr-panel li button")?.textContent === "Copiado");
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  check("un botón copia correo, contraseña y dirección", copiado.includes("Correo: eva@example.com") && copiado.includes(`Contraseña: ${claveTemporal}`) && /Entrada: https?:\/\/\S+/.test(copiado), copiado);
  check("el curso muestra quién no ha entrado", (await page.locator(".pf-tabla tbody tr:has-text('Eva Paz')").innerText()).includes("Sin primer ingreso"));

  // Salir: ya no se ve nada, ni con Atrás.
  await salir();
  check("cerrar sesión lleva a la entrada", (await page.locator("h1").innerText()) === "Iniciar sesión");
  check("cerrar sesión cambia la dirección", (await page.evaluate(() => location.hash)) === "#/entrar", await page.evaluate(() => location.hash));
  await page.goBack();
  await page.waitForTimeout(300);
  check("Atrás no recupera la sesión", (await page.locator(".ac-pagina").count()) === 1 && (await page.locator(".sidebar").count()) === 0 && (await page.evaluate(() => location.hash)) === "#/entrar");
  await page.reload();
  await page.waitForSelector(".ac-pagina");
  check("recargar tampoco", (await page.locator(".sidebar").count()) === 0);
  await page.screenshot({ path: `${OUT}/acceso-entrar.png` });
  // Tema en la entrada: el oscuro no debe quedar sobre fondo claro.
  const fondo = () => page.locator(".ac-pagina").evaluate((e) => getComputedStyle(e).backgroundImage);
  const temaInicial = await page.evaluate(() => document.documentElement.dataset.theme ?? "sistema");
  const fondoAntes = await fondo();
  await page.click(".ac-tema");
  await page.waitForTimeout(150);
  const fondoDespues = await fondo();
  check("la entrada cambia entre tema claro y oscuro", fondoAntes !== fondoDespues && (await page.evaluate(() => document.documentElement.dataset.theme)) !== temaInicial);
  const colorBase = await page.locator(".ac-pagina").evaluate((e) => getComputedStyle(e).backgroundColor);
  check("en tema oscuro el fondo es negro con azul", (await page.evaluate(() => document.documentElement.dataset.theme)) !== "dark" || (colorBase === "rgb(0, 0, 0)" && /radial-gradient/.test(fondoDespues)), colorBase);
  check("usa el logo correcto para el tema", (await page.locator(".ac-logo:visible").count()) === 1);
  await page.screenshot({ path: `${OUT}/acceso-otro-tema.png` });
  await page.click(".ac-tema");
  check("ya no se ofrece crear otro profesor", (await page.locator("text=cuenta del profesor").count()) === 0);

  // Errores de entrada.
  await entrar(PROFESOR, "mala-clave-1");
  await page.waitForSelector(".ac-error");
  const mala = await error();
  await entrar("nadie@example.com", "mala-clave-1");
  await page.waitForTimeout(600);
  check("el error no revela si el correo existe", mala === "Correo o contraseña incorrectos." && (await error()) === mala, mala);

  // Primer ingreso de un estudiante con la contraseña que le dio el profesor.
  await entrar("intruso@example.com", claveTemporal);
  await page.waitForFunction(() => document.querySelector(".ac-enviar")?.textContent === "Entrar" && document.querySelector(".ac-error"));
  check("un correo sin cuenta no entra", (await error()) === "Correo o contraseña incorrectos.");
  await entrar("EVA@example.com ", claveTemporal);
  await page.waitForFunction(() => document.querySelector("h1")?.textContent === "Crea tu contraseña");
  check("el primer ingreso obliga a crear una contraseña propia", (await page.locator(".sidebar").count()) === 0);
  await page.screenshot({ path: `${OUT}/primer-ingreso.png` });
  await campo("Contraseña temporal").fill(claveTemporal);
  const cumplidas = () => page.locator(".ac-reglas li.ok").count();
  check("muestra los requisitos", (await page.locator(".ac-reglas li").count()) === 5 && (await cumplidas()) === 0);
  await campo("Repite la contraseña nueva").fill("corta1");
  await campo("Contraseña nueva").fill("corta1");
  check("una contraseña corta no se puede guardar", await page.locator(".ac-enviar").isDisabled());
  await campo("Contraseña nueva").fill("solamenteminusculas");
  check("marca lo que falta", (await cumplidas()) === 3 && (await page.locator(".ac-enviar").isDisabled()), String(await cumplidas()));
  await campo("Contraseña nueva").fill("Password12345");
  check("rechaza una contraseña fácil de adivinar", await page.locator(".ac-enviar").isDisabled());
  const rechazo = await page.evaluate(async (c) => {
    const r = await fetch("/api/clave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actual: c, nueva: "corta1" }) });
    return { estado: r.status, error: (await r.json()).error };
  }, claveTemporal);
  check("el servidor también exige los requisitos", rechazo.estado === 400 && rechazo.error.includes("10 caracteres"), JSON.stringify(rechazo));
  const prohibido = await page.evaluate(async () => (await fetch("/api/datos")).status);
  check("sin cambiar la contraseña no se accede a los datos", prohibido === 403, String(prohibido));
  await campo("Contraseña nueva").fill("Clave-Segura-1");
  check("con todo cumplido se marca completo", (await cumplidas()) === 5);
  await campo("Repite la contraseña nueva").fill("otra-distinta-1");
  await page.click(".ac-enviar");
  await page.waitForFunction(() => document.querySelector(".ac-error")?.textContent.includes("no coinciden"));
  check("exige una contraseña fuerte y repetida igual", true);
  await campo("Repite la contraseña nueva").fill("Clave-Segura-1");
  await page.click(".ac-enviar");
  await page.waitForSelector(".tb");
  check("la estudiante crea su contraseña y entra", (await page.locator(".sb-cuenta").innerText()).includes("Eva Paz") && (await page.locator(".tb-tarjeta").count()) === 1);
  check("no ve el botón de crear cursos", (await page.locator("button:has-text('Nuevo curso')").count()) === 0);
  await salir();

  // Bloqueo por intentos.
  for (let i = 0; i < 5; i++) {
    await entrar("eva@example.com", `mala-${i}-xxxxx`);
    await page.waitForFunction(() => document.querySelector(".ac-enviar")?.textContent === "Entrar" && document.querySelector(".ac-error"));
  }
  await entrar("eva@example.com", "Clave-Segura-1");
  await page.waitForFunction(() => document.querySelector(".ac-error")?.textContent.includes("Espera"));
  check("demasiados intentos obligan a esperar, aun con la clave correcta", (await error()).includes("Espera"), await error());
  await page.reload();
  await page.waitForSelector(".ac-pagina");
  await entrar("eva@example.com", "Clave-Segura-1");
  await page.waitForFunction(() => document.querySelector(".ac-error")?.textContent.includes("Espera"));
  check("recargar no salta la espera", true);
  await apiPruebas(page, "limpiar-fallos");
  await page.reload();
  await page.waitForSelector(".ac-pagina");

  // Olvidé mi contraseña.
  await page.click("button:has-text('Olvidé mi contraseña')");
  check("explica cómo recuperar el acceso", (await page.locator(".ac-tarjeta").innerText()).includes("restablezca"));
  await page.click("button:has-text('Volver a iniciar sesión')");

  // Mi cuenta.
  await entrar("eva@example.com", "Clave-Segura-1");
  await page.waitForSelector(".tb");
  await page.click(".sb-cuenta");
  await page.click(".sb-cuenta-menu button:has-text('Mi cuenta')");
  await page.waitForSelector(".ac-cuenta");
  await page.screenshot({ path: `${OUT}/mi-cuenta.png` });
  await campo("Contraseña actual").fill("equivocada-1");
  await campo("Contraseña nueva").fill("Nueva-Segura-2");
  await campo("Repite la contraseña nueva").fill("Nueva-Segura-2");
  await page.click("button:has-text('Cambiar contraseña')");
  await page.waitForSelector(".ac-error");
  check("cambiar la contraseña exige la actual", (await error()).includes("actual"));
  await campo("Contraseña actual").fill("Clave-Segura-1");
  await page.click("button:has-text('Cambiar contraseña')");
  await page.waitForFunction(() => document.querySelector(".toast")?.textContent.includes("actualizada"), null, { timeout: 15000 });
  await page.fill(".ac-cuenta label:has-text('Nombre') input", "Eva María Paz");
  await page.click("button:has-text('Guardar nombre')");
  await page.waitForFunction(() => document.querySelector(".sb-cuenta")?.textContent.includes("Eva María"));
  await page.locator(".ac-cuenta > button:has-text('Cerrar sesión')").click();
  await page.waitForSelector(".ac-pagina");
  await entrar("eva@example.com", "Clave-Segura-1");
  await page.waitForSelector(".ac-error");
  await entrar("eva@example.com", "Nueva-Segura-2");
  await page.waitForSelector(".tb");
  check("la contraseña nueva reemplaza a la anterior", true);

  // Dos pestañas: salir en una cierra la otra.
  const otra = await ctx.newPage();
  await otra.goto(URL);
  await otra.waitForSelector(".sidebar");
  await salir();
  await otra.waitForSelector(".ac-pagina", { timeout: 5000 });
  check("cerrar sesión también cierra las demás pestañas", (await otra.locator(".sidebar").count()) === 0);
  await otra.close();

  // Profesor restablece el acceso.
  await entrar(PROFESOR, CLAVE);
  await page.waitForSelector(".tb-tarjeta");
  await page.locator(".tb-tarjeta .tb-abrir").click();
  await page.click(".sb-curso-seccion:has-text('Estudiantes')");
  const fila = page.locator(".pf-tabla tbody tr:has-text('Eva Paz')");
  await fila.locator("text=Activo").waitFor();
  check("el curso muestra el acceso activo", true);
  await fila.locator("button:has-text('Copiar credenciales')").click();
  await page.click(".dialog button:has-text('Reemplazar')");
  await page.waitForFunction(() => document.querySelector(".pf-tabla tbody")?.textContent.includes("Sin primer ingreso"));
  const otraTemporal = await page.locator(".cr-panel code").innerText();
  check("el botón rápido genera otra contraseña y la copia", otraTemporal !== claveTemporal && (await page.evaluate(() => navigator.clipboard.readText())).includes(otraTemporal));
  await salir();
  await entrar("eva@example.com", "Nueva-Segura-2");
  await page.waitForSelector(".ac-error");
  check("tras restablecer, la contraseña anterior deja de servir", true);
  await entrar("eva@example.com", otraTemporal);
  await page.waitForFunction(() => document.querySelector("h1")?.textContent === "Crea tu contraseña");
  await campo("Contraseña temporal").fill(otraTemporal);
  await campo("Contraseña nueva").fill("Tercera-Segura-3");
  await campo("Repite la contraseña nueva").fill("Tercera-Segura-3");
  await page.click(".ac-enviar");
  await page.waitForSelector(".tb");
  check("tras restablecer, la estudiante crea otra contraseña", (await page.locator(".tb-tarjeta").count()) === 1);

  // Direcciones que no existen.
  await page.evaluate(() => { location.hash = "#/curso/inexistente/inicio"; });
  await page.waitForSelector("text=Esta página no existe");
  check("un curso ajeno da 404", true);
  await page.evaluate(() => { location.hash = "#/no/existe"; });
  await page.waitForSelector(".nf");
  check("una dirección desconocida da 404", (await page.locator(".nf-codigo").innerText()) === "404");
  await page.screenshot({ path: `${OUT}/404.png` });

  // Sesión vencida por inactividad.
  await apiPruebas(page, "caducar", { correo: "eva@example.com" });
  await page.reload();
  await page.waitForSelector(".ac-pagina");
  check("la inactividad cierra la sesión y lo explica", (await page.locator(".ac-aviso").innerText()).includes("por seguridad"));

  // Páginas públicas y cabeceras.
  await page.click(".ac-legal button:has-text('Privacidad')");
  await page.waitForSelector(".lg-hoja h1:has-text('Política de privacidad')");
  check("la privacidad se lee sin sesión", (await page.evaluate(() => location.hash)) === "#/privacidad");
  await page.click(".lg-volver");
  await page.waitForSelector(".ac-pagina");
  await page.click(".ac-legal button:has-text('Términos')");
  await page.waitForSelector(".lg-hoja h1:has-text('Términos y condiciones')");
  const cab = (await page.request.get(URL)).headers();
  check("el servidor envía cabeceras de seguridad", cab["content-security-policy"]?.includes("frame-ancestors 'none'") && cab["x-content-type-options"] === "nosniff" && cab["x-frame-options"] === "DENY" && cab["referrer-policy"] === "no-referrer");
  check("sin selector de identidad", (await page.locator(".sb-demo").count()) === 0);
} catch (e) {
  check("ejecución sin excepciones", false, e.message.split("\n").slice(0, 3).join(" "));
  await page.screenshot({ path: `${OUT}/sesion-error.png`, fullPage: true });
}
check("sin errores en consola", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} comprobaciones superadas`);
process.exit(ok === results.length ? 0 : 1);
