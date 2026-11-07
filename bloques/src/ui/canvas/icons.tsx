// Iconos propios de las herramientas del lienzo (trazos de 20 px).

const S = ({ children }: { children: React.ReactNode }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

export const TOOL_ICON: Record<string, React.ReactNode> = {
  bloques: <S><rect x="3" y="4" width="14" height="5" rx="1.5" /><rect x="3" y="11" width="9" height="5" rx="1.5" /></S>,
  lock: <S><rect x="5" y="9" width="10" height="8" rx="1.5" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></S>,
  hand: <S><path d="M7 10V4.8a1.3 1.3 0 0 1 2.6 0V9M9.6 8.5V3.6a1.3 1.3 0 0 1 2.6 0V9M12.2 9V5a1.3 1.3 0 0 1 2.6 0v6.5c0 3-2 5.5-5 5.5-2.2 0-3.3-1-4.6-2.8L3.6 11a1.3 1.3 0 0 1 2-1.6L7 11" /></S>,
  selection: <S><path d="M5 3l11 6.5-5 1.2-2.4 4.8z" /></S>,
  rectangle: <S><rect x="3.5" y="5" width="13" height="10" rx="2" /></S>,
  diamond: <S><path d="M10 3l7 7-7 7-7-7z" /></S>,
  ellipse: <S><ellipse cx="10" cy="10" rx="7" ry="5.5" /></S>,
  arrow: <S><path d="M4 16L16 4M9 4h7v7" /></S>,
  line: <S><path d="M4 16L16 4" /></S>,
  freedraw: <S><path d="M3.5 16.5c1.5-.3 2.2-1.6 3.4-3.2 1.6-2.2 2.6-4.6 4.4-6.6 1.2-1.3 2.7-2.2 4.2-2.2" /><path d="M12.5 14.5l3-3" /></S>,
  text: <S><path d="M5 5.5V4h10v1.5M10 4v12M7.5 16h5" /></S>,
  image: <S><rect x="3" y="4" width="14" height="12" rx="2" /><circle cx="7.5" cy="8.3" r="1.5" /><path d="M3.5 14.5l4-4 3 3 2-2 4 3.5" /></S>,
  eraser: <S><path d="M8.5 16.5h8M4.2 12.2l7.6-7.6a1.6 1.6 0 0 1 2.3 0l2.3 2.3a1.6 1.6 0 0 1 0 2.3L10 15.6a1.6 1.6 0 0 1-2.3 0l-3.5-3.4z" /><path d="M7.2 9.2l4.6 4.6" /></S>,
  laser: <S><path d="M4 16l4.5-4.5" /><circle cx="12.5" cy="7.5" r="3.5" /><path d="M12.5 2v1.5M18 7.5h-1.5M16.4 3.6l-1 1" /></S>,
  fit: <S><path d="M3.5 7V3.5H7M13 3.5h3.5V7M16.5 13v3.5H13M7 16.5H3.5V13" /></S>,
  grid: <S><path d="M3.5 7.5h13M3.5 12.5h13M7.5 3.5v13M12.5 3.5v13" /></S>,
  expand: <S><path d="M12 3.5h4.5V8M8 16.5H3.5V12M16.5 3.5L11 9M3.5 16.5L9 11" /></S>,
  shrink: <S><path d="M15.5 8.5H11.5V4.5M4.5 11.5h4v4M11.5 8.5l5-5M8.5 11.5l-5 5" /></S>,
};
