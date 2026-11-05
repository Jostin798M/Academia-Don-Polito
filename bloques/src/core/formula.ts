// Intérprete de fórmulas con la sintaxis de Formulas 2.0 de Notion (ANALISIS.md §2.4):
// prop("X"), operadores, ternario, sintaxis de método (x.length()), listas,
// let/lets y funciones con `current`/`index`.

export type FValue = number | string | boolean | Date | FValue[] | FPage | null;
export interface FPage {
  __page: string;
  title: string;
  prop(name: string): FValue;
}

export interface FormulaContext {
  prop(name: string): FValue;
  id: string;
}

export class FormulaError extends Error {}

type Node =
  | { k: "num"; v: number }
  | { k: "str"; v: string }
  | { k: "bool"; v: boolean }
  | { k: "list"; items: Node[] }
  | { k: "var"; name: string }
  | { k: "call"; name: string; args: Node[] }
  | { k: "un"; op: string; a: Node }
  | { k: "bin"; op: string; a: Node; b: Node }
  | { k: "tern"; c: Node; a: Node; b: Node };

interface Tok {
  t: "num" | "str" | "id" | "op" | "eof";
  v: string;
  pos: number;
}

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/\d/.test(c) || (c === "." && /\d/.test(src[i + 1] ?? ""))) {
      const m = /^\d*\.?\d+(e[+-]?\d+)?/i.exec(src.slice(i))!;
      toks.push({ t: "num", v: m[0], pos: i });
      i += m[0].length;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let s = "";
      while (j < src.length && src[j] !== c) {
        if (src[j] === "\\" && j + 1 < src.length) {
          const n = src[++j];
          s += n === "n" ? "\n" : n === "t" ? "\t" : n;
        } else s += src[j];
        j++;
      }
      if (j >= src.length) throw new FormulaError("Texto sin cerrar");
      toks.push({ t: "str", v: s, pos: i });
      i = j + 1;
      continue;
    }
    if (/[A-Za-z_áéíóúñÁÉÍÓÚÑ]/.test(c)) {
      const m = /^[\wáéíóúñÁÉÍÓÚÑ]+/.exec(src.slice(i))!;
      toks.push({ t: "id", v: m[0], pos: i });
      i += m[0].length;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (["==", "!=", ">=", "<=", "&&", "||"].includes(two)) {
      toks.push({ t: "op", v: two, pos: i });
      i += 2;
      continue;
    }
    if ("+-*/%^()<>!?:,.[]".includes(c)) {
      toks.push({ t: "op", v: c, pos: i });
      i++;
      continue;
    }
    throw new FormulaError(`Carácter inesperado «${c}»`);
  }
  toks.push({ t: "eof", v: "", pos: src.length });
  return toks;
}

