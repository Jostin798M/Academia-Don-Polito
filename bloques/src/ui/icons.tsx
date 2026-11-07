// Iconos SVG propios (trazos simples de 16 px), sin recursos de terceros.

import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 16, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
      {children}
    </svg>
  );
}

export const Icon = {
  chevronRight: (p: P) => (
    <Svg {...p}>
      <path d="M6 4l4 4-4 4" />
    </Svg>
  ),
  chevronDown: (p: P) => (
    <Svg {...p}>
      <path d="M4 6l4 4 4-4" />
    </Svg>
  ),
  chevronLeft: (p: P) => (
    <Svg {...p}>
      <path d="M10 4L6 8l4 4" />
    </Svg>
  ),
  plus: (p: P) => (
    <Svg {...p}>
      <path d="M8 3v10M3 8h10" />
    </Svg>
  ),
  play: (p: P) => (
    <Svg {...p} fill="currentColor" stroke="none">
      <path d="M5 3.2v9.6L12.8 8z" />
    </Svg>
  ),
  alerta: (p: P) => (
    <Svg {...p}>
      <path d="M8 2.5l6 10.5H2z" />
      <path d="M8 6.5v3" />
      <circle cx="8" cy="11.3" r=".5" fill="currentColor" />
    </Svg>
  ),
  casilla: (p: P) => (
    <Svg {...p}>
      <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
    </Svg>
  ),
  idea: (p: P) => (
    <Svg {...p}>
      <path d="M6 11.5h4M6.5 13.5h3M5.6 9.6A4 4 0 1 1 10.4 9.6c-.5.4-.9.9-.9 1.9H6.5c0-1-.4-1.5-.9-1.9z" />
    </Svg>
  ),
  minus: (p: P) => (
    <Svg {...p}>
      <path d="M3 8h10" />
    </Svg>
  ),
  arrowLeft: (p: P) => (
    <Svg {...p}>
      <path d="M13 8H3M7 4L3 8l4 4" />
    </Svg>
  ),
  arrowRight: (p: P) => (
    <Svg {...p}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </Svg>
  ),
  arrowUp: (p: P) => (
    <Svg {...p}>
      <path d="M8 13V3M4 7l4-4 4 4" />
    </Svg>
  ),
  arrowDown: (p: P) => (
    <Svg {...p}>
      <path d="M8 3v10M4 9l4 4 4-4" />
    </Svg>
  ),
  arrowUpRight: (p: P) => (
    <Svg {...p}>
      <path d="M5 11l6-6M6 5h5v5" />
    </Svg>
  ),
  dots: (p: P) => (
    <Svg {...p} fill="currentColor" stroke="none">
      <circle cx="3.5" cy="8" r="1.2" />
      <circle cx="8" cy="8" r="1.2" />
      <circle cx="12.5" cy="8" r="1.2" />
    </Svg>
  ),
  grip: (p: P) => (
    <Svg {...p} fill="currentColor" stroke="none">
      {[4, 8, 12].map((y) => (
        <g key={y}>
          <circle cx="6" cy={y} r="1.1" />
          <circle cx="10" cy={y} r="1.1" />
        </g>
      ))}
    </Svg>
  ),
  search: (p: P) => (
    <Svg {...p}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </Svg>
  ),
  persona: (p: P) => (
    <Svg {...p}>
      <circle cx="8" cy="5.2" r="2.7" />
      <path d="M2.8 14c.5-2.8 2.6-4.2 5.2-4.2s4.7 1.4 5.2 4.2" />
    </Svg>
  ),
  settings: (p: P) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="2" />
      <path d="M6.9 1.5h2.2l.3 1.7 1.1.5 1.4-1 1.6 1.6-1 1.4.5 1.1 1.7.3v2.2l-1.7.3-.5 1.1 1 1.4-1.6 1.6-1.4-1-1.1.5-.3 1.7H6.9l-.3-1.7-1.1-.5-1.4 1-1.6-1.6 1-1.4-.5-1.1-1.7-.3V6.9l1.7-.3.5-1.1-1-1.4 1.6-1.6 1.4 1 1.1-.5z" />
    </Svg>
  ),
  page: (p: P) => (
    <Svg {...p}>
      <path d="M4 1.8h5.5L12.5 5v9.2H4z" />
      <path d="M9.3 1.8V5h3.2M6 8h4.5M6 10.5h4.5" />
    </Svg>
  ),
  trash: (p: P) => (
    <Svg {...p}>
      <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" />
    </Svg>
  ),
  star: (p: P) => (
    <Svg {...p}>
      <path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" />
    </Svg>
  ),
  starFilled: (p: P) => (
    <Svg {...p} fill="currentColor">
      <path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" />
    </Svg>
  ),
  sidebar: (p: P) => (
    <Svg {...p}>
      <rect x="1.8" y="2.5" width="12.4" height="11" rx="2" />
      <path d="M6 2.5v11" />
    </Svg>
  ),
  doubleLeft: (p: P) => (
    <Svg {...p}>
      <path d="M8 4L4 8l4 4M12 4L8 8l4 4" />
    </Svg>
  ),
  table: (p: P) => (
    <Svg {...p}>
      <rect x="1.8" y="2.5" width="12.4" height="11" rx="1.5" />
      <path d="M1.8 6h12.4M1.8 9.5h12.4M6 6v7.5" />
    </Svg>
  ),
  board: (p: P) => (
    <Svg {...p}>
      <rect x="1.8" y="2.5" width="3.6" height="11" rx="1" />
      <rect x="6.2" y="2.5" width="3.6" height="7" rx="1" />
      <rect x="10.6" y="2.5" width="3.6" height="9" rx="1" />
    </Svg>
  ),
  list: (p: P) => (
    <Svg {...p}>
      <path d="M5.5 4h8.5M5.5 8h8.5M5.5 12h8.5" />
      <circle cx="2.5" cy="4" r=".6" fill="currentColor" />
      <circle cx="2.5" cy="8" r=".6" fill="currentColor" />
      <circle cx="2.5" cy="12" r=".6" fill="currentColor" />
    </Svg>
  ),
  gallery: (p: P) => (
    <Svg {...p}>
      <rect x="1.8" y="2.2" width="5.4" height="5.4" rx="1" />
      <rect x="8.8" y="2.2" width="5.4" height="5.4" rx="1" />
      <rect x="1.8" y="8.8" width="5.4" height="5.4" rx="1" />
      <rect x="8.8" y="8.8" width="5.4" height="5.4" rx="1" />
    </Svg>
  ),
  calendar: (p: P) => (
    <Svg {...p}>
      <rect x="1.8" y="3" width="12.4" height="11" rx="1.5" />
      <path d="M1.8 6.5h12.4M5 1.5v3M11 1.5v3" />
    </Svg>
  ),
  filter: (p: P) => (
    <Svg {...p}>
      <path d="M2 3.5h12M4.5 8h7M7 12.5h2" />
    </Svg>
  ),
  sort: (p: P) => (
    <Svg {...p}>
      <path d="M4.5 2.5v11M2 11l2.5 2.5L7 11M11.5 13.5v-11M9 5l2.5-2.5L14 5" />
    </Svg>
  ),
  eye: (p: P) => (
    <Svg {...p}>
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" />
      <circle cx="8" cy="8" r="2" />
    </Svg>
  ),
  eyeOff: (p: P) => (
    <Svg {...p}>
      <path d="M2 2l12 12M6.5 4a6.6 6.6 0 0 1 1.5-.2c4 0 6.5 4.2 6.5 4.2s-.7 1.3-2 2.4M4.2 5.3C2.5 6.5 1.5 8 1.5 8S4 12.5 8 12.5c1 0 1.9-.3 2.7-.7" />
    </Svg>
  ),
  open: (p: P) => (
    <Svg {...p}>
      <path d="M9 2.5h4.5V7M13.5 2.5L7.5 8.5M11.5 9.5v4H2.5v-9h4" />
    </Svg>
  ),
  peek: (p: P) => (
    <Svg {...p}>
      <rect x="1.8" y="2.5" width="12.4" height="11" rx="1.5" />
      <path d="M9.5 2.5v11" />
    </Svg>
  ),
  close: (p: P) => (
    <Svg {...p}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </Svg>
  ),
  check: (p: P) => (
    <Svg {...p} strokeWidth={2}>
      <path d="M3.5 8.5l3 3 6-7" />
    </Svg>
  ),
  copy: (p: P) => (
    <Svg {...p}>
      <rect x="5" y="5" width="8.5" height="8.5" rx="1.5" />
      <path d="M11 5V3.5A1 1 0 0 0 10 2.5H3.5a1 1 0 0 0-1 1V10a1 1 0 0 0 1 1H5" />
    </Svg>
  ),
  duplicate: (p: P) => (
    <Svg {...p}>
      <rect x="5" y="5" width="8.5" height="8.5" rx="1.5" />
      <path d="M11 5V3.5A1 1 0 0 0 10 2.5H3.5a1 1 0 0 0-1 1V10a1 1 0 0 0 1 1H5M9.2 7.3v4M7.2 9.3h4" />
    </Svg>
  ),
  link: (p: P) => (
    <Svg {...p}>
      <path d="M6.8 9.2a2.8 2.8 0 0 0 4 0l2-2a2.8 2.8 0 0 0-4-4l-.8.8M9.2 6.8a2.8 2.8 0 0 0-4 0l-2 2a2.8 2.8 0 0 0 4 4l.8-.8" />
    </Svg>
  ),
  turn: (p: P) => (
    <Svg {...p}>
      <path d="M2.5 6a5 5 0 0 1 9-2l1 1.5M13.5 10a5 5 0 0 1-9 2l-1-1.5M12.5 2v3.5H9M3.5 14v-3.5H7" />
    </Svg>
  ),
  color: (p: P) => (
    <Svg {...p}>
      <path d="M4 13l4-10 4 10M5.5 9.5h5" />
    </Svg>
  ),
  move: (p: P) => (
    <Svg {...p}>
      <path d="M2.5 8h11M10 4.5L13.5 8 10 11.5" />
    </Svg>
  ),
  download: (p: P) => (
    <Svg {...p}>
      <path d="M8 2v8.5M4.5 7L8 10.5 11.5 7M2.5 13.5h11" />
    </Svg>
  ),
  upload: (p: P) => (
    <Svg {...p}>
      <path d="M8 10.5V2M4.5 5.5L8 2l3.5 3.5M2.5 13.5h11" />
    </Svg>
  ),
  candadoAbierto: (p: P) => (
    <Svg {...p}>
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.2 7V5a2.8 2.8 0 0 1 5.4-1" />
    </Svg>
  ),
  lock: (p: P) => (
    <Svg {...p}>
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" />
    </Svg>
  ),
  text: (p: P) => (
    <Svg {...p}>
      <path d="M3 4V2.8h10V4M8 2.8v10.4M6 13.2h4" />
    </Svg>
  ),
  number: (p: P) => (
    <Svg {...p}>
      <path d="M6 2.5L4.5 13.5M11.5 2.5L10 13.5M2.5 6h11M2 10h11" />
    </Svg>
  ),
  select: (p: P) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="6" />
      <path d="M5.5 7l2.5 2.5L10.5 7" />
    </Svg>
  ),
  multi: (p: P) => (
    <Svg {...p}>
      <path d="M2 4h3M2 8h3M2 12h3M7 4h7M7 8h7M7 12h7" />
    </Svg>
  ),
  status: (p: P) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="6" strokeDasharray="2.5 1.6" />
      <circle cx="8" cy="8" r="2.4" fill="currentColor" />
    </Svg>
  ),
  checkbox: (p: P) => (
    <Svg {...p}>
      <rect x="2.5" y="2.5" width="11" height="11" rx="2" />
      <path d="M5 8l2 2 4-4.5" />
    </Svg>
  ),
  url: (p: P) => Icon.link(p),
  email: (p: P) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="2.6" />
      <path d="M10.6 8v1a1.9 1.9 0 0 0 3.8 0V8A6.4 6.4 0 1 0 12 13" />
    </Svg>
  ),
  phone: (p: P) => (
    <Svg {...p}>
      <path d="M3 2.5h3l1.2 3-1.8 1.2a7.4 7.4 0 0 0 3.9 3.9l1.2-1.8 3 1.2v3a1.3 1.3 0 0 1-1.4 1.3A11.5 11.5 0 0 1 1.7 3.9 1.3 1.3 0 0 1 3 2.5z" />
    </Svg>
  ),
  formula: (p: P) => (
    <Svg {...p}>
      <path d="M12 3H5l4 5-4 5h7" />
    </Svg>
  ),
  relation: (p: P) => (
    <Svg {...p}>
      <path d="M6 10L10 6M6.5 3.5h6v6" />
      <path d="M3.5 6.5v6h6" />
    </Svg>
  ),
  clock: (p: P) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.5V8l2.5 1.5" />
    </Svg>
  ),
  import: (p: P) => Icon.upload(p),
  sun: (p: P) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="2.8" />
      <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1" />
    </Svg>
  ),
  moon: (p: P) => (
    <Svg {...p}>
      <path d="M13.5 9.5A6 6 0 0 1 6.5 2.5a6 6 0 1 0 7 7z" />
    </Svg>
  ),
  home: (p: P) => (
    <Svg {...p}>
      <path d="M2.5 7L8 2.5 13.5 7v6.5h-4v-4h-3v4h-4z" />
    </Svg>
  ),
  image: (p: P) => (
    <Svg {...p}>
      <rect x="1.8" y="2.5" width="12.4" height="11" rx="1.5" />
      <circle cx="5.5" cy="6" r="1.2" />
      <path d="M2 12l3.5-3.5 2.5 2.5 2-2 4 3.5" />
    </Svg>
  ),
  smile: (p: P) => (
    <Svg {...p}>
      <circle cx="8" cy="8" r="6" />
      <path d="M5.5 9.5a3 3 0 0 0 5 0M6 6.3v.4M10 6.3v.4" />
    </Svg>
  ),
  undo: (p: P) => (
    <Svg {...p}>
      <path d="M5 3L2 6l3 3M2 6h7.5a4 4 0 0 1 0 8H6" />
    </Svg>
  ),
  wrap: (p: P) => (
    <Svg {...p}>
      <path d="M2 4h12M2 8h9.5a2 2 0 0 1 0 4H8M9.5 10.5L8 12l1.5 1.5M2 12h3" />
    </Svg>
  ),
  redo: (p: P) => (
    <Svg {...p}>
      <path d="M11 3l3 3-3 3M14 6H6.5a4 4 0 0 0 0 8H10" />
    </Svg>
  ),
  cut: (p: P) => (
    <Svg {...p}>
      <circle cx="4.5" cy="11.5" r="2" />
      <circle cx="11.5" cy="11.5" r="2" />
      <path d="M6 10L12.5 2.5M10 10L3.5 2.5" />
    </Svg>
  ),
  paste: (p: P) => (
    <Svg {...p}>
      <rect x="3" y="3" width="10" height="11" rx="1.5" />
      <path d="M6 3V2.2h4V3M5.5 7h5M5.5 10h3.5" />
    </Svg>
  ),
  bold: (p: P) => (
    <Svg {...p}>
      <path d="M4.5 2.5h4.2a2.6 2.6 0 0 1 0 5.2H4.5zM4.5 7.7h5a2.9 2.9 0 0 1 0 5.8h-5z" />
    </Svg>
  ),
  italic: (p: P) => (
    <Svg {...p}>
      <path d="M7 2.5h5M4 13.5h5M9.5 2.5l-3 11" />
    </Svg>
  ),
  selectAll: (p: P) => (
    <Svg {...p}>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" strokeDasharray="2 1.6" />
    </Svg>
  ),
};

