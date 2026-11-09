"""Icono y portada de cada página de Estadística, por número de archivo. Portadas SVG propias: degradado azul y fórmulas del tema."""
import json
from pathlib import Path
from urllib.parse import quote

PAGINAS = {
    "00": ("📊", ["#0b3c6f", "#1f7a8c"], ["x̄ = Σxᵢ / n", "P(A|B) = P(A∩B)/P(B)", "Z = (X − μ)/σ", "ŷ = b₀ + b₁x"]),
    "01": ("🗂️", ["#1d4ed8", "#06b6d4"], ["población ⊃ muestra", "hᵢ = fᵢ / n", "k = 1 + 3.322 log n", "Fᵢ = Fᵢ₋₁ + fᵢ"]),
    "02": ("📏", ["#1e40af", "#0ea5e9"], ["x̄ = Σxᵢ / n", "s² = Σ(xᵢ − x̄)² / (n − 1)", "CV = s / x̄", "Pₖ = k(n + 1)/100"]),
    "03": ("📈", ["#0f5e7e", "#2563eb"], ["RIC = Q₃ − Q₁", "Q₁ − 1.5·RIC", "r = Sxy / (Sx·Sy)", "histograma · caja"]),
    "04": ("🎲", ["#27408b", "#7c3aed"], ["P(A∪B) = P(A) + P(B) − P(A∩B)", "nCr = n!/(r!(n−r)!)", "P(Bᵣ|A) ∝ P(Bᵣ)P(A|Bᵣ)", "Ω"]),
    "05": ("🔢", ["#1e3a8a", "#0891b2"], ["X ~ B(n, p)", "P(X = x) = e^−λ λˣ / x!", "E(X) = Σ x f(x)", "V(X) = E(X²) − μ²"]),
    "06": ("🔔", ["#0b3c6f", "#3b82f6"], ["X ~ N(μ, σ)", "f(x) = (1/β) e^(−x/β)", "∫ f(x) dx = 1", "P(14.5 ≤ Y ≤ 25.5)"]),
    "07": ("🧮", ["#14507a", "#6366f1"], ["f(x, y)", "Cov(X, Y) = E(XY) − μxμy", "f(x | y) = f(x, y)/h(y)", "ρ = Cov / (σxσy)"]),
    "08": ("🎯", ["#1b6e8c", "#2563eb"], ["X̄ ~ N(μ, σ/√n)", "n > 30", "Z = (X̄ − μ)/(σ/√n)", "T = (X̄ − μ)/(S/√n)"]),
    "09": ("📐", ["#21347a", "#0ea5e9"], ["x̄ ± z(α/2)·σ/√n", "p̂ ± z√(p̂q̂/n)", "(n − 1)s²/χ²", "1 − α"]),
    "10": ("⚖️", ["#3b4f7a", "#7c3aed"], ["H₀: μ = μ₀", "valor p < α", "χ² = Σ(O − E)²/E", "error tipo I · tipo II"]),
    "11": ("📉", ["#092b60", "#0891b2"], ["ŷ = b₀ + b₁x", "b₁ = Sxy / Sxx", "R² = SCR / SCT", "t = b₁ / ee(b₁)"]),
    "12": ("🧩", ["#1154a6", "#6d28d9"], ["y = Xβ + ε", "β̂ = (XᵀX)⁻¹Xᵀy", "R² ajustado", "F = CMR / CME"]),
}

esc = lambda t: t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def portada(colores, formulas):
    a, b = colores
    lineas = "".join(
        f'<text x="{200 + (i * 210) % 520}" y="{70 + i * (190 / len(formulas)):.0f}" opacity="{0.5 - (i % 3) * 0.09:.2f}">{esc(f)}</text>'
        for i, f in enumerate(formulas)
    )
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="320" viewBox="0 0 1500 320" preserveAspectRatio="xMidYMid slice">'
           f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs>'
           f'<rect width="1500" height="320" fill="url(#g)"/><circle cx="1320" cy="50" r="190" fill="#fff" opacity=".07"/><circle cx="1130" cy="310" r="130" fill="#fff" opacity=".05"/>'
           f'<g font-family="DejaVu Sans, Helvetica, Arial, sans-serif" font-size="27" fill="#fff">{lineas}</g></svg>')
    return "data:image/svg+xml;charset=utf-8," + quote(svg, safe="")


if __name__ == "__main__":
    estilo = {n: {"icono": i, "portada": portada(c, f)} for n, (i, c, f) in PAGINAS.items()}
    Path(__file__).with_name("estilo.json").write_text(json.dumps(estilo, ensure_ascii=False))
    print(len(estilo), "páginas con estilo")
