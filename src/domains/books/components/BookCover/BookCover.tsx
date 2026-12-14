import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import { COVER_SHADOW } from "../../../../theme/coverShadow";
import { useSpineColors } from "../../hooks/useSpineColors";
import {
  coverCandidates,
  isGoogleNotAvailable,
} from "../../utils/coverImageUrl";
import GeneratedCover from "../GeneratedCover/GeneratedCover";

interface BookCoverProps {
  title: string;
  coverUrl?: string;
  // Para la portada generada si no hay ninguna imagen (D-082).
  author?: string;
  spineColor?: string;
  // Las miniaturas (listas, buscadores) llevan una sombra más corta.
  size?: "regular" | "small";
  // Dentro de un enlace o botón que ya lleva el título al lado, la portada no
  // aporta nombre: sin `alt` el lector no repite «Portada de…» + el título.
  decorative?: boolean;
  // Las primeras portadas visibles de una pantalla (la más grande suele ser la
  // que mide el LCP) se descargan ya, sin esperar a que el navegador decida.
  priority?: boolean;
  // Pide primero la medida mayor del proveedor (libro abierto en la estantería).
  large?: boolean;
  // Avisa del ancho real de la imagen que se muestra (para no ampliarla de más).
  onImageLoad?: (naturalWidth: number) => void;
  // Esquinas rectas, como un libro de verdad (libro abierto en la estantería).
  square?: boolean;
  // Avisa cuando ya se sabe qué se muestra: la imagen cargada o, si no hay
  // ninguna que sirva, la portada generada.
  onSettled?: () => void;
}

// Portada 2:3 desde la URL del proveedor (nunca se descarga ni se guarda), en
// una medida mayor que la miniatura por defecto para que no se vea pixelada.
// Se prueban las URL de mejor a peor (`coverCandidates`) y se pasa a la
// siguiente si falla o si es el «image not available» de Google o un GIF vacío.
// Solo si no queda ninguna imagen real se muestra una portada generada con el
// color del lomo, el título y el autor (D-082). Nunca se enseña el «image not
// available» de Google.
const BookCover = ({
  title,
  coverUrl,
  author,
  spineColor,
  size = "regular",
  decorative = false,
  priority = false,
  large = false,
  onImageLoad,
  square = false,
  onSettled,
}: BookCoverProps) => {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const colors = useSpineColors(spineColor, title);
  const imageUrl =
    coverUrl === undefined
      ? undefined
      : coverCandidates(coverUrl, { large }).find(
          (url) => !failedUrls.includes(url),
        );
  const markAsFailed = (url: string) =>
    setFailedUrls((urls) => (urls.includes(url) ? urls : [...urls, url]));

  const hasNoImage = imageUrl === undefined;

  useEffect(() => {
    if (hasNoImage) {
      onSettled?.();
    }
  }, [hasNoImage, onSettled]);

  return (
    <Box
      sx={(theme) => ({
        width: "100%",
        aspectRatio: "2 / 3",
        borderRadius: square ? 0 : 1.5,
        overflow: "hidden",
        bgcolor: "secondary.main",
        color: "secondary.contrastText",
        display: "grid",
        placeItems: "center",
        boxShadow: COVER_SHADOW.light[size],
        ...theme.applyStyles("dark", { boxShadow: COVER_SHADOW.dark }),
      })}
    >
      {imageUrl !== undefined ? (
        <Box
          component="img"
          src={imageUrl}
          alt={decorative ? "" : `Portada de ${title}`}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          onError={() => markAsFailed(imageUrl)}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            const isEnlarged = imageUrl !== coverUrl;

            if (
              naturalWidth <= 1 ||
              isGoogleNotAvailable(naturalWidth, naturalHeight, isEnlarged)
            ) {
              markAsFailed(imageUrl);
              return;
            }

            onImageLoad?.(naturalWidth);
            onSettled?.();
          }}
          sx={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <Box
          role={decorative ? undefined : "img"}
          aria-label={
            decorative ? undefined : `Portada no disponible de ${title}`
          }
          aria-hidden={decorative || undefined}
          sx={{ width: "100%", height: "100%" }}
        >
          <GeneratedCover title={title} author={author} colors={colors} />
        </Box>
      )}
    </Box>
  );
};

export default BookCover;