export type IconName = keyof typeof Icon;

export const PROPERTY_ICON: Record<string, IconName> = {
  title: "text",
  text: "text",
  number: "number",
  select: "select",
  multi_select: "multi",
  status: "status",
  date: "calendar",
  checkbox: "checkbox",
  url: "url",
  email: "email",
  phone_number: "phone",
  formula: "formula",
  relation: "relation",
  created_time: "clock",
  last_edited_time: "clock",
};

export const VIEW_ICON: Record<string, IconName> = {
  table: "table",
  board: "board",
  list: "list",
  gallery: "gallery",
  calendar: "calendar",
};

/** Los menús de bloques usan letras como «H1»; los emojis y símbolos de esos menús se dibujan con el banco. */
const GLIFOS: Record<string, (p: P) => React.ReactElement> = {
  "📄": Icon.page,
  "💡": Icon.idea,
  "📆": Icon.calendar,
  "🖼": Icon.image,
  "🔖": Icon.link,
  "🗑": Icon.trash,
  "▶": Icon.play,
  "↗": Icon.arrowUpRight,
  "⧉": Icon.duplicate,
  "☑": Icon.checkbox,
};

export function Glifo({ texto }: { texto: string }) {
  const I = GLIFOS[texto];
  return I ? <I className="ico" /> : <>{texto}</>;
}
