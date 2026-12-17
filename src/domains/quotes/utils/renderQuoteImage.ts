import type { Quote } from "../dto/Quote";
import { formatQuotePages } from "./formatQuotePages";
import { fitText } from "./quoteShare";

export type ShareTemplate = "paper" | "terracotta" | "night";
export type ShareFormat = "square" | "story";

export interface ShareColors {
  background: string;
  text: string;
  muted: string;
}

const SIZES: Record<ShareFormat, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

const PADDING = 96;
const TEXT_FONT = '"Lora", Georgia, serif';
const UI_FONT = '"Inter", system-ui, sans-serif';

// Dibuja la cita como imagen, sin librerías: el lienzo del navegador. Texto en
// Lora cursiva, centrado en vertical, y debajo de dónde sale; «Glosa» discreto
// al pie. El tamaño de letra baja solo si la cita es larga.
export const renderQuoteImage = async (
  quote: Quote,
  colors: ShareColors,
  format: ShareFormat,
): Promise<Blob> => {
  const { width, height } = SIZES[format];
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
  const footerHeight = 190;
  const contentWidth = width - PADDING * 2;
  const textArea = height - PADDING * 2 - footerHeight;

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

  const lineHeight = fontSize * 1.45;
  const blockHeight = lines.length * lineHeight;
  const firstBaseline =
    PADDING + Math.max(0, (textArea - blockHeight) / 2) + fontSize;

  context.textBaseline = "alphabetic";
  context.fillStyle = colors.text;
  context.font = `italic ${fontSize}px ${TEXT_FONT}`;
  lines.forEach((line, index) => {
    context.fillText(line, PADDING, firstBaseline + index * lineHeight);
  });

  const footerTop = height - PADDING - footerHeight + 40;
  context.fillStyle = colors.text;
  context.font = `500 34px ${UI_FONT}`;
  context.fillText(origin.top, PADDING, footerTop + 20, contentWidth);

  context.fillStyle = colors.muted;
  context.font = `italic 32px ${TEXT_FONT}`;
  const subline = [origin.bottom, pages].filter(Boolean).join(" · ");
  context.fillText(subline, PADDING, footerTop + 68, contentWidth);

  context.fillStyle = colors.muted;
  context.font = `500 26px ${UI_FONT}`;
  context.textAlign = "right";
  context.fillText("Glosa", width - PADDING, height - PADDING + 20);
  context.textAlign = "left";

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not create the image")),
      "image/png",
    );
  });
};