class Parser {
  private i = 0;
  constructor(private toks: Tok[]) {}
  private peek() {
    return this.toks[this.i];
  }
  private next() {
    return this.toks[this.i++];
  }
  private isOp(v: string) {
    const t = this.peek();
    return t.t === "op" && t.v === v;
  }
  private isWord(v: string) {
    const t = this.peek();
    return t.t === "id" && t.v === v;
  }
  private expect(v: string) {
    const t = this.next();
    if (t.v !== v) throw new FormulaError(`Se esperaba «${v}» y se encontró «${t.v || "fin"}»`);
  }
  parse(): Node {
    const n = this.ternary();
    if (this.peek().t !== "eof") throw new FormulaError(`Símbolo inesperado «${this.peek().v}»`);
    return n;
  }
  private ternary(): Node {
    const c = this.or();
    if (this.isOp("?")) {
      this.next();
      const a = this.ternary();
      this.expect(":");
      const b = this.ternary();
      return { k: "tern", c, a, b };
    }
    return c;
  }
  private or(): Node {
    let a = this.and();
    while (this.isOp("||") || this.isWord("or")) {
      this.next();
      a = { k: "bin", op: "or", a, b: this.and() };
    }
    return a;
  }
  private and(): Node {
    let a = this.not();
    while (this.isOp("&&") || this.isWord("and")) {
      this.next();
      a = { k: "bin", op: "and", a, b: this.not() };
    }
    return a;
  }
  private not(): Node {
    if (this.isOp("!") || this.isWord("not")) {
      this.next();
      return { k: "un", op: "not", a: this.not() };
    }
    return this.cmp();
  }
  private cmp(): Node {
    const a = this.add();
    const t = this.peek();
    if (t.t === "op" && ["==", "!=", ">", "<", ">=", "<="].includes(t.v)) {
      this.next();
      return { k: "bin", op: t.v, a, b: this.add() };
    }
    return a;
  }
  private add(): Node {
    let a = this.mul();
    while (this.isOp("+") || this.isOp("-")) {
      const op = this.next().v;
      a = { k: "bin", op, a, b: this.mul() };
    }
    return a;
  }
  private mul(): Node {
    let a = this.pow();
    while (this.isOp("*") || this.isOp("/") || this.isOp("%")) {
      const op = this.next().v;
      a = { k: "bin", op, a, b: this.pow() };
    }
    return a;
  }
  private pow(): Node {
    const a = this.unary();
    if (this.isOp("^")) {
      this.next();
      return { k: "bin", op: "^", a, b: this.pow() };
    }
    return a;
  }
  private unary(): Node {
    if (this.isOp("-")) {
      this.next();
      return { k: "un", op: "neg", a: this.unary() };
    }
    if (this.isOp("+")) {
      this.next();
      return this.unary();
    }
    return this.postfix();
  }
  private postfix(): Node {
    let n = this.primary();
    while (this.isOp(".")) {
      this.next();
      const name = this.next();
      if (name.t !== "id") throw new FormulaError("Se esperaba un nombre de función tras «.»");
      const args = this.isOp("(") ? this.args() : [];
      n = { k: "call", name: name.v, args: [n, ...args] };
    }
    return n;
  }
  private args(): Node[] {
    this.expect("(");
    const args: Node[] = [];
    if (!this.isOp(")")) {
      do args.push(this.ternary());
      while (this.isOp(",") && this.next());
    }
    this.expect(")");
    return args;
  }
  private primary(): Node {
    const t = this.next();
    if (t.t === "num") return { k: "num", v: Number(t.v) };
    if (t.t === "str") return { k: "str", v: t.v };
    if (t.t === "id") {
      if (t.v === "true" || t.v === "false") return { k: "bool", v: t.v === "true" };
      if (this.isOp("(")) return { k: "call", name: t.v, args: this.args() };
      return { k: "var", name: t.v };
    }
    if (t.v === "(") {
      const n = this.ternary();
      this.expect(")");
      return n;
    }
    if (t.v === "[") {
      const items: Node[] = [];
      if (!this.isOp("]")) {
        do items.push(this.ternary());
        while (this.isOp(",") && this.next());
      }
      this.expect("]");
      return { k: "list", items };
    }
    throw new FormulaError(t.t === "eof" ? "Fórmula incompleta" : `Símbolo inesperado «${t.v}»`);
  }
}

const cache = new Map<string, Node>();
export function parseFormula(src: string): Node {
  let n = cache.get(src);
  if (!n) {
    n = new Parser(tokenize(src)).parse();
    if (cache.size > 500) cache.clear();
    cache.set(src, n);
  }
  return n;
}

// ---------------------------------------------------------------------------
// Evaluación
// ---------------------------------------------------------------------------

const isDate = (v: FValue): v is Date => v instanceof Date;
const isPage = (v: FValue): v is FPage => !!v && typeof v === "object" && "__page" in (v as object);

export function isEmptyValue(v: FValue): boolean {
  return v === null || v === "" || (Array.isArray(v) && v.length === 0) || (typeof v === "number" && Number.isNaN(v));
}

function num(v: FValue): number {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  if (isDate(v)) return v.getTime();
  if (v === null) return 0;
  if (typeof v === "string") {
    const n = Number(v.replace(",", "."));
    if (Number.isNaN(n)) throw new FormulaError(`«${v}» no es un número`);
    return n;
  }
  throw new FormulaError("Se esperaba un número");
}

function str(v: FValue): string {
  return formatFormulaValue(v);
}

