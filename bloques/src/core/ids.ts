export function uuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // Respaldo para contextos no seguros (http en LAN).
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Id corto para opciones de select y propiedades. */
export function shortId(): string {
  return uuid().replace(/-/g, "").slice(0, 8);
}
