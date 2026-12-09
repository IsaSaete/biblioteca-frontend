import { useId, useRef, useState } from "react";
import type { ComponentProps } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";

type CardFieldProps = Omit<ComponentProps<typeof InputBase>, "error"> & {
  label: string;
  // Mensaje de error del campo; si lo hay, se asocia al campo para los lectores
  // de pantalla.
  error?: string;
  type?: "text" | "email" | "password";
  // Lápiz al final del campo: avisa de que el valor se edita aquí mismo, sin
  // abrir otra pantalla (las filas con chevron sí la abren), y al pulsarlo
  // pone el cursor en el campo.
  showEditIcon?: boolean;
};

const PencilIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </svg>
);

// Campo de formulario: una tarjeta propia (superficie y esquinas redondeadas,
// sin borde) con la etiqueta pequeña encima y el valor debajo. Al ser una
// tarjeta suelta, el contorno de foco sigue sus esquinas sin que nada lo recorte.
// La etiqueta y el campo ocupan todo el interior, así que pulsar en cualquier
// punto de la tarjeta pone el cursor en el campo.
const CardField = ({
  label,
  error,
  type = "text",
  showEditIcon = false,
  sx,
  ...props
}: CardFieldProps) => {
  const id = useId();
  const errorId = `${id}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const isPassword = type === "password";

  const focusAtEnd = () => {
    const input = inputRef.current;

    if (!input) {
      return;
    }

    input.focus();
    // `setSelectionRange` no admite todos los tipos (email, por ejemplo): el
    // cursor se queda donde el navegador lo ponga.
    try {
      input.setSelectionRange(input.value.length, input.value.length);
    } catch {
      // Sin soporte: no hace falta nada más.
    }
  };

  return (
    <Box
      sx={{
        bgcolor: "background.paper",
        borderRadius: 1.5,
        // Sin borde, como el resto de tarjetas de Perfil; solo con error se
        // marca el contorno, porque ahí aporta información.
        ...(error && { border: 1, borderColor: "error.main" }),
        "&:focus-within": {
          outline: "2px solid",
          outlineColor: "primary.main",
        },
      }}
    >
      <Typography
        component="label"
        htmlFor={id}
        color="text.secondary"
        sx={{ display: "block", px: 5, pt: 3, fontSize: "0.75rem" }}
      >
        {label}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center" }}>
        <InputBase
          id={id}
          inputRef={inputRef}
          type={isPassword && isRevealed ? "text" : type}
          fullWidth
          error={!!error}
          inputProps={{
            "aria-invalid": !!error,
            "aria-describedby": error ? errorId : undefined,
          }}
          sx={[
            {
              px: 5,
              pt: 1,
              pb: 3,
              fontSize: "1rem",
              // Altura de línea generosa: las letras con cola (g, p, y) no se
              // recortan por abajo.
              "& .MuiInputBase-input": {
                height: "1.5em",
                boxSizing: "content-box",
                p: 0,
              },
            },
            ...(Array.isArray(sx) ? sx : [sx]),
          ]}
          {...props}
        />
        {showEditIcon && (
          <ButtonBase
            aria-label={`Editar ${label.toLowerCase()}`}
            onClick={focusAtEnd}
            sx={{
              flexShrink: 0,
              width: 44,
              height: 44,
              mr: 2,
              borderRadius: 2,
              color: "text.secondary",
            }}
          >
            <PencilIcon />
          </ButtonBase>
        )}
        {isPassword && (
          <ButtonBase
            aria-label={
              isRevealed ? "Ocultar contraseña" : "Mostrar contraseña"
            }
            aria-pressed={isRevealed}
            onClick={() => setIsRevealed((revealed) => !revealed)}
            sx={{
              flexShrink: 0,
              minWidth: 44,
              minHeight: 44,
              mr: 3,
              px: 1,
              borderRadius: 2,
              fontSize: "0.875rem",
              fontWeight: 500,
              color: "text.secondary",
            }}
          >
            {isRevealed ? "Ocultar" : "Mostrar"}
          </ButtonBase>
        )}
      </Box>
      {error && (
        <Typography
          id={errorId}
          color="error"
          sx={{ px: 5, pb: 3, mt: -1, fontSize: "0.75rem" }}
        >
          {error}
        </Typography>
      )}
    </Box>
  );
};

export default CardField;
