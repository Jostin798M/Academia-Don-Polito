// Fracciones automáticas en las ecuaciones: «n/b» se escribe como \frac{n}{b} (n sobre b).
//
// Reglas (pensadas para escribir como en papel):
// - El numerador y el denominador llegan hasta un espacio, un operador (+ − = < > , …)
//   o el borde del grupo: «2x/3», «dy/dx», «x^2/2», «\sqrt{x}/2».
// - Unos paréntesis que rodean todo el operando se quitan: «(a+b)/(c-d)» → \frac{a+b}{c-d}.
// - «a/b/c» se agrupa por la izquierda: \frac{\frac{a}{b}}{c}.
// - «//» deja una barra normal, y el texto de \text{…} no se toca.

/** Comandos cuyo argumento es texto, no matemáticas. */
const TEXT_CMDS = new Set(["text", "textrm", "textbf", "textit", "textsf", "texttt", "mbox", "operatorname", "href", "url", "tag", "label", "ref", "mathrm", "begin", "end"]);

/** Comandos que separan operandos, como + o =. */
const OPERATOR_CMDS = new Set([
  "cdot", "times", "div", "pm", "mp", "ast", "star", "circ", "bullet", "oplus", "otimes", "cup", "cap", "wedge", "vee", "setminus",
  "leq", "le", "geq", "ge", "neq", "ne", "approx", "equiv", "sim", "simeq", "cong", "propto", "ll", "gg", "in", "notin", "ni",
  "subset", "subseteq", "supset", "supseteq", "to", "gets", "mapsto", "rightarrow", "leftarrow", "Rightarrow", "Leftarrow",
  "leftrightarrow", "Leftrightarrow", "implies", "iff", "mid", "parallel", "perp", "cdots", "ldots", "dots", "vdots", "ddots",
  "quad", "qquad", ",", ";", ":", "!", " ", "\\", "colon", "lt", "gt", "land", "lor", "neg", "forall", "exists",
]);

type Tok = { kind: "sep" | "atom" | "slash"; text: string; inner?: string };

/** Fin del grupo que empieza en `i` (con `open` en s[i]); respeta llaves y escapes. */
function matching(s: string, i: number, open: string, close: string): number {
  let depth = 0;
  for (let k = i; k < s.length; k++) {
    const ch = s[k];
    if (ch === "\\") {
      k++;
      continue;
    }
    if (ch === "{" && open !== "{") {
      const e = matching(s, k, "{", "}");
      if (e < 0) return -1;
      k = e;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close && --depth === 0) return k;
  }
  return -1;
}

/** \left … \right con anidamiento: devuelve el índice donde acaba el delimitador final. */
function matchingLeftRight(s: string, i: number): { innerStart: number; innerEnd: number; end: number } | null {
  const delim = (k: number) => {
    if (s[k] === "\\") {
      const m = /^\\([A-Za-z]+|.)/.exec(s.slice(k));
      return m ? m[0].length : 1;
    }
    return 1;
  };
  const innerStart = i + 5 + delim(i + 5);
  let depth = 1;
  for (let k = innerStart; k < s.length; k++) {
    if (s.startsWith("\\left", k) && !/[A-Za-z]/.test(s[k + 5] ?? "")) {
      depth++;
      k += 4;
    } else if (s.startsWith("\\right", k) && !/[A-Za-z]/.test(s[k + 6] ?? "")) {
      if (--depth === 0) return { innerStart, innerEnd: k, end: k + 6 + delim(k + 6) };
      k += 5;
    } else if (s[k] === "\\") k++;
  }
  return null;
}

