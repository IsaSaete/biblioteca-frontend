export type ShareTemplate = "paper" | "terracotta" | "night";
export type ShareFormat = "square" | "story";

export interface ShareColors {
  background: string;
  text: string;
  muted: string;
  // El marcapáginas y «GLOSA» del pie.
  accent: string;
}

export const SHARE_SIZES: Record<
  ShareFormat,
  { width: number; height: number }
> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

export const BOOKMARK_HEIGHT = 44;
const BOOKMARK_WIDTH = 26;
const BRAND_GAP = 18;
const LETTER_SPACING = 5;
const BRAND = "GLOSA";
const BRAND_FONT = '500 26px "Inter", system-ui, sans-serif';

// Ancho del marcapáginas con «GLOSA», para poder centrarlo.
export const measureBrand = (context: CanvasRenderingContext2D): number => {
  context.font = BRAND_FONT;

  return [...BRAND].reduce(
    (width, letter) =>
      width + context.measureText(letter).width + LETTER_SPACING,
    BOOKMARK_WIDTH + BRAND_GAP - LETTER_SPACING,
  );
};

// El marcapáginas y «GLOSA» que firman las imágenes compartidas.
export const drawBrand = (
  context: CanvasRenderingContext2D,
  color: string,
  left: number,
  top: number,
): void => {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(left, top);
  context.lineTo(left + BOOKMARK_WIDTH, top);
  context.lineTo(left + BOOKMARK_WIDTH, top + BOOKMARK_HEIGHT);
  context.lineTo(left + BOOKMARK_WIDTH / 2, top + BOOKMARK_HEIGHT * 0.78);
  context.lineTo(left, top + BOOKMARK_HEIGHT);
  context.closePath();
  context.fill();

  context.textAlign = "left";
  context.font = BRAND_FONT;
  // El espaciado entre letras se dibuja a mano: `letterSpacing` del lienzo no
  // existe en todos los navegadores.
  let x = left + BOOKMARK_WIDTH + BRAND_GAP;
  for (const letter of BRAND) {
    context.fillText(letter, x, top + BOOKMARK_HEIGHT - 8);
    x += context.measureText(letter).width + LETTER_SPACING;
  }
};

export const canvasToPng = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not create the image")),
      "image/png",
    );
  });
