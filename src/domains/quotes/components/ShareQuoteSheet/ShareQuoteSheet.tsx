import { useCallback } from "react";
import ShareImageSheet from "../../../../components/ui/ShareImageSheet/ShareImageSheet";
import type {
  ShareColors,
  ShareFormat,
} from "../../../../components/ui/ShareImageSheet/shareImage";
import type { Quote } from "../../dto/Quote";
import { buildQuoteShareText } from "../../utils/quoteShare";
import { renderQuoteImage } from "../../utils/renderQuoteImage";

interface ShareQuoteSheetProps {
  quote: Quote;
  open: boolean;
  onClose: () => void;
}

// Compartir una cita (D-090).
const ShareQuoteSheet = ({ quote, open, onClose }: ShareQuoteSheetProps) => {
  const render = useCallback(
    (colors: ShareColors, format: ShareFormat) =>
      renderQuoteImage(quote, colors, format),
    [quote],
  );

  return (
    <ShareImageSheet
      title="Compartir cita"
      previewAlt="Vista previa de la imagen de la cita"
      fileName="cita.png"
      text={buildQuoteShareText(quote)}
      copiedMessage="Cita copiada."
      copyErrorMessage="No se pudo copiar la cita."
      render={render}
      open={open}
      onClose={onClose}
    />
  );
};

export default ShareQuoteSheet;
