// Funciones de referencia de un tema: solo lo que ya se vio. `origen` es el archivo fuente de sus ejercicios.
export function referenciaDelTema(base, tema, origen) {
  if (tema === 15) return [["NumPy", ["np.array(l)", "a.mean()", "a.max()", "a.argmax()", "a.sum()", "a[a > x]", "m[f, c]", "m.sum(axis=0)", "m.sum(axis=1)", "m.T"]]];
  if (origen === 1) return base.referencia.filter(([t]) => (t === "Cadenas" ? tema >= 4 : t === "Listas" || t === "random" ? tema >= 8 : t === "f-strings" ? tema >= 3 : t === "Conversión" ? tema >= 3 : true));
  // Los Temas 6 y 7 van antes de las listas y los bucles.
  if (origen === 2 && tema <= 7) return base.referencia.filter(([t]) => t !== "Listas").map(([t, l]) => [t, l.filter((x) => !/\\b(for|while)\\b|range|enumerate|x in l/.test(x))]).filter(([, l]) => l.length);
  return base.referencia;
}