function bool(v: FValue): boolean {
  if (typeof v === "boolean") return v;
  return !isEmptyValue(v) && v !== 0;
}

function list(v: FValue): FValue[] {
  if (Array.isArray(v)) return v;
  if (v === null) return [];
  return [v];
}

function date(v: FValue): Date {
  if (isDate(v)) return v;
  if (typeof v === "string" || typeof v === "number") {
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d;
  }
  throw new FormulaError("Se esperaba una fecha");
}

function equal(a: FValue, b: FValue): boolean {
  if (isDate(a) && isDate(b)) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => equal(x, b[i]));
  if (isPage(a) && isPage(b)) return a.__page === b.__page;
  return a === b;
}

function compare(a: FValue, b: FValue): number {
  if (typeof a === "string" && typeof b === "string") return a.localeCompare(b);
  return num(a) - num(b);
}

const UNIT_MS: Record<string, number> = {
  milliseconds: 1,
  seconds: 1000,
  minutes: 60_000,
  hours: 3_600_000,
  days: 86_400_000,
  weeks: 604_800_000,
};

function normUnit(u: string): string {
  const x = u.toLowerCase().replace(/s?$/, "s");
  const es: Record<string, string> = { años: "years", meses: "months", semanas: "weeks", días: "days", dias: "days", horas: "hours", minutos: "minutes" };
  return es[x] ?? x;
}

function dateAdd(d: Date, n: number, unit: string): Date {
  const u = normUnit(unit);
  const r = new Date(d);
  if (u === "years") r.setFullYear(r.getFullYear() + n);
  else if (u === "quarters") r.setMonth(r.getMonth() + 3 * n);
  else if (u === "months") r.setMonth(r.getMonth() + n);
  else if (UNIT_MS[u]) r.setTime(r.getTime() + n * UNIT_MS[u]);
  else throw new FormulaError(`Unidad desconocida «${unit}»`);
  return r;
}

function dateBetween(a: Date, b: Date, unit: string): number {
  const u = normUnit(unit);
  if (u === "years" || u === "quarters" || u === "months") {
    let months = (a.getFullYear() - b.getFullYear()) * 12 + (a.getMonth() - b.getMonth());
    if (months > 0 && a.getDate() < b.getDate()) months--;
    if (months < 0 && a.getDate() > b.getDate()) months++;
    return u === "years" ? Math.trunc(months / 12) : u === "quarters" ? Math.trunc(months / 3) : months;
  }
  if (!UNIT_MS[u]) throw new FormulaError(`Unidad desconocida «${unit}»`);
  return Math.trunc((a.getTime() - b.getTime()) / UNIT_MS[u]);
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export function formatDatePattern(d: Date, fmt: string): string {
  const pad = (n: number, l = 2) => String(n).padStart(l, "0");
  const map: Record<string, () => string> = {
    YYYY: () => String(d.getFullYear()),
    YY: () => String(d.getFullYear()).slice(-2),
    MMMM: () => MONTHS[d.getMonth()],
    MMM: () => MONTHS[d.getMonth()].slice(0, 3),
    MM: () => pad(d.getMonth() + 1),
    M: () => String(d.getMonth() + 1),
    dddd: () => DAYS[d.getDay()],
    ddd: () => DAYS[d.getDay()].slice(0, 3),
    DD: () => pad(d.getDate()),
    D: () => String(d.getDate()),
    HH: () => pad(d.getHours()),
    H: () => String(d.getHours()),
    mm: () => pad(d.getMinutes()),
    ss: () => pad(d.getSeconds()),
  };
  return fmt.replace(/YYYY|YY|MMMM|MMM|MM|M|dddd|ddd|DD|D|HH|H|mm|ss/g, (t) => map[t]());
}

function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y.getTime()) / 86_400_000 + 1) / 7);
}

function regex(p: FValue, flags = ""): RegExp {
  try {
    return new RegExp(str(p), flags);
  } catch {
    throw new FormulaError("Expresión regular no válida");
  }
}

type Env = Map<string, FValue>;
type Lazy = (n: Node, env: Env) => FValue;

