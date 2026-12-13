import type { MeasureText } from "./spineTitle";

// Letra del lomo: la misma que usa la landing para los lomos (Besley).
export const SPINE_FONT_FAMILY = '"Besley", Georgia, serif';
const FALLBACK_CHARACTER_WIDTH = 0.6;

let canvas: HTMLCanvasElement | undefined;

// Mide un texto en píxeles con la fuente real del lomo. Donde no hay canvas
// (pruebas, servidor) se estima a partir del número de letras.
export const measureSpineText: MeasureText = (text, fontSize) => {
  if (typeof document === "undefined") {
    return text.length * fontSize * FALLBACK_CHARACTER_WIDTH;
  }

  canvas ??= document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    return text.length * fontSize * FALLBACK_CHARACTER_WIDTH;
  }

  context.font = `500 ${fontSize}px ${SPINE_FONT_FAMILY}`;

  return context.measureText(text).width;
};
