// Catálogo de símbolos matemáticos para el editor de ecuaciones. `tex` es lo que se inserta;
// en las plantillas, «#» marca los huecos: el primero recibe la selección y el cursor.

export interface MathSymbol {
  tex: string;
  name: string;
  keys?: string;
}

export interface MathGroup {
  id: string;
  label: string;
  symbols: MathSymbol[];
}

const s = (tex: string, name: string, keys = ""): MathSymbol => ({ tex, name, keys });

export const MATH_GROUPS: MathGroup[] = [
  {
    id: "greek",
    label: "Griegas",
    symbols: [
      s("\\alpha", "alfa"), s("\\beta", "beta"), s("\\gamma", "gamma"), s("\\delta", "delta"), s("\\epsilon", "épsilon", "epsilon"),
      s("\\varepsilon", "épsilon (variante)", "epsilon"), s("\\zeta", "dseta", "zeta"), s("\\eta", "eta"), s("\\theta", "theta", "teta"),
      s("\\vartheta", "theta (variante)", "teta"), s("\\iota", "iota"), s("\\kappa", "kappa"), s("\\lambda", "lambda"), s("\\mu", "mu", "mi"),
      s("\\nu", "nu", "ni"), s("\\xi", "xi"), s("\\pi", "pi"), s("\\rho", "rho", "ro"), s("\\sigma", "sigma"), s("\\tau", "tau"),
      s("\\upsilon", "ípsilon", "upsilon"), s("\\phi", "fi", "phi"), s("\\varphi", "fi (variante)", "phi"), s("\\chi", "ji", "chi"),
      s("\\psi", "psi"), s("\\omega", "omega"),
      s("\\Gamma", "Gamma mayúscula"), s("\\Delta", "Delta mayúscula", "incremento"), s("\\Theta", "Theta mayúscula"), s("\\Lambda", "Lambda mayúscula"),
      s("\\Xi", "Xi mayúscula"), s("\\Pi", "Pi mayúscula", "productorio"), s("\\Sigma", "Sigma mayúscula", "sumatorio"), s("\\Upsilon", "Ípsilon mayúscula"),
      s("\\Phi", "Fi mayúscula"), s("\\Psi", "Psi mayúscula"), s("\\Omega", "Omega mayúscula", "ohmio"),
    ],
  },
  {
    id: "ops",
    label: "Operadores",
    symbols: [
      s("+", "más"), s("-", "menos"), s("\\times", "por", "multiplicación"), s("\\div", "entre", "división"), s("\\cdot", "punto", "producto"),
      s("\\pm", "más-menos"), s("\\mp", "menos-más"), s("\\ast", "asterisco"), s("\\circ", "composición", "círculo grado"), s("\\bullet", "punto grueso"),
      s("\\oplus", "suma directa"), s("\\otimes", "producto tensorial"), s("=", "igual"), s("\\neq", "distinto", "diferente no igual"),
      s("\\approx", "aproximadamente"), s("\\equiv", "equivalente", "congruente idéntico"), s("\\sim", "semejante", "distribuido"),
      s("\\cong", "congruente", "isomorfo"), s("\\propto", "proporcional"), s("<", "menor"), s(">", "mayor"), s("\\leq", "menor o igual"),
      s("\\geq", "mayor o igual"), s("\\ll", "mucho menor"), s("\\gg", "mucho mayor"), s("\\%", "por ciento"), s("^{\\circ}", "grados"),
      s("!", "factorial"),
    ],
  },
  {
    id: "sets",
    label: "Conjuntos y lógica",
    symbols: [
      s("\\in", "pertenece"), s("\\notin", "no pertenece"), s("\\subset", "subconjunto"), s("\\subseteq", "subconjunto o igual"),
      s("\\supset", "superconjunto"), s("\\cup", "unión"), s("\\cap", "intersección"), s("\\setminus", "diferencia de conjuntos"),
      s("\\emptyset", "vacío", "conjunto vacío"), s("\\mathbb{N}", "naturales"), s("\\mathbb{Z}", "enteros"), s("\\mathbb{Q}", "racionales"),
      s("\\mathbb{R}", "reales"), s("\\mathbb{C}", "complejos"), s("\\forall", "para todo"), s("\\exists", "existe"), s("\\nexists", "no existe"),
      s("\\neg", "no", "negación"), s("\\land", "y", "conjunción"), s("\\lor", "o", "disyunción"), s("\\implies", "implica"),
      s("\\iff", "si y solo si", "equivalencia"), s("\\therefore", "por tanto"), s("\\because", "porque"), s("\\{ # \\}", "llaves", "conjunto"),
    ],
  },
  {
    id: "calc",
    label: "Cálculo",
    symbols: [
      s("\\sum_{#}^{#}", "sumatorio", "suma sigma"), s("\\prod_{#}^{#}", "productorio"), s("\\int", "integral"), s("\\int_{#}^{#}", "integral definida"),
      s("\\iint", "integral doble"), s("\\oint", "integral de línea"), s("\\lim_{# \\to #}", "límite"), s("\\frac{d}{dx}", "derivada"),
      s("\\frac{\\partial #}{\\partial #}", "derivada parcial"), s("\\partial", "parcial"), s("\\nabla", "nabla", "gradiente"), s("\\infty", "infinito"),
      s("f'(x)", "prima", "derivada"), s("\\Delta x", "incremento"), s("\\log", "logaritmo"), s("\\ln", "logaritmo natural"), s("\\sin", "seno"),
      s("\\cos", "coseno"), s("\\tan", "tangente"), s("e^{#}", "exponencial"),
    ],
  },
  {
    id: "arrows",
    label: "Flechas",
    symbols: [
      s("\\to", "tiende a", "flecha derecha"), s("\\leftarrow", "flecha izquierda"), s("\\leftrightarrow", "doble flecha"), s("\\Rightarrow", "implica (flecha)"),
      s("\\Leftarrow", "flecha doble izquierda"), s("\\Leftrightarrow", "equivale (flecha)"), s("\\mapsto", "se aplica en"), s("\\uparrow", "flecha arriba"),
      s("\\downarrow", "flecha abajo"), s("\\longrightarrow", "flecha larga"), s("\\nearrow", "flecha diagonal"), s("\\rightleftharpoons", "equilibrio", "química"),
    ],
  },
  {
    id: "struct",
    label: "Estructuras",
    symbols: [
      s("\\frac{#}{#}", "fracción", "división"), s("\\sqrt{#}", "raíz cuadrada"), s("\\sqrt[#]{#}", "raíz n-ésima"), s("#^{#}", "potencia", "exponente"),
      s("#_{#}", "subíndice"), s("#_{#}^{#}", "subíndice y potencia"), s("\\binom{#}{#}", "combinatorio", "binomio"), s("\\vec{#}", "vector"),
      s("\\overline{#}", "barra", "media conjugado"), s("\\hat{#}", "sombrero", "estimador"), s("\\dot{#}", "punto (derivada temporal)"),
      s("\\left| # \\right|", "valor absoluto"), s("\\left( # \\right)", "paréntesis"), s("\\left[ # \\right]", "corchetes"),
      s("\\begin{pmatrix} # & # \\\\ # & # \\end{pmatrix}", "matriz 2×2"), s("\\begin{vmatrix} # & # \\\\ # & # \\end{vmatrix}", "determinante"),
      s("\\begin{cases} # & \\text{si } # \\\\ # & \\text{si no} \\end{cases}", "por casos", "función a trozos"),
      s("\\begin{aligned} # &= # \\\\ &= # \\end{aligned}", "ecuaciones alineadas", "sistema"), s("\\text{#}", "texto"),
    ],
  },
];

