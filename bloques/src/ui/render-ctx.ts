import katex from "katex";
import { getBlock, pageIcon, pageTitle } from "../core/actions";
import { parseDateValue } from "../core/query";
import { slashToFrac } from "../core/fractions";
import type { RenderContext } from "../core/richtext";

const eqCache = new Map<string, string>();

export function renderKatex(expr: string, displayMode = false): string {
  const key = `${displayMode ? 1 : 0}:${expr}`;
  let html = eqCache.get(key);
  if (html === undefined) {
    try {
      // «a/b» se dibuja como fracción (a sobre b); «//» deja una barra normal.
      html = katex.renderToString(slashToFrac(expr) || "\\square", { displayMode, throwOnError: false, output: "html" });
    } catch {
      html = `<span class="eq-error">${expr.replace(/</g, "&lt;")}</span>`;
    }
    if (eqCache.size > 1000) eqCache.clear();
    eqCache.set(key, html);
  }
  return html;
}

export const renderCtx: RenderContext = {
  pageTitle(id) {
    const b = getBlock(id);
    return { title: pageTitle(b) || "Sin título", icon: pageIcon(b), alive: !!b?.alive };
  },
  formatDate(iso) {
    const d = parseDateValue(iso);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - today.getTime()) / 86_400_000);
    if (diff === 0) return "Hoy";
    if (diff === 1) return "Mañana";
    if (diff === -1) return "Ayer";
    return d.toLocaleDateString("es", { day: "numeric", month: "short", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
  },
  renderEquation: (expr) => renderKatex(expr),
};
