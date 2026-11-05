// Lenguaje «Pseudocódigo» para el bloque de código: estilo PSeInt en español y el
// pseudocódigo habitual en inglés. Una sola lista de palabras alimenta el resaltado en
// pantalla (highlight.js) y en el PDF (sintaxis .sublime-syntax para Typst).

import type { HLJSApi, Language } from "highlight.js";

export const PSEUDO_KEYWORDS = [
  // Español (PSeInt y libros de texto)
  "algoritmo", "finalgoritmo", "proceso", "finproceso", "subproceso", "finsubproceso", "función", "funcion", "finfunción", "finfuncion",
  "procedimiento", "finprocedimiento", "inicio", "fin", "retornar", "devolver", "regresar", "definir", "como", "dimension", "dimensión",
  "si", "entonces", "sino", "finsi", "según", "segun", "hacer", "de", "otro", "modo", "finsegún", "finsegun", "caso",
  "mientras", "finmientras", "repetir", "hasta", "que", "para", "con", "paso", "finpara", "cada", "en", "desde",
  "escribir", "imprimir", "mostrar", "leer", "esperar", "llamar", "salir", "continuar", "y", "o", "no", "mod", "div",
  // Inglés
  "begin", "end", "if", "then", "else", "elseif", "endif", "while", "do", "endwhile", "for", "to", "downto", "step", "each", "in",
  "endfor", "repeat", "until", "function", "endfunction", "procedure", "endprocedure", "return", "call", "input", "output",
  "print", "read", "write", "set", "let", "and", "or", "not", "case", "of", "otherwise", "endcase", "break", "continue", "declare",
];
export const PSEUDO_TYPES = [
  "entero", "real", "número", "numero", "numérico", "numerico", "caracter", "carácter", "cadena", "texto", "lógico", "logico", "booleano",
  "arreglo", "vector", "matriz", "lista", "integer", "int", "float", "string", "char", "boolean", "bool", "array", "list",
];
export const PSEUDO_LITERALS = ["verdadero", "falso", "nulo", "true", "false", "null", "nil"];
export const PSEUDO_BUILTINS = [
  "longitud", "subcadena", "mayúsculas", "mayusculas", "minúsculas", "minusculas", "concatenar", "raiz", "raíz", "rc", "abs", "ln", "exp",
  "sen", "cos", "tan", "azar", "aleatorio", "trunc", "redon", "len", "length", "sqrt", "max", "min", "swap", "intercambiar",
];

const IDENT = /[\p{L}_][\p{L}\p{N}_]*/u;

/** Definición para highlight.js (sin distinguir mayúsculas; admite tildes). */
export function hljsPseudocode(hljs: HLJSApi): Language {
  return {
    name: "Pseudocódigo",
    aliases: ["pseudo", "pseudocodigo", "pseint", "psc"],
    case_insensitive: true,
    unicodeRegex: true,
    keywords: {
      $pattern: IDENT,
      keyword: PSEUDO_KEYWORDS,
      type: PSEUDO_TYPES,
      literal: PSEUDO_LITERALS,
      built_in: PSEUDO_BUILTINS,
    },
    contains: [
      hljs.C_LINE_COMMENT_MODE,
      hljs.C_BLOCK_COMMENT_MODE,
      hljs.QUOTE_STRING_MODE,
      hljs.APOS_STRING_MODE,
      hljs.C_NUMBER_MODE,
      // Nombre de un algoritmo, función o procedimiento.
      {
        match: [/(?:algoritmo|proceso|subproceso|funci[oó]n|procedimiento|function|procedure)/u, /\s+/u, IDENT],
        scope: { 1: "keyword", 3: "title.function" },
      },
      { scope: "operator", match: /<-|←|:=|≤|≥|≠|<=|>=|<>|==|!=|[+\-*/^%=<>]/u },
    ],
  };
}

/** La misma gramática como .sublime-syntax, para el resaltado de Typst en el PDF. */
export function pseudocodeSublimeSyntax(): string {
  const words = (list: string[]) => list.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  // \b no reconoce las letras con tilde como parte de la palabra: se usan límites explícitos.
  const word = (list: string[]) => `(?i)(?<![\\p{L}\\p{N}_])(?:${words(list)})(?![\\p{L}\\p{N}_])`;
  return `%YAML 1.2
---
name: Pseudocode
file_extensions: [pseudocode, pseudo, psc]
scope: source.pseudocode
contexts:
  main:
    - match: '//.*$'
      scope: comment.line.double-slash.pseudocode
    - match: '/\\*'
      scope: punctuation.definition.comment.pseudocode
      push: block_comment
    - match: '"'
      scope: punctuation.definition.string.begin.pseudocode
      push: double_string
    - match: "'"
      scope: punctuation.definition.string.begin.pseudocode
      push: single_string
    - match: '${word(PSEUDO_LITERALS)}'
      scope: constant.language.pseudocode
    - match: '${word(PSEUDO_TYPES)}'
      scope: storage.type.pseudocode
    - match: '${word(PSEUDO_KEYWORDS)}'
      scope: keyword.control.pseudocode
    - match: '${word(PSEUDO_BUILTINS)}'
      scope: support.function.pseudocode
    - match: '\\b\\d+(?:\\.\\d+)?\\b'
      scope: constant.numeric.pseudocode
    - match: '<-|←|:=|≤|≥|≠|<=|>=|<>|==|!='
      scope: keyword.operator.pseudocode
  block_comment:
    - meta_scope: comment.block.pseudocode
    - match: '\\*/'
      pop: true
  double_string:
    - meta_scope: string.quoted.double.pseudocode
    - match: '"'
      pop: true
  single_string:
    - meta_scope: string.quoted.single.pseudocode
    - match: "'"
      pop: true
`;
}