function tokenize(s: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const attach = (text: string) => {
    const prev = out[out.length - 1];
    if (prev && prev.kind === "atom") {
      prev.text += text;
      prev.inner = undefined; // con exponente o subíndice ya no se le quitan paréntesis
    } else out.push({ kind: "atom", text });
  };
  /** Lee un argumento (grupo, comando o carácter) a partir de `k`. */
  const arg = (k: number): [string, number] => {
    if (s[k] === "{") {
      const e = matching(s, k, "{", "}");
      if (e > 0) return ["{" + slashToFrac(s.slice(k + 1, e)) + "}", e + 1];
    }
    if (s[k] === "\\") {
      const m = /^\\([A-Za-z]+|.)/.exec(s.slice(k));
      if (m) return [m[0], k + m[0].length];
    }
    return [s[k] ?? "", k + 1];
  };
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      let j = i;
      while (j < s.length && /\s/.test(s[j])) j++;
      out.push({ kind: "sep", text: s.slice(i, j) });
      i = j;
    } else if (ch === "\\") {
      if (s.startsWith("\\left", i) && !/[A-Za-z]/.test(s[i + 5] ?? "")) {
        const m = matchingLeftRight(s, i);
        if (m) {
          out.push({ kind: "atom", text: s.slice(i, m.innerStart) + slashToFrac(s.slice(m.innerStart, m.innerEnd)) + s.slice(m.innerEnd, m.end) });
          i = m.end;
          continue;
        }
      }
      const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i))!;
      const name = m[1];
      let text = m[0];
      i += m[0].length;
      if (OPERATOR_CMDS.has(name)) {
        out.push({ kind: "sep", text });
        continue;
      }
      // Argumentos pegados: \sqrt[3]{x}, \frac{a}{b}, \text{…} (este sin procesar).
      while (s[i] === "{" || s[i] === "[") {
        const close = s[i] === "{" ? "}" : "]";
        const e = matching(s, i, s[i], close);
        if (e < 0) break;
        const inner = s.slice(i + 1, e);
        text += s[i] + (TEXT_CMDS.has(name) ? inner : slashToFrac(inner)) + close;
        i = e + 1;
      }
      out.push({ kind: "atom", text });
    } else if (ch === "{" || ch === "(" || ch === "[") {
      const close = ch === "{" ? "}" : ch === "(" ? ")" : "]";
      const e = matching(s, i, ch, close);
      if (e < 0) {
        out.push({ kind: "atom", text: ch });
        i++;
        continue;
      }
      const inner = slashToFrac(s.slice(i + 1, e));
      out.push({ kind: "atom", text: ch + inner + close, inner: ch === "[" ? undefined : inner });
      i = e + 1;
    } else if (ch === "^" || ch === "_") {
      const [a, next] = arg(i + 1);
      attach(ch + a);
      i = next;
    } else if (ch === "'") {
      attach("'");
      i++;
    } else if (ch === "/") {
      if (s[i + 1] === "/") {
        out.push({ kind: "sep", text: "/" });
        i += 2;
      } else {
        out.push({ kind: "slash", text: "/" });
        i++;
      }
    } else if ("+-=<>,;:!|&*".includes(ch)) {
      out.push({ kind: "sep", text: ch });
      i++;
    } else {
      out.push({ kind: "atom", text: ch });
      i++;
    }
  }
  return out;
}

const operand = (run: Tok[]) => (run.length === 1 && run[0].inner !== undefined ? run[0].inner : run.map((t) => t.text).join(""));

export function slashToFrac(tex: string): string {
  if (!tex.includes("/")) return tex;
  const toks = tokenize(tex);
  const out: Tok[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.kind !== "slash") {
      out.push(t);
      continue;
    }
    let l = out.length;
    while (l > 0 && out[l - 1].kind === "atom") l--;
    let r = i + 1;
    while (r < toks.length && toks[r].kind === "atom") r++;
    const left = out.slice(l);
    const right = toks.slice(i + 1, r);
    if (!left.length || !right.length) {
      out.push(t);
      continue;
    }
    out.splice(l);
    out.push({ kind: "atom", text: `\\frac{${operand(left)}}{${operand(right)}}` });
    i = r - 1;
  }
  return out.map((t) => t.text).join("");
}
