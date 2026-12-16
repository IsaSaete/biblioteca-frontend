import { useState } from "react";
import Box from "@mui/material/Box";
import {
  coverCandidates,
  isGoogleNotAvailable,
} from "../../../books/utils/coverImageUrl";
import { COVER_SHADOW } from "../../../../theme/coverShadow";

interface CollectionStackProps {
  // Hasta 3 portadas; con menos, la pila se cierra (una sola va centrada).
  coverUrls: string[];
}

const MAX_COVERS = 3;
const COVER_WIDTH = 70;
const STACK_HEIGHT = 118;

// Cuánto se desplaza y gira cada portada de la pila según cuántas hay. La del
// medio (la más reciente) va delante y las otras se abren a los lados.
const POSES: Record<number, { x: number; rotate: number; y: number }[]> = {
  1: [{ x: 0, rotate: 0, y: 0 }],
  2: [
    { x: -22, rotate: -7, y: 0 },
    { x: 22, rotate: 7, y: 0 },
  ],
  3: [
    { x: -30, rotate: -8, y: 0 },
    { x: 30, rotate: 8, y: 0 },
    { x: 0, rotate: 0, y: -4 },
  ],
};

interface StackCoverProps {
  url: string;
  x: number;
  y: number;
  rotate: number;
}

// Una portada de la pila. Igual que `BookCover`, se prueba de mejor a peor y se
// descarta el «image not available» de Google o un GIF vacío; si no queda ninguna
// imagen real, un rectángulo liso en lugar de enseñar el aviso del proveedor.
const StackCover = ({ url, x, y, rotate }: StackCoverProps) => {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const imageUrl = coverCandidates(url).find(
    (candidate) => !failedUrls.includes(candidate),
  );
  const markAsFailed = (failed: string) =>
    setFailedUrls((urls) => (urls.includes(failed) ? urls : [...urls, failed]));

  return (
    <Box
      component={imageUrl === undefined ? "span" : "img"}
      src={imageUrl}
      alt={imageUrl === undefined ? undefined : ""}
      loading={imageUrl === undefined ? undefined : "lazy"}
      onError={
        imageUrl === undefined ? undefined : () => markAsFailed(imageUrl)
      }
      onLoad={
        imageUrl === undefined
          ? undefined
          : (event: React.SyntheticEvent<HTMLImageElement>) => {
              const { naturalWidth, naturalHeight } = event.currentTarget;

              if (
                naturalWidth <= 1 ||
                isGoogleNotAvailable(
                  naturalWidth,
                  naturalHeight,
                  imageUrl !== url,
                )
              ) {
                markAsFailed(imageUrl);
              }
            }
      }
      sx={(theme) => ({
        position: "absolute",
        bottom: 0,
        left: "50%",
        display: "block",
        width: COVER_WIDTH,
        aspectRatio: "2 / 3",
        ml: `${-COVER_WIDTH / 2}px`,
        objectFit: "cover",
        borderRadius: 1,
        bgcolor: "secondary.main",
        transformOrigin: "50% 100%",
        transform: `translate(${x}px, ${y}px) rotate(${rotate}deg)`,
        boxShadow: COVER_SHADOW.light.regular,
        ...theme.applyStyles("dark", { boxShadow: COVER_SHADOW.dark }),
      })}
    />
  );
};

// Las portadas de una colección en pila, abanicadas: es la «carpeta». La más
// reciente queda delante. Sin portadas, un hueco punteado (que la tarjeta puede
// tapar con un «＋ Añadir libros»). Es decorativa: el nombre y el recuento van
// aparte, en la tarjeta.
const CollectionStack = ({ coverUrls }: CollectionStackProps) => {
  const shown = coverUrls.slice(0, MAX_COVERS);
  const poses = POSES[shown.length];

  if (!poses) {
    return (
      <Box
        aria-hidden="true"
        sx={{
          height: STACK_HEIGHT,
          borderRadius: 1.5,
          border: "1.5px dashed",
          borderColor: "divider",
        }}
      />
    );
  }

  // La más reciente es la primera de la lista: va delante, así que se pinta la
  // última.
  const inPaintOrder = [...shown].reverse();

  return (
    <Box aria-hidden="true" sx={{ position: "relative", height: STACK_HEIGHT }}>
      {inPaintOrder.map((url, index) => (
        <StackCover
          key={`${url}-${index}`}
          url={url}
          x={poses[index]?.x ?? 0}
          y={poses[index]?.y ?? 0}
          rotate={poses[index]?.rotate ?? 0}
        />
      ))}
    </Box>
  );
};

export default CollectionStack;
