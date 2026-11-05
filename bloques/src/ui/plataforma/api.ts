// Pedidos al servidor de la plataforma. La sesión va en una cookie que el código de la página no puede leer.
export class ErrorApi extends Error {
  constructor(
    public estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

export async function api<T = unknown>(ruta: string, cuerpo?: unknown): Promise<T> {
  const r = await fetch(ruta, {
    method: cuerpo === undefined ? "GET" : "POST",
    credentials: "same-origin",
    headers: cuerpo === undefined ? undefined : { "Content-Type": "application/json" },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const datos = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) {
    if (r.status === 401) window.dispatchEvent(new Event("sesion-caducada"));
    throw new ErrorApi(r.status, datos.error ?? "No se pudo completar. Inténtalo otra vez.");
  }
  return datos;
}
