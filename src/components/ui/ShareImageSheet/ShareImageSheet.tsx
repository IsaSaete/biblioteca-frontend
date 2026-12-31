import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import BottomSheet from "../BottomSheet/BottomSheet";
import Button from "../Button/Button";
import { segmentedGroupSx } from "../segmentedControl";
import { downloadBlob } from "../../../domains/profile/utils/downloadBlob";
import { blobToDataUrl } from "../../../utils/blobToDataUrl";
import { shareColors } from "./shareColors";
import type { ShareColors, ShareFormat, ShareTemplate } from "./shareImage";

interface ShareImageSheetProps {
  title: string;
  previewAlt: string;
  fileName: string;
  // Lo que se envía con «Compartir texto», y los avisos si solo se puede copiar.
  text: string;
  copiedMessage: string;
  copyErrorMessage: string;
  // Dibuja la imagen. Tiene que ser estable (`useCallback`): si cambia, se
  // vuelve a dibujar.
  render: (colors: ShareColors, format: ShareFormat) => Promise<Blob>;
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

// Compartir una cita o un libro (D-090): como imagen (se dibuja en el dispositivo, sin
// servicios externos) o como texto. Se usa el menú de compartir del sistema si
// existe; si no, la imagen se descarga y el texto se copia.
const ShareImageSheet = ({
  title,
  previewAlt,
  fileName,
  text,
  copiedMessage,
  copyErrorMessage,
  render,
  open,
  onClose,
}: ShareImageSheetProps) => {
  const [template, setTemplate] = useState<ShareTemplate>("paper");
  const [format, setFormat] = useState<ShareFormat>("square");
  const [image, setImage] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;

    render(shareColors[template], format)
      .then(async (blob) => {
        // Una URL `data:`, no `blob:`: la política de seguridad de la app solo
        // permite imágenes `data:` (public/_headers).
        const url = await blobToDataUrl(blob);

        if (!cancelled) {
          setImage(blob);
          setPreviewUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMessage("No se pudo preparar la imagen.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, render, template, format]);

  const shareImage = async () => {
    if (!image) {
      return;
    }

    const file = new File([image], fileName, { type: "image/png" });

    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
      } catch {
        // La persona cerró el menú de compartir: no es un error.
      }
      return;
    }

    downloadBlob(image, fileName);
    setMessage("Imagen guardada en tu dispositivo.");
  };

  const shareText = async () => {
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
      setMessage(copiedMessage);
    } catch {
      setMessage(copyErrorMessage);
    }
  };

  return (
    <BottomSheet open={open} title={title} onClose={onClose} showCloseButton>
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
              alt={previewAlt}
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
          sx={segmentedGroupSx}
          value={template}
          onChange={(_event, value: ShareTemplate | null) =>
            value && setTemplate(value)
          }
        >
          {TEMPLATES.map(({ value, label }) => (
            <ToggleButton key={value} value={value}>
              {label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          aria-label="Formato"
          sx={segmentedGroupSx}
          value={format}
          onChange={(_event, value: ShareFormat | null) =>
            value && setFormat(value)
          }
        >
          {FORMATS.map(({ value, label }) => (
            <ToggleButton key={value} value={value}>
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

export default ShareImageSheet;