/** Funciones que reciben argumentos sin evaluar (control de flujo y listas con `current`). */
const LAZY: Record<string, (args: Node[], env: Env, ev: Lazy) => FValue> = {
  if: (a, env, ev) => (bool(ev(a[0], env)) ? ev(a[1], env) : a[2] ? ev(a[2], env) : null),
  ifs: (a, env, ev) => {
    for (let i = 0; i + 1 < a.length; i += 2) if (bool(ev(a[i], env))) return ev(a[i + 1], env);
    return a.length % 2 ? ev(a[a.length - 1], env) : null;
  },
  let: (a, env, ev) => {
    if (a[0]?.k !== "var") throw new FormulaError("let: el primer argumento debe ser un nombre");
    const e = new Map(env);
    e.set(a[0].name, ev(a[1], env));
    return ev(a[2], e);
  },
  lets: (a, env, ev) => {
    const e = new Map(env);
    for (let i = 0; i + 1 < a.length - 1; i += 2) {
      const n = a[i];
      if (n.k !== "var") throw new FormulaError("lets: se esperaba un nombre");
      e.set(n.name, ev(a[i + 1], e));
    }
    return ev(a[a.length - 1], e);
  },
  map: (a, env, ev) => withCurrent(a, env, ev, (items, f) => items.map(f)),
  filter: (a, env, ev) => withCurrent(a, env, ev, (items, f) => items.filter((x, i) => bool(f(x, i)))),
  find: (a, env, ev) => withCurrent(a, env, ev, (items, f) => items.find((x, i) => bool(f(x, i))) ?? null),
  findIndex: (a, env, ev) => withCurrent(a, env, ev, (items, f) => items.findIndex((x, i) => bool(f(x, i)))),
  some: (a, env, ev) => withCurrent(a, env, ev, (items, f) => items.some((x, i) => bool(f(x, i)))),
  every: (a, env, ev) => withCurrent(a, env, ev, (items, f) => items.every((x, i) => bool(f(x, i)))),
  and: (a, env, ev) => a.every((x) => bool(ev(x, env))),
  or: (a, env, ev) => a.some((x) => bool(ev(x, env))),
};

function withCurrent(args: Node[], env: Env, ev: Lazy, fn: (items: FValue[], f: (x: FValue, i: number) => FValue) => FValue): FValue {
  const items = list(ev(args[0], env));
  return fn(items, (x, i) => {
    const e = new Map(env);
    e.set("current", x);
    e.set("index", i);
    return ev(args[1], e);
  });
}

const numbers = (args: FValue[]) => args.flatMap((a) => list(a)).filter((x) => !isEmptyValue(x)).map(num);

