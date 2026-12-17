import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useUploadAvatarMutation } from "../../auth/authApi";
import { getFormErrorMessage } from "../../auth/utils/getFormErrorMessage";
import { cropToAvatarJpeg, loadAvatarSource } from "../utils/avatarImage";
import type { AvatarSource, Framing } from "../utils/avatarImage";

// Cambiar la foto de la cuenta (HU-36): elegirla con el selector del sistema, que
// en el móvil ofrece cámara y galería; encuadrarla y reducirla en el dispositivo
// y subirla. Lo comparten la pantalla de editar perfil y la foto de Perfil.
export const useAvatarChange = () => {
  const [uploadAvatar, { isLoading: isUploading }] = useUploadAvatarMutation();
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<AvatarSource | null>(null);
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

  return {
    inputRef,
    error,
    setError,
    source,
    isUploading,
    handleChoose,
    closeCropper,
    handleConfirm,
  };
};
