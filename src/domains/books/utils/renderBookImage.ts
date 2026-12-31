import {
  BOOKMARK_HEIGHT,
  canvasToPng,
  drawBrand,
  measureBrand,
  SHARE_SIZES,
} from "../../../components/ui/ShareImageSheet/shareImage";
import type {
  ShareColors,
  ShareFormat,
} from "../../../components/ui/ShareImageSheet/shareImage";
import { fitText } from "../../quotes/utils/quoteShare";
import { loadShareCover } from "./loadShareCover";

export interface ShareBook {
  title: string;
  authors: string[];
  coverUrl?: string;
  // Color de la portada dibujada cuando no hay imagen, y el de su texto.
  fallback: { background: string; text: string };
}

const LAYOUTS: Record<
  ShareFormat,
  { coverTop: number; coverWidth: number; brandBottom: number }
> = {
  square: { coverTop: 80, coverWidth: 400, brandBottom: 68 },
  story: { coverTop: 240, coverWidth: 640, brandBottom: 120 },
};

const PADDING = 96;
const COVER_RATIO = 1.5;
const TITLE_FONT = '"Besley", Georgia, serif';
const AUTHOR_FONT = '"Alegreya", Georgia, serif';

// Dibuja un libro como imagen: la portada centrada, el título, el autor y la
// marca. Sin una portada que se pueda usar, se dibuja una con el color del libro
// y su título, y debajo queda solo el autor.
export const renderBookImage = async (
  book: ShareBook,
  colors: ShareColors,
  format: ShareFormat,
): Promise<Blob> => {
  const { width, height } = SHARE_SIZES[format];
  const { coverTop, coverWidth, brandBottom } = LAYOUTS[format];
  const coverHeight = coverWidth * COVER_RATIO;
  const coverLeft = (width - coverWidth) / 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas is not available");
  }

  const [cover] = await Promise.all([
    loadShareCover(book.coverUrl),
    document.fonts?.load(`500 56px ${TITLE_FONT}`),
    document.fonts?.load(`italic 40px ${AUTHOR_FONT}`),
  ]);

  context.fillStyle = colors.background;
  context.fillRect(0, 0, width, height);
  context.textBaseline = "alphabetic";
  context.textAlign = "center";

  const drawLines = (
    text: string,
    options: {
      font: (size: number) => string;
      sizes: number[];
      maxWidth: number;
      maxLines: number;
      center: number;
      top: number;
    },
  ): number => {
    const { font, sizes, maxWidth, maxLines, center, top } = options;
    const { fontSize, lines } = fitText({
      text,
      maxWidth,
      maxHeight: (sizes[0] ?? 0) * 1.2 * maxLines,
      sizes,
      lineHeight: 1.2,
      measure: (value, size) => {
        context.font = font(size);
        return context.measureText(value).width;
      },
    });
    context.font = font(fontSize);
    lines.slice(0, maxLines).forEach((line, index) => {
      context.fillText(
        line,
        center,
        top + fontSize + index * fontSize * 1.2,
        maxWidth,
      );
    });

    return top + Math.min(lines.length, maxLines) * fontSize * 1.2;
  };

  // La sombra va en un rectángulo debajo, para que no afecte al texto.
  context.save();
  context.shadowColor = "rgba(0, 0, 0, 0.28)";
  context.shadowBlur = 40;
  context.shadowOffsetY = 18;
  context.fillStyle = book.fallback.background;
  context.fillRect(coverLeft, coverTop, coverWidth, coverHeight);
  context.restore();

  if (cover) {
    // Recorte centrado para llenar el hueco sin deformar la portada.
    const scale = Math.max(
      coverWidth / cover.naturalWidth,
      coverHeight / cover.naturalHeight,
    );
    const sourceWidth = coverWidth / scale;
    const sourceHeight = coverHeight / scale;
    context.drawImage(
      cover,
      (cover.naturalWidth - sourceWidth) / 2,
      (cover.naturalHeight - sourceHeight) / 2,
      sourceWidth,
      sourceHeight,
      coverLeft,
      coverTop,
      coverWidth,
      coverHeight,
    );
  } else {
    context.fillStyle = book.fallback.text;
    // Las dos rayas de las portadas que dibuja la app.
    const ruleInset = coverWidth * 0.1;
    context.globalAlpha = 0.45;
    [coverTop + ruleInset, coverTop + coverHeight - ruleInset].forEach((y) =>
      context.fillRect(coverLeft + ruleInset, y, coverWidth - ruleInset * 2, 5),
    );
    context.globalAlpha = 1;
    drawLines(book.title, {
      font: (size) => `500 ${size}px ${TITLE_FONT}`,
      sizes: [52, 44, 36],
      maxWidth: coverWidth - 72,
      maxLines: 4,
      center: width / 2,
      top: coverTop + coverHeight * 0.3,
    });
  }

  const textTop = coverTop + coverHeight + 44;
  // Sin imagen, el título ya está en la portada dibujada: no se repite debajo.
  let titleBottom = textTop;

  if (cover) {
    context.fillStyle = colors.text;
    titleBottom = drawLines(book.title, {
      font: (size) => `500 ${size}px ${TITLE_FONT}`,
      sizes: [56, 48, 42],
      maxWidth: width - PADDING * 2,
      maxLines: 2,
      center: width / 2,
      top: textTop,
    });
  }

  context.fillStyle = colors.muted;
  drawLines(book.authors.join(", "), {
    font: (size) => `italic ${size}px ${AUTHOR_FONT}`,
    sizes: [40, 34],
    maxWidth: width - PADDING * 2,
    maxLines: 1,
    center: width / 2,
    top: titleBottom + 8,
  });

  drawBrand(
    context,
    colors.accent,
    (width - measureBrand(context)) / 2,
    height - brandBottom - BOOKMARK_HEIGHT,
  );

  return canvasToPng(canvas);
};