/** Vista previa: los huecos se ven como un cuadrado. */
export const previewTex = (tex: string) => tex.replace(/\\text\{#\}/g, "\\text{texto}").replace(/#/g, "\\square");

/**
 * Inserta `tex` en `value` sustituyendo [start, end). La selección va al primer hueco y el cursor
 * queda en el siguiente hueco libre (o al final). Devuelve el texto nuevo y la posición del cursor.
 */
export function insertTemplate(value: string, start: number, end: number, tex: string): { value: string; caret: number } {
  const selected = value.slice(start, end);
  let t = tex;
  const before = value.slice(0, start);
  const after = value.slice(end);
  // Un comando como \alpha pegado a una letra se uniría con ella (\alphax): se deja un espacio.
  if (/\\[A-Za-z]+$/.test(t) && /^[A-Za-z]/.test(after)) t += " ";
  const holes: number[] = [];
  let out = "";
  for (const ch of t) {
    if (ch === "#") {
      holes.push(out.length);
      continue;
    }
    out += ch;
  }
  if (selected && holes.length) {
    out = out.slice(0, holes[0]) + selected + out.slice(holes[0]);
    for (let i = 1; i < holes.length; i++) holes[i] += selected.length;
    holes.shift();
  }
  const caret = before.length + (holes.length ? holes[0] : out.length);
  return { value: before + out + after, caret };
}

export function searchSymbols(q: string): MathSymbol[] {
  const n = (x: string) => x.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const t = n(q.trim());
  if (!t) return [];
  return MATH_GROUPS.flatMap((g) => g.symbols).filter((x) => n(`${x.name} ${x.keys ?? ""} ${x.tex}`).includes(t));
}
