import { SPINE_MAX_HEIGHT } from "./spineGeometry";

// Cómo se escribe un título en un lomo (D-082, pantallas-y-flujos.md, «Vista
// Estantería»). Como en un lomo de verdad: un título corto, la letra más
// pequeña y, solo si hace falta, dos líneas. El título completo no depende del
// lomo (nombre accesible, `title` y tarjeta).
export const SPINE_FONT_MAX = 12.5;
export const SPINE_FONT_MIN = 10;
const TWO_LINE_FONT_MAX = 11.5;
const FONT_STEP = 0.5;
// Sitio que ocupan las dos bandas del lomo y el marcador de favorito.
const SPINE_PADDING = 64;
// Un lomo más fino que esto no tiene sitio para dos líneas.
const TWO_LINES_MIN_WIDTH = 40;

// Mide un texto en píxeles con la fuente del lomo.
export type MeasureText = (text: string, fontSize: number) => number;

// Lo anterior a «:», «. » o « - », y sin paréntesis: en un lomo basta con eso y
// el subtítulo está en la ficha.
export const shortTitle = (title: string): string => {
  const withoutParentheses = title.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const [first = ""] = withoutParentheses.split(/\s*(?::|\.\s|\s[-–—]\s)\s*/);

  return first.length >= 3 ? first : withoutParentheses || title;
};

export interface SpineTitleLayout {
  // Líneas del título (una o dos) ya acortadas.
  lines: string[];
  fontSize: number;
  // Altura final del libro: crece lo necesario hasta el máximo.
  height: number;
  // Ni creciendo ni encogiendo cabe: se corta con «…».
  isTruncated: boolean;
}

const balancedSplit = (title: string): [string, string] | undefined => {
  const words = title.split(" ");
  let best: { first: string; second: string; longest: number } | undefined;

  for (let index = 1; index < words.length; index += 1) {
    const first = words.slice(0, index).join(" ");
    const second = words.slice(index).join(" ");
    const longest = Math.max(first.length, second.length);

    if (!best || longest < best.longest) {
      best = { first, second, longest };
    }
  }

  return best ? [best.first, best.second] : undefined;
};

interface LayoutInput {
  title: string;
  width: number;
  height: number;
  measure: MeasureText;
}

export const layoutSpineTitle = ({
  title,
  width,
  height,
  measure,
}: LayoutInput): SpineTitleLayout => {
  const text = shortTitle(title);
  const fits = (line: string, fontSize: number, available: number) =>
    measure(line, fontSize) <= available;

  // 1. El libro crece lo que haga falta, hasta el máximo.
  const neededHeight = Math.ceil(measure(text, SPINE_FONT_MAX)) + SPINE_PADDING;
  const grownHeight = Math.min(
    SPINE_MAX_HEIGHT,
    Math.max(height, neededHeight),
  );
  const available = grownHeight - SPINE_PADDING;

  // 2. Si aun así no cabe, se encoge la letra hasta un mínimo legible.
  for (
    let fontSize = SPINE_FONT_MAX;
    fontSize >= SPINE_FONT_MIN;
    fontSize -= FONT_STEP
  ) {
    if (fits(text, fontSize, available)) {
      return {
        lines: [text],
        fontSize,
        height: grownHeight,
        isTruncated: false,
      };
    }
  }

  // 3. Dos líneas, si el lomo es lo bastante ancho.
  const split = width >= TWO_LINES_MIN_WIDTH ? balancedSplit(text) : undefined;

  if (split) {
    const [first, second] = split;

    for (
      let fontSize = TWO_LINE_FONT_MAX;
      fontSize >= SPINE_FONT_MIN;
      fontSize -= FONT_STEP
    ) {
      if (
        fits(first, fontSize, available) &&
        fits(second, fontSize, available)
      ) {
        return {
          lines: [first, second],
          fontSize,
          height: grownHeight,
          isTruncated: false,
        };
      }
    }
  }

  // 4. Último recurso: se corta.
  return {
    lines: [text],
    fontSize: SPINE_FONT_MIN,
    height: grownHeight,
    isTruncated: true,
  };
};