const FUNCS: Record<string, (a: FValue[], ctx: FormulaContext) => FValue> = {
  // Lógica
  empty: (a) => isEmptyValue(a[0]),
  not: (a) => !bool(a[0]),
  equal: (a) => equal(a[0], a[1]),
  unequal: (a) => !equal(a[0], a[1]),
  // Texto
  length: (a) => (Array.isArray(a[0]) ? a[0].length : str(a[0]).length),
  substring: (a) => str(a[0]).substring(num(a[1]), a[2] == null ? undefined : num(a[2])),
  contains: (a) => (Array.isArray(a[0]) ? a[0].some((x) => equal(x, a[1])) : str(a[0]).includes(str(a[1]))),
  test: (a) => regex(a[1]).test(str(a[0])),
  match: (a) => str(a[0]).match(regex(a[1], "g")) ?? [],
  replace: (a) => str(a[0]).replace(regex(a[1]), str(a[2] ?? "")),
  replaceAll: (a) => str(a[0]).replace(regex(a[1], "g"), str(a[2] ?? "")),
  lower: (a) => str(a[0]).toLowerCase(),
  upper: (a) => str(a[0]).toUpperCase(),
  repeat: (a) => str(a[0]).repeat(Math.max(0, Math.min(10_000, num(a[1])))),
  trim: (a) => str(a[0]).trim(),
  link: (a) => str(a[0]),
  style: (a) => str(a[0]),
  unstyle: (a) => str(a[0]),
  format: (a) => str(a[0]),
  concat: (a) => (a.every(Array.isArray) ? a.flat() : a.map(str).join("")),
  join: (a) => list(a[0]).map(str).join(a[1] == null ? "" : str(a[1])),
  split: (a) => str(a[0]).split(a[1] == null ? "" : str(a[1])),
  formatNumber: (a) => num(a[0]).toLocaleString("es", { maximumFractionDigits: a[2] == null ? 2 : num(a[2]) }),
  toNumber: (a) => {
    if (isDate(a[0])) return a[0].getTime();
    const n = Number(str(a[0]).replace(",", "."));
    return Number.isNaN(n) ? null : n;
  },
  // Números
  add: (a) => (typeof a[0] === "string" || typeof a[1] === "string" ? str(a[0]) + str(a[1]) : num(a[0]) + num(a[1])),
  subtract: (a) => num(a[0]) - num(a[1]),
  multiply: (a) => num(a[0]) * num(a[1]),
  divide: (a) => num(a[0]) / num(a[1]),
  mod: (a) => num(a[0]) % num(a[1]),
  pow: (a) => num(a[0]) ** num(a[1]),
  min: (a) => (numbers(a).length ? Math.min(...numbers(a)) : null),
  max: (a) => (numbers(a).length ? Math.max(...numbers(a)) : null),
  sum: (a) => numbers(a).reduce((s, x) => s + x, 0),
  mean: (a) => {
    const n = numbers(a);
    return n.length ? n.reduce((s, x) => s + x, 0) / n.length : null;
  },
  median: (a) => {
    const n = numbers(a).sort((x, y) => x - y);
    if (!n.length) return null;
    const m = Math.floor(n.length / 2);
    return n.length % 2 ? n[m] : (n[m - 1] + n[m]) / 2;
  },
  abs: (a) => Math.abs(num(a[0])),
  sign: (a) => Math.sign(num(a[0])),
  round: (a) => {
    const p = 10 ** (a[1] == null ? 0 : num(a[1]));
    return Math.round(num(a[0]) * p) / p;
  },
  ceil: (a) => Math.ceil(num(a[0])),
  floor: (a) => Math.floor(num(a[0])),
  sqrt: (a) => Math.sqrt(num(a[0])),
  cbrt: (a) => Math.cbrt(num(a[0])),
  exp: (a) => Math.exp(num(a[0])),
  ln: (a) => Math.log(num(a[0])),
  log10: (a) => Math.log10(num(a[0])),
  log2: (a) => Math.log2(num(a[0])),
  pi: () => Math.PI,
  e: () => Math.E,
  // Fechas
  now: () => new Date(),
  today: () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  },
  timestamp: (a) => date(a[0]).getTime(),
  fromTimestamp: (a) => new Date(num(a[0])),
  parseDate: (a) => date(str(a[0])),
  minute: (a) => date(a[0]).getMinutes(),
  hour: (a) => date(a[0]).getHours(),
  day: (a) => date(a[0]).getDay() || 7,
  date: (a) => date(a[0]).getDate(),
  week: (a) => isoWeek(date(a[0])),
  month: (a) => date(a[0]).getMonth() + 1,
  year: (a) => date(a[0]).getFullYear(),
  dateAdd: (a) => dateAdd(date(a[0]), num(a[1]), str(a[2])),
  dateSubtract: (a) => dateAdd(date(a[0]), -num(a[1]), str(a[2])),
  dateBetween: (a) => dateBetween(date(a[0]), date(a[1]), str(a[2])),
  dateStart: (a) => (Array.isArray(a[0]) ? (a[0][0] ?? null) : date(a[0])),
  dateEnd: (a) => (Array.isArray(a[0]) ? (a[0][1] ?? a[0][0] ?? null) : date(a[0])),
  dateRange: (a) => [date(a[0]), date(a[1])],
  formatDate: (a) => formatDatePattern(date(a[0]), a[1] == null ? "D MMMM YYYY" : str(a[1])),
  // Listas
  at: (a) => {
    const l = list(a[0]);
    const i = num(a[1]);
    return l[i < 0 ? l.length + i : i] ?? null;
  },
  first: (a) => list(a[0])[0] ?? null,
  last: (a) => list(a[0]).at(-1) ?? null,
  slice: (a) => (Array.isArray(a[0]) ? a[0].slice(num(a[1]), a[2] == null ? undefined : num(a[2])) : str(a[0]).slice(num(a[1]), a[2] == null ? undefined : num(a[2]))),
  sort: (a) => [...list(a[0])].sort(compare),
  reverse: (a) => [...list(a[0])].reverse(),
  unique: (a) => list(a[0]).filter((x, i, arr) => arr.findIndex((y) => equal(x, y)) === i),
  flat: (a) => list(a[0]).flat() as FValue[],
  includes: (a) => list(a[0]).some((x) => equal(x, a[1])),
  // Páginas
  id: (a, ctx) => (a[0] && isPage(a[0]) ? a[0].__page : ctx.id),
  name: (a) => (isPage(a[0]) ? a[0].title : str(a[0])),
  email: () => "",
};

