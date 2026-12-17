import Typography from "@mui/material/Typography";
import FullScreenModal from "../../../../components/ui/FullScreenModal/FullScreenModal";
import type { AvatarSource, Framing } from "../../utils/avatarImage";
import AvatarCropper from "../AvatarCropper/AvatarCropper";

interface AvatarCropperModalProps {
  source: AvatarSource;
  isSaving: boolean;
  onConfirm: (framing: Framing) => void;
  onClose: () => void;
}

// «Encuadra tu foto»: pantalla completa en móvil y diálogo desde tablet. Solo se
// cierra con la ✕, Esc o sus acciones (no al tocar fuera), y no mientras se sube.
const AvatarCropperModal = ({
  source,
  isSaving,
  onConfirm,
  onClose,
}: AvatarCropperModalProps) => (
  <FullScreenModal
    titleId="avatar-cropper-title"
    onClose={isSaving ? undefined : onClose}
    disableBackdropClose
  >
    <Typography
      id="avatar-cropper-title"
      variant="h6"
      component="h2"
      sx={{ mb: 3, textAlign: "center" }}
    >
      Encuadra tu foto
    </Typography>
    <AvatarCropper
      source={source}
      isSaving={isSaving}
      onConfirm={onConfirm}
      onCancel={onClose}
    />
  </FullScreenModal>
);

export default AvatarCropperModal;
