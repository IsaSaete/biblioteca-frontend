// Colores de un lomo de la estantería (D-082, sistema-diseno-visual.md,
// «Lomos de la vista Estantería»). El color del libro es un dato
// (`Libro.spineColor`); lo que se fija aquí es el texto y el color de respaldo.
export const SPINE_TEXT_LIGHT = "#F2ECE4";
export const SPINE_TEXT_DARK = "#2B2620";

// Los lomos `sp1`–`sp6` de la paleta: el respaldo cuando el libro no tiene
// `spineColor` (aún no calculado o sin portada).
export const FALLBACK_SPINE_COUNT = 6;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export const isHexColor = (value: string | undefined): value is string =>
  value !== undefined && HEX_COLOR.test(value);

const luminance = (hex: string): number => {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

// Relación de contraste de WCAG entre dos colores `#RRGGBB`.
export const contrastRatio = (first: string, second: string): number => {
  const [lighter, darker] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  );

  return (lighter + 0.05) / (darker + 0.05);
};

// El texto claro u oscuro que más contraste da sobre el color del lomo.
export const spineTextColor = (background: string): string =>
  contrastRatio(background, SPINE_TEXT_LIGHT) >=
  contrastRatio(background, SPINE_TEXT_DARK)
    ? SPINE_TEXT_LIGHT
    : SPINE_TEXT_DARK;

// Número estable (el mismo texto da siempre el mismo) para repartir un
// respaldo o una pequeña variación entre libros sin que cambien al recargar.
export const hashString = (text: string): number => {
  let hash = 0;

  for (const character of text) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }

  return hash;
};

// Índice (1–6) del lomo de la paleta que corresponde a un libro sin color.
export const fallbackSpineIndex = (seed: string): number =>
  (hashString(seed) % FALLBACK_SPINE_COUNT) + 1;
