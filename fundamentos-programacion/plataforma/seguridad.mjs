// Cabeceras de seguridad. Bloquean incrustar la página, adivinar tipos de archivo y cargar scripts de otros orígenes.
// En desarrollo, Vite necesita scripts en línea y su conexión de recarga; en producción se quitan con `produccion: true`.
// El compilador de PDF (Typst) necesita evaluar código: se le permite solo a su worker, nunca a la página.
export const esWorkerPdf = (url = "") => /\/src\/pdf\/worker\.ts/.test(url);

export function cabeceras({ produccion = false, motorPdf = false, hashes = [] } = {}) {
  const csp = [
    "default-src 'self'",
    // Pyodide se carga desde este CDN, con versión fija, y necesita compilar WebAssembly.
    `script-src 'self' ${produccion ? hashes.map((h) => `'sha256-${h}' `).join("") : "'unsafe-inline' "}${motorPdf ? "'unsafe-eval' " : ""}'wasm-unsafe-eval' https://cdn.jsdelivr.net`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' https://cdn.jsdelivr.net${produccion ? "" : " ws:"}`,
    "worker-src 'self' blob:",
    "media-src 'self' https:",
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
  return {
    "Content-Security-Policy": csp,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    
  };
}
