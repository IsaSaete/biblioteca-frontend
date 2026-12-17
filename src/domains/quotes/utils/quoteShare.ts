import type { Quote } from "../dto/Quote";
import { formatQuotePages } from "./formatQuotePages";

// La cita como texto para compartir: entre comillas y, debajo, de dónde sale
// (autor y título, o la fuente) con su página.
export const buildQuoteShareText = (quote: Quote): string => {
  const origin = quote.book
    ? [quote.book.authors.join(", "), quote.book.title]
        .filter(Boolean)
        .join(", ")
    : quote.source;
  const reference = [origin, formatQuotePages(quote)]
    .filter(Boolean)
    .join(" · ");

  return reference ? `«${quote.text}»\n\n— ${reference}` : `«${quote.text}»`;
};

type Measure = (text: string, fontSize: number) => number;

// Parte un texto en líneas que caben en `maxWidth`, respetando los saltos de
// línea. Una palabra más larga que la línea se deja entera (se sale, no se corta).
export const wrapText = (
  text: string,
  maxWidth: number,
  fontSize: number,
  measure: Measure,
): string[] =>
  text.split("\n").flatMap((paragraph) => {
    const words = paragraph.split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return [""];
    }

    const lines: string[] = [];
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;

      if (current && measure(candidate, fontSize) > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }

    lines.push(current);
    return lines;
  });

interface FitTextOptions {
  text: string;
  maxWidth: number;
  maxHeight: number;
  // Tamaños a probar, del más grande al más pequeño.
  sizes: number[];
  lineHeight: number;
  measure: Measure;
}

// El tamaño de letra más grande con el que el texto cabe en el alto disponible;
// si ni el más pequeño cabe, se usa ese (la imagen manda sobre la longitud).
export const fitText = ({
  text,
  maxWidth,
  maxHeight,
  sizes,
  lineHeight,
  measure,
}: FitTextOptions): { fontSize: number; lines: string[] } => {
  const fits = (fontSize: number) => {
    const lines = wrapText(text, maxWidth, fontSize, measure);
    return {
      fontSize,
      lines,
      fits: lines.length * fontSize * lineHeight <= maxHeight,
    };
  };

  const candidates = sizes.map(fits);
  const best = candidates.find((candidate) => candidate.fits);
  const chosen = best ?? candidates[candidates.length - 1];

  return { fontSize: chosen.fontSize, lines: chosen.lines };
};
