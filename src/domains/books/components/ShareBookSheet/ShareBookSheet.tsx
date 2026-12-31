import { useCallback } from "react";
import ShareImageSheet from "../../../../components/ui/ShareImageSheet/ShareImageSheet";
import type {
  ShareColors,
  ShareFormat,
} from "../../../../components/ui/ShareImageSheet/shareImage";
import { renderBookImage } from "../../utils/renderBookImage";
import { bookCoverFallback } from "../../utils/bookCoverFallback";

interface ShareBookSheetProps {
  title: string;
  authors: string[];
  coverUrl?: string;
  spineColor?: string;
  open: boolean;
  onClose: () => void;
}

// Compartir un libro: la portada, el título y el autor. Nunca datos personales
// (estado, notas, préstamo).
const ShareBookSheet = ({
  title,
  authors,
  coverUrl,
  spineColor,
  open,
  onClose,
}: ShareBookSheetProps) => {
  const author = authors.join(", ");
  const render = useCallback(
    (colors: ShareColors, format: ShareFormat) =>
      renderBookImage(
        {
          title,
          authors: author ? [author] : [],
          coverUrl,
          fallback: bookCoverFallback(spineColor, title),
        },
        colors,
        format,
      ),
    [title, author, coverUrl, spineColor],
  );

  return (
    <ShareImageSheet
      title="Compartir libro"
      previewAlt="Vista previa de la imagen del libro"
      fileName="libro.png"
      text={author ? `«${title}», de ${author}` : `«${title}»`}
      copiedMessage="Libro copiado."
      copyErrorMessage="No se pudo copiar el libro."
      render={render}
      open={open}
      onClose={onClose}
    />
  );
};

export default ShareBookSheet;
