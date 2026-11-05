// Ayudas de las pruebas: entran con la cuenta de prueba del profesor y cambian de persona entrando y saliendo de verdad.
export const CORREO_PROFESOR = "profesor@example.com";
export const CLAVE_PRUEBA = "demo1234";

const campo = (page, n) => page.locator(`.ac-campo:has(> span:text-is("${n}")) input`);

/** Empieza con datos limpios y deja la sesión del profesor iniciada. */
export async function prepararProfesor(page) {
  await page.waitForSelector(".ac-pagina", { timeout: 60000 });
  await apiPruebas(page, "reiniciar");
  await page.reload();
  await page.waitForSelector(".ac-pagina");
  await campo(page, "Correo").fill(CORREO_PROFESOR);
  await campo(page, "Contraseña").fill(CLAVE_PRUEBA);
  await page.click(".ac-enviar");
  await page.waitForSelector(".tb");
}

/** Pedidos solo disponibles en el servidor de pruebas. */
export async function apiPruebas(page, ruta, cuerpo = {}) {
  const r = await page.request.post(new URL(`/api/_pruebas/${ruta}`, page.url()).href, { data: cuerpo, headers: { "Content-Type": "application/json" } });
  if (!r.ok()) throw new Error(`${ruta}: ${r.status()}`);
  return r.json();
}

export async function leerEstado(page) {
  return (await page.request.get(new URL("/api/_pruebas/estado", page.url()).href)).json();
}

/** Abre el curso en la barra: viene plegado. */
export async function abrirCursoEnBarra(page) {
  const plegado = page.locator(".sb-curso-nombre[aria-expanded='false']").first();
  if (await plegado.count()) await plegado.click();
  await page.waitForSelector(".sb-plegable.abierto");
}

/** Atajo de las pruebas: fija la contraseña de un estudiante para no repetir el primer ingreso (eso lo prueba e2e-sesion). */
const fijarClave = (page, correo) => apiPruebas(page, "clave", { correo, clave: CLAVE_PRUEBA });

async function salir(page) {
  if (await page.locator(".sb-cuenta").count()) {
    await page.click(".sb-cuenta");
    await page.click(".sb-cuenta-menu button:has-text('Cerrar sesión')");
  }
  await page.waitForSelector(".ac-pagina");
  await page.waitForSelector(".sesion-transicion", { state: "detached" });
}

/** Sale y entra como otra persona. */
export async function entrarComo(page, correo) {
  await salir(page);
  const destino = correo === "profesor" ? CORREO_PROFESOR : correo;
  if (correo !== "profesor") await fijarClave(page, destino);
  await campo(page, "Correo").fill(destino);
  await campo(page, "Contraseña").fill(CLAVE_PRUEBA);
  await page.click(".ac-enviar");
  await page.waitForSelector(".tb");
}
