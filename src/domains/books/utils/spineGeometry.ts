import type { BookFormat } from "../dto/BookFormat";
import { hashString } from "./spineColors";

// Medidas del lomo en la estantería (px). Fabricadas: no hay foto de lomo, así
// que el grosor sale de las páginas y la altura del formato (D-082).
export const SPINE_MIN_WIDTH = 26;
export const SPINE_MAX_WIDTH = 58;
export const SPINE_MAX_HEIGHT = 248;
const PAGES_PER_PIXEL = 8;
const DEFAULT_PAGES = 300;
const BASE_HEIGHT = 212;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export const spineWidth = (pageCount: number | undefined): number =>
  Math.round(
    clamp(
      (pageCount ?? DEFAULT_PAGES) / PAGES_PER_PIXEL,
      SPINE_MIN_WIDTH,
      SPINE_MAX_WIDTH,
    ),
  );

const FORMAT_OFFSET: Record<BookFormat, number> = {
  pocket: -22,
  paperback: 0,
  hardcover: 14,
};

interface SpineHeightInput {
  pageCount?: number;
  format?: BookFormat;
  // Para que dos libros iguales no midan lo mismo (el título, por ejemplo).
  seed: string;
}

// Altura según formato y páginas, con una variación de unos píxeles por libro
// para que la balda no parezca una hilera de bloques iguales.
export const spineHeight = ({
  pageCount,
  format,
  seed,
}: SpineHeightInput): number => {
  const pagesOffset = clamp(
    Math.trunc(((pageCount ?? DEFAULT_PAGES) - DEFAULT_PAGES) / 12),
    -14,
    26,
  );
  const variation = (hashString(seed) % 9) - 4;
  const formatOffset = format ? FORMAT_OFFSET[format] : 0;

  return Math.min(
    SPINE_MAX_HEIGHT,
    BASE_HEIGHT + pagesOffset + variation + formatOffset,
  );
};
