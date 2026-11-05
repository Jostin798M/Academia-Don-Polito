// Portadas de página: degradados y colores propios, o una URL / imagen subida.

export const GRADIENTS = [
  "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
  "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)",
  "linear-gradient(135deg, #d4fc79 0%, #96e6a1 100%)",
  "linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)",
  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
  "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
  "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
  "linear-gradient(135deg, #30cfd0 0%, #330867 100%)",
  "linear-gradient(135deg, #5ee7df 0%, #b490ca 100%)",
  "linear-gradient(135deg, #0f2027 0%, #2c5364 100%)",
  "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
];

export const COVER_COLORS = ["#e16259", "#d9730d", "#dfab01", "#0f7b6c", "#0b6e99", "#6940a5", "#ad1a72", "#9f6b53", "#787774", "#37352f"];

export function coverStyle(cover: string | undefined, position = 0.5): React.CSSProperties {
  if (!cover) return {};
  if (cover.startsWith("gradient:")) return { backgroundImage: GRADIENTS[Number(cover.slice(9)) % GRADIENTS.length] };
  if (cover.startsWith("color:")) return { backgroundColor: cover.slice(6) };
  return { backgroundImage: `url("${cover.replace(/"/g, "%22")}")`, backgroundPosition: `center ${Math.round(position * 100)}%` };
}

export const randomCover = () => `gradient:${Math.floor(Math.random() * GRADIENTS.length)}`;
