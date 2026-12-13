// Dónde queda un libro abierto en la estantería (D-082): sale del lomo, se acerca
// y se abre hacia el usuario girado unos grados, con el lomo en primer plano. El
// libro es una caja en 3D cuyo origen está en el centro del lomo; esta función
// calcula la transformación final. Si se ha dado la vuelta, se muestra la
// contraportada de frente, desplazada para que quede en el mismo sitio.
export const OPEN_ANGLE_DEGREES = 18;
export const OPEN_DEPTH = 170;
const FLIPPED_ANGLE_DEGREES = 180 - OPEN_ANGLE_DEGREES;
const FLIPPED_SHIFT = 0.95;
const MIN_SCALE = 0.6;
const MAX_HEIGHT_SHARE = 0.9;
const MAX_WIDTH_SHARE = 0.66;
// Espacio libre sobre el libro, bajo la tarjeta y para el botón de dar la vuelta.
const TOP_MARGIN = 16;
const CARD_MARGIN = 34;
const FLIP_BUTTON_SPACE = 56;
const SHADOW_GAP = 16;
const SHADOW_WIDTH_SHARE = 0.85;

interface Point {
  x: number;
  y: number;
}

interface PoseInput {
  // Medidas del libro de frente (la altura es la del lomo).
  width: number;
  height: number;
  // Centro del lomo en la estantería, en coordenadas de la ventana.
  origin: Point;
  viewport: { width: number; height: number };
  cardHeight: number;
  isFlipped: boolean;
  // Ancho máximo al que se puede ampliar sin que la portada se vea pixelada.
  maxCoverWidth: number;
}

export interface OpenBookPose {
  scale: number;
  transform: string;
  // La sombra en el suelo, bajo el libro.
  shadow: { left: number; top: number; width: number };
}

export const computeOpenBookPose = ({
  width,
  height,
  origin,
  viewport,
  cardHeight,
  isFlipped,
  maxCoverWidth,
}: PoseInput): OpenBookPose => {
  const area = viewport.height - cardHeight - CARD_MARGIN - FLIP_BUTTON_SPACE;
  const scale = Math.max(
    MIN_SCALE,
    Math.min(
      (area * MAX_HEIGHT_SHARE) / height,
      (viewport.width * MAX_WIDTH_SHARE) / width,
      maxCoverWidth / width,
    ),
  );
  const centerX = viewport.width / 2;
  const centerY = TOP_MARGIN + area / 2;
  const angle = (OPEN_ANGLE_DEGREES * Math.PI) / 180;
  const shiftX = isFlipped
    ? centerX + (width * scale * FLIPPED_SHIFT) / 2 - origin.x
    : centerX - (width * scale * Math.cos(angle)) / 2 - origin.x;
  const rotation = isFlipped ? FLIPPED_ANGLE_DEGREES : OPEN_ANGLE_DEGREES;
  const shadowWidth = width * scale * SHADOW_WIDTH_SHARE;

  return {
    scale,
    transform: `translate3d(${shiftX}px, ${centerY - origin.y}px, ${OPEN_DEPTH}px) rotateY(${rotation}deg) scale(${scale})`,
    shadow: {
      left: centerX - shadowWidth / 2,
      top: centerY + (height * scale) / 2 + SHADOW_GAP,
      width: shadowWidth,
    },
  };
};