export function evaluateFormula(src: string, ctx: FormulaContext): FValue {
  if (!src.trim()) return null;
  const ast = parseFormula(src);
  let steps = 0;
  const ev: Lazy = (n, env) => {
    if (++steps > 100_000) throw new FormulaError("Fórmula demasiado compleja");
    switch (n.k) {
      case "num":
        return n.v;
      case "str":
        return n.v;
      case "bool":
        return n.v;
      case "list":
        return n.items.map((x) => ev(x, env));
      case "var":
        if (env.has(n.name)) return env.get(n.name)!;
        throw new FormulaError(`Variable desconocida «${n.name}»`);
      case "un": {
        const a = ev(n.a, env);
        return n.op === "neg" ? -num(a) : !bool(a);
      }
      case "tern":
        return bool(ev(n.c, env)) ? ev(n.a, env) : ev(n.b, env);
      case "bin": {
        if (n.op === "and") return bool(ev(n.a, env)) && bool(ev(n.b, env));
        if (n.op === "or") return bool(ev(n.a, env)) || bool(ev(n.b, env));
        const a = ev(n.a, env);
        const b = ev(n.b, env);
        switch (n.op) {
          case "+":
            if (typeof a === "string" || typeof b === "string") return str(a) + str(b);
            return num(a) + num(b);
          case "-":
            return num(a) - num(b);
          case "*":
            return num(a) * num(b);
          case "/":
            return num(a) / num(b);
          case "%":
            return num(a) % num(b);
          case "^":
            return num(a) ** num(b);
          case "==":
            return equal(a, b);
          case "!=":
            return !equal(a, b);
          case ">":
            return compare(a, b) > 0;
          case "<":
            return compare(a, b) < 0;
          case ">=":
            return compare(a, b) >= 0;
          case "<=":
            return compare(a, b) <= 0;
        }
        throw new FormulaError(`Operador desconocido ${n.op}`);
      }
      case "call": {
        if (n.name === "prop") {
          // prop("X") o página.prop("X")
          if (n.args.length === 2) {
            const p = ev(n.args[0], env);
            if (!isPage(p)) throw new FormulaError("prop() necesita una página");
            return p.prop(str(ev(n.args[1], env)));
          }
          return ctx.prop(str(ev(n.args[0], env)));
        }
        const lazy = LAZY[n.name];
        if (lazy) return lazy(n.args, env, ev);
        const f = FUNCS[n.name];
        if (!f) throw new FormulaError(`Función desconocida «${n.name}»`);
        return f(
          n.args.map((x) => ev(x, env)),
          ctx,
        );
      }
    }
  };
  return ev(ast, new Map());
}

export function formatFormulaValue(v: FValue): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return Number.isNaN(v) ? "NaN" : v > 0 ? "∞" : "-∞";
    return Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6);
  }
  if (typeof v === "boolean") return v ? "true" : "false";
  if (v instanceof Date) {
    const hasTime = v.getHours() || v.getMinutes();
    return formatDatePattern(v, hasTime ? "D MMM YYYY HH:mm" : "D MMM YYYY");
  }
  if (Array.isArray(v)) return v.map(formatFormulaValue).join(", ");
  if (isPage(v)) return v.title;
  return String(v);
}

export const FORMULA_FUNCTIONS = [...Object.keys(LAZY), ...Object.keys(FUNCS), "prop"].sort();
