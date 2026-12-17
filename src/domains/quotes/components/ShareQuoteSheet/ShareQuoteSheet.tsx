import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import BottomSheet from "../../../../components/ui/BottomSheet/BottomSheet";
import Button from "../../../../components/ui/Button/Button";
import { downloadBlob } from "../../../profile/utils/downloadBlob";
import type { Quote } from "../../dto/Quote";
import { renderQuoteImage } from "../../utils/renderQuoteImage";
import type { ShareFormat, ShareTemplate } from "../../utils/renderQuoteImage";
import { shareColors } from "../../utils/shareColors";
import { buildQuoteShareText } from "../../utils/quoteShare";

interface ShareQuoteSheetProps {
  quote: Quote;
  open: boolean;
  onClose: () => void;
}

const TEMPLATES: { value: ShareTemplate; label: string }[] = [
  { value: "paper", label: "Papel" },
  { value: "terracotta", label: "Terracota" },
  { value: "night", label: "Noche" },
];

const FORMATS: { value: ShareFormat; label: string }[] = [
  { value: "square", label: "Cuadrada" },
  { value: "story", label: "Vertical" },
];

// Compartir una cita (D-090): como imagen (se dibuja en el dispositivo, sin
// servicios externos) o como texto. Se usa el menú de compartir del sistema si
// existe; si no, la imagen se descarga y el texto se copia.
const ShareQuoteSheet = ({ quote, open, onClose }: ShareQuoteSheetProps) => {
  const [template, setTemplate] = useState<ShareTemplate>("paper");
  const [format, setFormat] = useState<ShareFormat>("square");
  const [image, setImage] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;

    renderQuoteImage(quote, shareColors[template], format)
      .then((blob) => {
        if (cancelled) {
          return;
        }

        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }

        previewUrlRef.current = URL.createObjectURL(blob);
        setImage(blob);
        setPreviewUrl(previewUrlRef.current);
      })
      .catch(() => {
        if (!cancelled) {
          setMessage("No se pudo preparar la imagen.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, quote, template, format]);

  // Al desmontar, se libera la última vista previa.
  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    },
    [],
  );

  const shareImage = async () => {
    if (!image) {
      return;
    }

    const file = new File([image], "cita.png", { type: "image/png" });

    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
      } catch {
        // La persona cerró el menú de compartir: no es un error.
      }
      return;
    }

    downloadBlob(image, "cita.png");
    setMessage("Imagen guardada en tu dispositivo.");
  };

  const shareText = async () => {
    const text = buildQuoteShareText(quote);

    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        // La persona cerró el menú de compartir: no es un error.
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      setMessage("Cita copiada.");
    } catch {
      setMessage("No se pudo copiar la cita.");
    }
  };

  return (
    <BottomSheet
      open={open}
      title="Compartir cita"
      onClose={onClose}
      showCloseButton
    >
      <Box sx={{ display: "grid", gap: 3, mt: 2 }}>
        <Box
          sx={{
            display: "grid",
            placeItems: "center",
            bgcolor: "action.hover",
            borderRadius: 1.5,
            p: 2,
            minHeight: 160,
          }}
        >
          {previewUrl ? (
            <Box
              component="img"
              src={previewUrl}
              alt="Vista previa de la imagen de la cita"
              sx={{ maxWidth: "100%", maxHeight: 260, borderRadius: 1 }}
            />
          ) : (
            <Typography color="text.secondary">
              Preparando la imagen…
            </Typography>
          )}
        </Box>
        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          aria-label="Estilo"
          value={template}
          onChange={(_event, value: ShareTemplate | null) =>
            value && setTemplate(value)
          }
        >
          {TEMPLATES.map(({ value, label }) => (
            <ToggleButton key={value} value={value} sx={{ minHeight: 44 }}>
              {label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          aria-label="Formato"
          value={format}
          onChange={(_event, value: ShareFormat | null) =>
            value && setFormat(value)
          }
        >
          {FORMATS.map(({ value, label }) => (
            <ToggleButton key={value} value={value} sx={{ minHeight: 44 }}>
              {label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Button disabled={!image} onClick={() => void shareImage()}>
          Compartir imagen
        </Button>
        <Button variant="neutral" onClick={() => void shareText()}>
          Compartir texto
        </Button>
        {message && (
          <Typography
            role="status"
            color="text.secondary"
            sx={{ textAlign: "center", fontSize: "0.875rem" }}
          >
            {message}
          </Typography>
        )}
      </Box>
    </BottomSheet>
  );
};

export default ShareQuoteSheet;
