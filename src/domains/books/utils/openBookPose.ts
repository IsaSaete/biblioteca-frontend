// Dónde queda un libro abierto en la estantería (D-082): sale del lomo, se acerca
// y se abre hacia el usuario girado unos grados, con el lomo en primer plano. El
// libro es una caja en 3D cuyo origen está en el centro del lomo; esta función
// calcula la transformación final. Si se ha dado la vuelta, se muestra la
// contraportada de frente, desplazada para que quede en el mismo sitio.
export const OPEN_ANGLE_DEGREES = 26;
export const OPEN_DEPTH = 170;
// Distancia de la vista al plano de la pantalla (CSS `perspective`): lo que se
// acerca se ve mayor, y hay que contarlo para que el libro quepa y quede centrado.
export const PERSPECTIVE = 1100;
const MAGNIFICATION = PERSPECTIVE / (PERSPECTIVE - OPEN_DEPTH);
const FLIPPED_ANGLE_DEGREES = 180 - OPEN_ANGLE_DEGREES;
const FLIPPED_SHIFT = 0.95;
const MIN_SCALE = 0.45;
const MAX_HEIGHT_SHARE = 0.74;
// Altura máxima con que se ve el libro: así siempre es de un tamaño parecido y
// el botón de dar la vuelta no se mueve por culpa de un libro grande.
const MAX_SEEN_HEIGHT = 440;
const MAX_WIDTH_SHARE = 0.62;
// Espacio libre sobre el libro y bajo él (la altura medida incluye el botón de
// dar la vuelta y la tarjeta).
const TOP_MARGIN = 16;
const CARD_MARGIN = 48;
const FLIP_BUTTON_SPACE = 0;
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
  // Zona en la que debe quedar el libro (la ficha en escritorio). Por defecto,
  // toda la ventana. La perspectiva sigue saliendo del centro de la ventana.
  bounds?: { x: number; y: number; width: number; height: number };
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
  bounds = { x: 0, y: 0, width: viewport.width, height: viewport.height },
  cardHeight,
  isFlipped,
  maxCoverWidth,
}: PoseInput): OpenBookPose => {
  const area = bounds.height - cardHeight - CARD_MARGIN - FLIP_BUTTON_SPACE;
  // Tamaño con que se verá (con la perspectiva) frente a lo que se dibuja.
  const scale = Math.max(
    MIN_SCALE,
    Math.min(
      (area * MAX_HEIGHT_SHARE) / (height * MAGNIFICATION),
      (bounds.width * MAX_WIDTH_SHARE) / (width * MAGNIFICATION),
      MAX_SEEN_HEIGHT / (height * MAGNIFICATION),
      maxCoverWidth / (width * MAGNIFICATION),
    ),
  );
  const seenScale = scale * MAGNIFICATION;
  const seenCenterX = bounds.x + bounds.width / 2;
  const seenCenterY = bounds.y + TOP_MARGIN + area / 2;
  const angle = (OPEN_ANGLE_DEGREES * Math.PI) / 180;
  // Dónde se ve el canto izquierdo del libro (el eje del giro).
  const seenLeft = isFlipped
    ? seenCenterX + (width * seenScale * FLIPPED_SHIFT) / 2
    : seenCenterX - (width * seenScale * Math.cos(angle)) / 2;
  // La perspectiva aleja del centro de la ventana lo que se acerca: se coloca
  // más cerca del centro para que, ya ampliado, quede donde se quiere.
  const halfWidth = viewport.width / 2;
  const halfHeight = viewport.height / 2;
  const left = halfWidth + (seenLeft - halfWidth) / MAGNIFICATION;
  const centerY = halfHeight + (seenCenterY - halfHeight) / MAGNIFICATION;
  const rotation = isFlipped ? FLIPPED_ANGLE_DEGREES : OPEN_ANGLE_DEGREES;
  const shadowWidth = width * seenScale * SHADOW_WIDTH_SHARE;

  return {
    scale,
    transform: `translate3d(${left - origin.x}px, ${centerY - origin.y}px, ${OPEN_DEPTH}px) rotateY(${rotation}deg) scale(${scale})`,
    shadow: {
      left: seenCenterX - shadowWidth / 2,
      top: seenCenterY + (height * seenScale) / 2 + SHADOW_GAP,
      width: shadowWidth,
    },
  };
};
