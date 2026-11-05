// Diálogos propios de confirmación y texto. Sustituyen a confirm()/prompt(), que no
// funcionan igual en todos los WebView de escritorio (p. ej. WKWebView en macOS).

import { useEffect, useRef, useState } from "react";
import { Modal } from "./Popover";
import { createAtom, useAtom } from "./state";

interface DialogReq {
  kind: "confirm" | "prompt";
  message: string;
  value?: string;
  danger?: boolean;
  confirmLabel?: string;
  resolve(v: boolean | string | null): void;
}

const dialogAtom = createAtom<DialogReq | null>(null);

export function confirmDialog(message: string, opts: { danger?: boolean; confirmLabel?: string } = {}): Promise<boolean> {
  return new Promise((resolve) => dialogAtom.set({ kind: "confirm", message, ...opts, resolve: (v) => resolve(v === true) }));
}

export function promptDialog(message: string, value = ""): Promise<string | null> {
  return new Promise((resolve) => dialogAtom.set({ kind: "prompt", message, value, resolve: (v) => resolve(typeof v === "string" ? v : null) }));
}

export function DialogHost() {
  const req = useAtom(dialogAtom);
  const [value, setValue] = useState("");
  const okRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (req) setValue(req.value ?? "");
    if (req?.kind === "confirm") setTimeout(() => okRef.current?.focus());
  }, [req]);
  if (!req) return null;
  const done = (v: boolean | string | null) => {
    dialogAtom.set(null);
    req.resolve(v);
  };
  return (
    <Modal onClose={() => done(req.kind === "prompt" ? null : false)} className="dialog">
      <form
        className="dialog-body"
        onSubmit={(e) => {
          e.preventDefault();
          done(req.kind === "prompt" ? value : true);
        }}
      >
        <p>{req.message}</p>
        {req.kind === "prompt" && <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} />}
        <div className="row gap end">
          <button type="button" className="btn" onClick={() => done(req.kind === "prompt" ? null : false)}>
            Cancelar
          </button>
          <button ref={okRef} type="submit" className={`btn ${req.danger ? "danger-fill" : "primary"}`}>
            {req.confirmLabel ?? "Aceptar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
