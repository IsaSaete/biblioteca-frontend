import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import {
  useRemoveAvatarMutation,
  useUploadAvatarMutation,
} from "../../../auth/authApi";
import { getFormErrorMessage } from "../../../auth/utils/getFormErrorMessage";
import FullScreenModal from "../../../../components/ui/FullScreenModal/FullScreenModal";
import { cropToAvatarJpeg, loadAvatarSource } from "../../utils/avatarImage";
import type { AvatarSource, Framing } from "../../utils/avatarImage";
import AvatarCropper from "../AvatarCropper/AvatarCropper";
import ProfileAvatar from "../ProfileAvatar/ProfileAvatar";

interface ProfilePhotoProps {
  name: string;
  avatarUrl?: string | null;
}

const actionSx = {
  minHeight: 44,
  px: 3,
  borderRadius: 2,
  fontSize: "0.875rem",
  fontWeight: 500,
};

// Foto de la cuenta con «Cambiar foto» y «Quitar foto» (HU-36). El selector es
// el del sistema, que en el móvil ofrece cámara y galería. Tras elegirla se
// encuadra como la persona quiera y se reduce en el dispositivo antes de subirla.
const ProfilePhoto = ({ name, avatarUrl }: ProfilePhotoProps) => {
  const [uploadAvatar, { isLoading: isUploading }] = useUploadAvatarMutation();
  const [removeAvatar, { isLoading: isRemoving }] = useRemoveAvatarMutation();
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<AvatarSource | null>(null);
  const isBusy = isUploading || isRemoving;
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChoose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    // Permite elegir la misma foto otra vez después de un fallo.
    input.value = "";

    if (!file) {
      return;
    }

    setError(null);

    try {
      setSource(await loadAvatarSource(file));
    } catch {
      setError("No se pudo leer la foto. Prueba con otra.");
    }
  };

  const closeCropper = () => {
    source?.image.close();
    setSource(null);
  };

  const handleConfirm = async (framing: Framing) => {
    if (!source) {
      return;
    }

    let photo: Blob;

    try {
      photo = await cropToAvatarJpeg(source, framing);
    } catch {
      closeCropper();
      setError("No se pudo leer la foto. Prueba con otra.");
      return;
    }

    const result = await uploadAvatar(photo);
    closeCropper();

    if (result.error) {
      setError(
        getFormErrorMessage(
          result.error,
          "No se pudo guardar la foto. Inténtalo de nuevo.",
        ),
      );
    }
  };

  const handleRemove = async () => {
    setError(null);
    const result = await removeAvatar();

    if (result.error) {
      setError(
        getFormErrorMessage(
          result.error,
          "No se pudo quitar la foto. Inténtalo de nuevo.",
        ),
      );
    }
  };

  return (
    <Box sx={{ display: "grid", justifyItems: "center", gap: 2 }}>
      <ProfileAvatar name={name} avatarUrl={avatarUrl} size={96} />
      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
        <ButtonBase
          onClick={() => inputRef.current?.click()}
          disabled={isBusy}
          sx={actionSx}
        >
          {isUploading ? "Guardando…" : "Cambiar foto"}
        </ButtonBase>
        {/* El selector no se ve ni se enfoca: lo abre el botón de arriba. */}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          tabIndex={-1}
          disabled={isBusy}
          onChange={(event) => void handleChoose(event)}
        />
        {avatarUrl && (
          <ButtonBase
            onClick={() => void handleRemove()}
            disabled={isBusy}
            sx={{ ...actionSx, color: "text.secondary" }}
          >
            {isRemoving ? "Quitando…" : "Quitar foto"}
          </ButtonBase>
        )}
      </Box>
      {source && (
        <FullScreenModal
          titleId="avatar-cropper-title"
          onClose={isUploading ? undefined : closeCropper}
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
            isSaving={isUploading}
            onConfirm={(framing) => void handleConfirm(framing)}
            onCancel={closeCropper}
          />
        </FullScreenModal>
      )}
      {error && (
        <Alert severity="error" sx={{ width: "100%" }}>
          {error}
        </Alert>
      )}
    </Box>
  );
};

export default ProfilePhoto;
