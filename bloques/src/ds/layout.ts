// Disposición de árboles y grafos.

import type { GEdge, TNode, Val } from "./model";

export interface Placed {
  node: TNode;
  x: number;
  y: number;
  w: number;
  depth: number;
  parent: Placed | null;
}

/**
 * Árbol ordenado: cada subárbol se dibuja con su forma y los hermanos se acercan hasta que
 * sus contornos quedan a `gap` de distancia, en todos los niveles; el padre se centra sobre
 * sus hijos (idea de Reingold–Tilford). En árboles binarios, el hijo ausente ocupa un hueco
 * para que se distinga izquierda de derecha.
 */
export function layoutTree(root: TNode, width: (n: TNode) => number, opts: { gap?: number; level?: number; phantom?: number } = {}): Placed[] {
  const gap = opts.gap ?? 18;
  const level = opts.level ?? 70;
  const phantomW = opts.phantom ?? 40;

  interface Sub {
    node: TNode | null;
    w: number;
    kids: { sub: Sub; dx: number }[];
    left: number[]; // contorno izquierdo por nivel (relativo a la raíz del subárbol)
    right: number[];
  }

  const build = (n: TNode | null): Sub => {
    const w = n ? width(n) : phantomW;
    const children = n ? n.children : [];
    const subs = children.map((c) => build(c));
    if (!subs.length) return { node: n, w, kids: [], left: [-w / 2], right: [w / 2] };
    const offs: number[] = [0];
    const accR = [...subs[0].right];
    for (let i = 1; i < subs.length; i++) {
      const s = subs[i];
      let shift = -Infinity;
      for (let d = 0; d < Math.min(accR.length, s.left.length); d++) shift = Math.max(shift, accR[d] - s.left[d] + gap);
      offs.push(shift);
      for (let d = 0; d < s.right.length; d++) accR[d] = d < accR.length ? Math.max(accR[d], s.right[d] + shift) : s.right[d] + shift;
    }
    const mid = (offs[0] + offs[offs.length - 1]) / 2;
    const kids = subs.map((sub, i) => ({ sub, dx: offs[i] - mid }));
    const left = [-w / 2];
    const right = [w / 2];
    for (const { sub, dx } of kids) {
      sub.left.forEach((v, d) => (left[d + 1] = Math.min(left[d + 1] ?? Infinity, v + dx)));
      sub.right.forEach((v, d) => (right[d + 1] = Math.max(right[d + 1] ?? -Infinity, v + dx)));
    }
    return { node: n, w, kids, left, right };
  };

  const out: Placed[] = [];
  const place = (s: Sub, x: number, depth: number, parent: Placed | null) => {
    let me: Placed | null = parent;
    if (s.node) {
      me = { node: s.node, x, y: depth * level, w: s.w, depth, parent };
      out.push(me);
    }
    for (const { sub, dx } of s.kids) place(sub, x + dx, depth + 1, s.node ? me : parent);
  };
  place(build(root), 0, 0, null);
  return out;
}

export interface GPos {
  id: string;
  x: number;
  y: number;
}

/**
 * Grafo por fuerzas (Fruchterman–Reingold) con posiciones iniciales en círculo, en el orden
 * de aparición: el resultado es determinista y no cambia al volver a dibujar.
 */
export function layoutGraph(nodes: Val[], edges: GEdge[], size: { w: number; h: number }): GPos[] {
  const n = nodes.length;
  if (n === 0) return [];
  if (n === 1) return [{ id: nodes[0].text, x: size.w / 2, y: size.h / 2 }];
  const idx = new Map(nodes.map((v, i) => [v.text, i]));
  const pos = nodes.map((_, i) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    return { x: size.w / 2 + (size.w / 3) * Math.cos(a), y: size.h / 2 + (size.h / 3) * Math.sin(a) };
  });
  const pairs = edges.map((e) => [idx.get(e.from)!, idx.get(e.to)!] as const).filter(([a, b]) => a !== b);
  const k = Math.sqrt((size.w * size.h) / n) * 0.75;
  let t = size.w / 8;
  const iters = 400;
  for (let it = 0; it < iters; it++) {
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        let dx = pos[i].x - pos[j].x;
        let dy = pos[i].y - pos[j].y;
        let d = Math.hypot(dx, dy);
        if (d < 0.01) {
          dx = 0.01 * (i - j);
          dy = 0.01;
          d = 0.02;
        }
        const f = (k * k) / d;
        disp[i].x += (dx / d) * f;
        disp[i].y += (dy / d) * f;
        disp[j].x -= (dx / d) * f;
        disp[j].y -= (dy / d) * f;
      }
    for (const [a, b] of pairs) {
      const dx = pos[a].x - pos[b].x;
      const dy = pos[a].y - pos[b].y;
      const d = Math.max(0.01, Math.hypot(dx, dy));
      const f = (d * d) / k;
      disp[a].x -= (dx / d) * f;
      disp[a].y -= (dy / d) * f;
      disp[b].x += (dx / d) * f;
      disp[b].y += (dy / d) * f;
    }
    // Una gravedad suave hacia el centro evita que las componentes sueltas se alejen.
    for (let i = 0; i < n; i++) {
      disp[i].x += (size.w / 2 - pos[i].x) * 0.05 * (k / 40);
      disp[i].y += (size.h / 2 - pos[i].y) * 0.05 * (k / 40);
      const d = Math.max(0.01, Math.hypot(disp[i].x, disp[i].y));
      pos[i].x += (disp[i].x / d) * Math.min(d, t);
      pos[i].y += (disp[i].y / d) * Math.min(d, t);
    }
    t *= 0.985;
  }
  return nodes.map((v, i) => ({ id: v.text, ...pos[i] }));
}
