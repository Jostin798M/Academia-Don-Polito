// Controles de formulario propios: interruptor y control segmentado.

import type { ReactNode } from "react";

export function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`switch${checked ? " on" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-knob" />
    </button>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
}

/** Grupo de opciones excluyentes; las flechas mueven la selección como en un radio. */
export function Segmented<T extends string>({ value, options, onChange, label, className = "" }: { value: T; options: SegmentOption<T>[]; onChange: (v: T) => void; label: string; className?: string }) {
  const idx = options.findIndex((o) => o.value === value);
  return (
    <div
      className={`segmented ${className}`}
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const d = e.key === "ArrowRight" ? 1 : -1;
        const next = options[(idx + d + options.length) % options.length];
        onChange(next.value);
        (e.currentTarget.children[options.indexOf(next)] as HTMLElement)?.focus();
      }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          title={o.title}
          className={`seg${o.value === value ? " on" : ""}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
