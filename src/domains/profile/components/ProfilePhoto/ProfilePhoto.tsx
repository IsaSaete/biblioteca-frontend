import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { useRemoveAvatarMutation } from "../../../auth/authApi";
import { getFormErrorMessage } from "../../../auth/utils/getFormErrorMessage";
import { useAvatarChange } from "../../hooks/useAvatarChange";
import AvatarCropperModal from "../AvatarCropperModal/AvatarCropperModal";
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
  const {
    inputRef,
    error: changeError,
    setError: setChangeError,
    source,
    isUploading,
    handleChoose,
    closeCropper,
    handleConfirm,
  } = useAvatarChange();
  const [removeAvatar, { isLoading: isRemoving }] = useRemoveAvatarMutation();
  const [removeError, setRemoveError] = useState<string | null>(null);
  const error = changeError ?? removeError;
  const isBusy = isUploading || isRemoving;

  const handleRemove = async () => {
    setChangeError(null);
    setRemoveError(null);
    const result = await removeAvatar();

    if (result.error) {
      setRemoveError(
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
        <AvatarCropperModal
          source={source}
          isSaving={isUploading}
          onConfirm={(framing) => void handleConfirm(framing)}
          onClose={closeCropper}
        />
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
