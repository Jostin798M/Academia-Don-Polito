// Requisitos de una contraseña. Los usa la pantalla para orientar y el servidor para exigirlos.
export const LARGO_MINIMO = 10;

const COMUNES = ["contrasena", "contraseña", "password", "qwerty", "123456", "espol", "fundamentos", "donpolito"];

export interface Regla {
  id: string;
  texto: string;
  cumple: (clave: string, correo: string) => boolean;
}

export const REGLAS: Regla[] = [
  { id: "largo", texto: `Al menos ${LARGO_MINIMO} caracteres`, cumple: (c) => c.length >= LARGO_MINIMO },
  { id: "mayuscula", texto: "Una letra mayúscula", cumple: (c) => /\p{Lu}/u.test(c) },
  { id: "minuscula", texto: "Una letra minúscula", cumple: (c) => /\p{Ll}/u.test(c) },
  { id: "numero", texto: "Un número", cumple: (c) => /\d/.test(c) },
  {
    id: "propia",
    texto: "Que no sea fácil de adivinar ni contenga tu correo",
    cumple: (c, correo) => {
      const t = c.toLowerCase();
      const usuario = correo.split("@")[0].toLowerCase();
      if (usuario.length >= 5 && t.includes(usuario)) return false;
      return c.length > 0 && !COMUNES.some((x) => t.includes(x));
    },
  },
];

/** El primer requisito que falta, o null si cumple todos. */
export function validarClave(clave: string, correo = ""): string | null {
  const falta = REGLAS.find((r) => !r.cumple(clave, correo));
  return falta ? `La contraseña debe cumplir: ${falta.texto.toLowerCase()}.` : null;
}
