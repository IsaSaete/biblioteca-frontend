import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useAvatarChange } from "../../hooks/useAvatarChange";
import AvatarCropperModal from "../AvatarCropperModal/AvatarCropperModal";
import ProfileAvatar from "../ProfileAvatar/ProfileAvatar";

interface ChangeableAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size: number;
}

const BADGE_SIZE = 32;

const CameraIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

// La foto de Perfil con un botón de cámara en la esquina inferior derecha para
// cambiarla sin entrar en Ajustes (D-089): abre el selector del sistema y,
// después, el encuadre. «Quitar foto» sigue en «Editar perfil». La zona táctil
// del botón mide 44 px aunque se vea de 32.
const ChangeableAvatar = ({ name, avatarUrl, size }: ChangeableAvatarProps) => {
  const {
    inputRef,
    error,
    source,
    isUploading,
    handleChoose,
    closeCropper,
    handleConfirm,
  } = useAvatarChange();

  return (
    <Box sx={{ display: "grid", justifyItems: "center", gap: 1 }}>
      <Box sx={{ position: "relative", width: size, height: size }}>
        <ProfileAvatar name={name} avatarUrl={avatarUrl} size={size} />
        <ButtonBase
          aria-label="Cambiar foto"
          title="Cambiar foto"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          sx={{
            position: "absolute",
            right: -6,
            bottom: -6,
            width: 44,
            height: 44,
            borderRadius: "50%",
            "&.Mui-focusVisible .camera-badge": {
              outline: "2px solid",
              outlineColor: "text.primary",
              outlineOffset: 2,
            },
          }}
        >
          <Box
            className="camera-badge"
            sx={{
              width: BADGE_SIZE,
              height: BADGE_SIZE,
              display: "grid",
              placeItems: "center",
              borderRadius: "50%",
              bgcolor: "primary.main",
              color: "primary.contrastText",
              border: "2.5px solid",
              borderColor: "background.default",
            }}
          >
            <CameraIcon />
          </Box>
        </ButtonBase>
        {/* El selector no se ve ni se enfoca: lo abre el botón de la cámara. */}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          tabIndex={-1}
          disabled={isUploading}
          onChange={(event) => void handleChoose(event)}
        />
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
        <Typography
          role="alert"
          color="error"
          sx={{ fontSize: "0.8125rem", textAlign: "center" }}
        >
          {error}
        </Typography>
      )}
    </Box>
  );
};

export default ChangeableAvatar;
