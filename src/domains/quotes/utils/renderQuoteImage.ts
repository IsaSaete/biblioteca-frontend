import {
  BOOKMARK_HEIGHT,
  canvasToPng,
  drawBrand,
  SHARE_SIZES,
} from "../../../components/ui/ShareImageSheet/shareImage";
import type {
  ShareColors,
  ShareFormat,
} from "../../../components/ui/ShareImageSheet/shareImage";
import type { Quote } from "../dto/Quote";
import { formatQuotePages } from "./formatQuotePages";
import { fitText } from "./quoteShare";

const PADDING = 96;
// Mínimo entre el final de la cita y los datos del libro.
const MIN_GAP = 80;
const TEXT_FONT = '"Lora", Georgia, serif';
const UI_FONT = '"Inter", system-ui, sans-serif';

// Dibuja la cita como imagen, sin librerías: el lienzo del navegador. Texto en
// Lora cursiva arriba y, abajo, de dónde sale y la marca «GLOSA» con su
// marcapáginas. El tamaño de letra baja solo si la cita es larga.
export const renderQuoteImage = async (
  quote: Quote,
  colors: ShareColors,
  format: ShareFormat,
): Promise<Blob> => {
  const { width, height } = SHARE_SIZES[format];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas is not available");
  }

  // Sin esperar a que cargue la fuente, la primera imagen saldría con otra.
  await Promise.all([
    document.fonts?.load(`italic 48px ${TEXT_FONT}`),
    document.fonts?.load(`500 32px ${UI_FONT}`),
  ]);

  context.fillStyle = colors.background;
  context.fillRect(0, 0, width, height);

  const origin = quote.book
    ? { top: quote.book.authors.join(", "), bottom: quote.book.title }
    : { top: quote.source ?? "", bottom: "" };
  const pages = formatQuotePages(quote);
  const subline = [origin.bottom, pages].filter(Boolean).join(" · ");
  const contentWidth = width - PADDING * 2;

  // El pie se coloca de abajo arriba: marca, línea del libro y autor.
  const brandTop = height - PADDING - BOOKMARK_HEIGHT;
  const sublineBaseline = brandTop - 44;
  const authorBaseline = sublineBaseline - (subline ? 50 : 0);
  const footerTop = (origin.top ? authorBaseline : sublineBaseline) - 34;
  // La cita ocupa lo de arriba, dejando siempre un respiro hasta el pie.
  const textArea = footerTop - MIN_GAP - PADDING;

  const { fontSize, lines } = fitText({
    text: quote.text,
    maxWidth: contentWidth,
    maxHeight: textArea,
    sizes: [68, 60, 54, 48, 42, 38, 34, 30],
    lineHeight: 1.45,
    measure: (value, size) => {
      context.font = `italic ${size}px ${TEXT_FONT}`;
      return context.measureText(value).width;
    },
  });

  context.textBaseline = "alphabetic";
  context.textAlign = "left";
  context.fillStyle = colors.text;
  context.font = `italic ${fontSize}px ${TEXT_FONT}`;
  lines.forEach((line, index) => {
    context.fillText(
      line,
      PADDING,
      PADDING + fontSize + index * fontSize * 1.45,
    );
  });

  if (origin.top) {
    context.fillStyle = colors.text;
    context.font = `500 34px ${UI_FONT}`;
    context.fillText(origin.top, PADDING, authorBaseline, contentWidth);
  }

  if (subline) {
    context.fillStyle = colors.muted;
    context.font = `italic 32px ${TEXT_FONT}`;
    context.fillText(subline, PADDING, sublineBaseline, contentWidth);
  }

  drawBrand(context, colors.accent, PADDING, brandTop);

  return canvasToPng(canvas);
};
