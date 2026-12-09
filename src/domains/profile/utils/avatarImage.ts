// La foto de perfil se reduce en el cliente a un cuadrado de 256×256 JPEG
// (D-032): el servidor solo admite JPEG de hasta 200 KB.
export const AVATAR_SIZE = 256;
const MAX_BYTES = 200 * 1024;
const QUALITIES = [0.85, 0.7, 0.5];

export interface ImageSize {
  width: number;
  height: number;
}

export interface CoverCrop {
  x: number;
  y: number;
  size: number;
}

// Zoom máximo del encuadre. El avatar se ve a 96 px (192 en pantallas retina) y
// se guarda a 256: con más zoom, las fotos medianas saldrían pixeladas.
export const MAX_ZOOM = 3;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

// El cuadrado centrado más grande que cabe en la imagen (encuadre inicial).
export const getCoverCrop = (width: number, height: number): CoverCrop => {
  const size = Math.min(width, height);

  return { x: (width - size) / 2, y: (height - size) / 2, size };
};

const toJpeg = (canvas: HTMLCanvasElement, quality: number): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("No se pudo crear la imagen")),
      "image/jpeg",
      quality,
    );
  });

// Zoom mínimo: el lado largo de la foto cabe entero en el encuadre (con bandas
// de relleno en el lado corto). Es 1 si la foto ya es cuadrada.
export const getMinZoom = ({ width, height }: ImageSize): number =>
  Math.min(width, height) / Math.max(width, height);

// Un lado del cuadrado más grande que la imagen se puede desplazar hasta que la
// imagen toque el borde contrario; si es más pequeño, queda dentro de ella.
const clampAxis = (start: number, size: number, length: number): number =>
  clamp(start, Math.min(0, length - size), Math.max(0, length - size));

// Mantiene el cuadrado con un zoom entre el mínimo y MAX_ZOOM, y sin que la
// imagen se aleje del encuadre más de lo necesario.
export const clampCrop = (crop: CoverCrop, bounds: ImageSize): CoverCrop => {
  const { width, height } = bounds;
  const size = clamp(
    crop.size,
    Math.min(width, height) / MAX_ZOOM,
    Math.max(width, height),
  );

  return {
    size,
    x: clampAxis(crop.x, size, width),
    y: clampAxis(crop.y, size, height),
  };
};

// Zoom actual: 1 es el cuadrado más grande que cabe; más es acercarse.
export const getZoom = (crop: CoverCrop, { width, height }: ImageSize) =>
  Math.min(width, height) / crop.size;

// Cambia el zoom manteniendo el mismo centro.
export const zoomCrop = (
  crop: CoverCrop,
  zoom: number,
  bounds: ImageSize,
): CoverCrop => {
  const { width, height } = bounds;
  // El tamaño se limita antes de centrar, para que el centro no se desplace.
  const size = clampCrop(
    { ...crop, size: Math.min(width, height) / zoom },
    bounds,
  ).size;
  const centerX = crop.x + crop.size / 2;
  const centerY = crop.y + crop.size / 2;

  return clampCrop(
    { size, x: centerX - size / 2, y: centerY - size / 2 },
    bounds,
  );
};

// Desplaza el cuadrado (en píxeles de la imagen original).
export const moveCrop = (
  crop: CoverCrop,
  dx: number,
  dy: number,
  bounds: ImageSize,
): CoverCrop => clampCrop({ ...crop, x: crop.x + dx, y: crop.y + dy }, bounds);

// La imagen elegida, ya leída y con la orientación de la cámara aplicada.
export interface AvatarSource {
  image: ImageBitmap;
  width: number;
  height: number;
}

export const loadAvatarSource = async (file: File): Promise<AvatarSource> => {
  const image = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });

  return { image, width: image.width, height: image.height };
};

// Lo que la persona decide en el encuadre: qué zona (en la foto ya girada),
// cuántos giros de 90° a la derecha y el color de las bandas si se aleja.
export interface Framing {
  crop: CoverCrop;
  turns: number;
  background: string;
}

// Medidas de la foto una vez girada: con un giro impar se intercambian.
export const getRotatedSize = (
  { width, height }: ImageSize,
  turns: number,
): ImageSize =>
  turns % 2 === 0 ? { width, height } : { width: height, height: width };

// Matriz (a, b, c, d, e, f) que lleva un punto de la foto original a la foto
// girada `turns` veces 90° a la derecha.
const getRotation = ({ width, height }: ImageSize, turns: number) => {
  switch (turns % 4) {
    case 1:
      return [0, 1, -1, 0, height, 0];
    case 2:
      return [-1, 0, 0, -1, width, height];
    case 3:
      return [0, -1, 1, 0, 0, width];
    default:
      return [1, 0, 0, 1, 0, 0];
  }
};

// Dibuja el encuadre en un lienzo cuadrado de `size` píxeles: relleno de fondo
// y, encima, la foto girada y desplazada para que el cuadrado quede a la vista.
export const paintCrop = (
  context: CanvasRenderingContext2D,
  source: AvatarSource,
  { crop, turns, background }: Framing,
  size: number,
) => {
  const scale = size / crop.size;
  const [a, b, c, d, e, f] = getRotation(source, turns);

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = background;
  context.fillRect(0, 0, size, size);
  context.setTransform(
    a * scale,
    b * scale,
    c * scale,
    d * scale,
    (e - crop.x) * scale,
    (f - crop.y) * scale,
  );
  context.drawImage(source.image, 0, 0);
  context.setTransform(1, 0, 0, 1, 0, 0);
};

// Recorta la zona encuadrada y la comprime hasta que cabe en el límite del
// servidor.
export const cropToAvatarJpeg = async (
  source: AvatarSource,
  framing: Framing,
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("No se pudo preparar la imagen");
  }

  paintCrop(context, source, framing, AVATAR_SIZE);

  let blob = await toJpeg(canvas, QUALITIES[0]);

  for (const quality of QUALITIES.slice(1)) {
    if (blob.size <= MAX_BYTES) {
      break;
    }
    blob = await toJpeg(canvas, quality);
  }

  return blob;
};
