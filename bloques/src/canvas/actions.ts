// Persistencia del lienzo: una transacción por gesto, con una operación por elemento.

import { setOp, updateOp } from "../core/actions";
import type { Operation } from "../core/ops";
import { store } from "../core/store";
import type { ID } from "../core/types";
import { emptyCanvas, type CanvasData, type El } from "./model";

const P = ["properties", "canvas"];

export function getCanvas(blockId: ID): CanvasData {
  return (store.get("block", blockId)?.properties.canvas as CanvasData | undefined) ?? emptyCanvas();
}

export interface CanvasChange {
  upsert?: El[];
  remove?: string[];
  order?: string[];
  files?: Record<string, { dataURL: string; mimeType: string }>;
}

export function commitCanvas(blockId: ID, change: CanvasChange) {
  const cur = getCanvas(blockId);
  const ops: Operation[] = [];
  for (const el of change.upsert ?? []) ops.push(setOp("block", blockId, [...P, "els", el.id], el));
  const removed = new Set(change.remove ?? []);
  for (const id of removed) ops.push(setOp("block", blockId, [...P, "els", id], undefined));
  let order = change.order ?? cur.order;
  const known = new Set(order);
  // Los elementos nuevos van arriba del todo; los eliminados salen del orden.
  for (const el of change.upsert ?? []) if (!known.has(el.id)) order = [...order, el.id];
  if (removed.size) order = order.filter((id) => !removed.has(id));
  if (order !== cur.order) ops.push(setOp("block", blockId, [...P, "order"], order));
  for (const [id, f] of Object.entries(change.files ?? {})) ops.push(setOp("block", blockId, [...P, "files", id], f));
  if (ops.length) store.transact(ops);
}

export function setCanvasHeight(blockId: ID, height: number) {
  store.transact([updateOp("block", blockId, P, { height: Math.round(Math.max(220, Math.min(1400, height))) })]);
}

export function setCanvasFlag(blockId: ID, key: "grid", value: boolean) {
  store.transact([setOp("block", blockId, [...P, key], value)]);
}
