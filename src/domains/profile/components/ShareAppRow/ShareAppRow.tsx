import { useState } from "react";
import Box from "@mui/material/Box";
import SettingsRow from "../SettingsRow/SettingsRow";
import { APP_SHARE_DATA } from "./appShareData";

const ShareIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 15V3M7 8l5-5 5 5M5 12v8h14v-8" />
  </svg>
);

// Compartir la app con otra persona: con el menú del sistema y, donde no
// existe (muchos ordenadores), copiando el enlace.
const ShareAppRow = () => {
  const [result, setResult] = useState("");

  const share = async () => {
    setResult("");

    try {
      if (typeof navigator.share === "function") {
        await navigator.share(APP_SHARE_DATA);
        return;
      }

      await navigator.clipboard.writeText(APP_SHARE_DATA.url);
      setResult("Enlace copiado");
    } catch (error) {
      // Cerrar el menú de compartir sin elegir no es un fallo.
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      setResult("No se pudo compartir");
    }
  };

  // Una sola caja: el grupo pone una línea entre sus hijos, y el aviso no es
  // otra fila.
  return (
    <Box>
      <SettingsRow
        label="Compartir Glosa"
        endIcon={<ShareIcon />}
        onClick={() => void share()}
      />
      <Box
        aria-live="polite"
        sx={{
          px: 4,
          pb: result ? 3 : 0,
          fontSize: "0.875rem",
          color: "text.secondary",
        }}
      >
        {result}
      </Box>
    </Box>
  );
};

export default ShareAppRow;
