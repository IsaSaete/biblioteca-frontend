import type { ChangeEvent } from "react";
import Box from "@mui/material/Box";
import type { PillTone } from "../../../../components/ui/Pill/Pill";
import {
  SEGMENT_BORDER_WIDTH,
  SEGMENT_RADIUS,
  segmentedTrackSx,
} from "../../../../components/ui/segmentedControl";
import type { BookStatus } from "../../dto/BookStatus";
import {
  getStatusPresentation,
  statusOptions,
} from "../../utils/statusOptions";

interface StatusSelectorProps {
  status: BookStatus;
  onChange: (status: BookStatus) => void;
  disabled?: boolean;
}

// Color de cada tono: el mismo que ya usan las píldoras de estado de la app.
const toneColors: Record<PillTone, string> = {
  neutral: "text.secondary",
  accent: "primary.main",
  success: "success.main",
  danger: "error.main",
};

// Las letras de «Pendiente» van en el color del texto: en gris no se
// distinguirían de las opciones sin elegir.
const selectedTextColors: Record<PillTone, string> = {
  ...toneColors,
  neutral: "text.primary",
};

const isBookStatus = (value: string): value is BookStatus =>
  statusOptions.some((option) => option.value === value);

// Control segmentado con los estados de lectura siempre a la vista: un toque
// elige uno. Son botones de radio de verdad (visualmente ocultos), así que el
// teclado y los lectores de pantalla funcionan solos: flechas para cambiar. Si
// el libro está en un estado que aún no se ofrece (Abandonado), se muestra como
// una opción más para no esconder el dato.
const StatusSelector = ({
  status,
  onChange,
  disabled = false,
}: StatusSelectorProps) => {
  const isOffered = statusOptions.some((option) => option.value === status);
  const options = isOffered
    ? statusOptions
    : [...statusOptions, { value: status, ...getStatusPresentation(status) }];

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isBookStatus(event.target.value)) {
      onChange(event.target.value);
    }
  };

  return (
    <Box
      role="radiogroup"
      aria-label="Estado de lectura"
      sx={{
        ...segmentedTrackSx,
        width: "100%",
        display: "grid",
        gridTemplateColumns: `repeat(${options.length}, 1fr)`,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {options.map((option) => (
        <Box
          key={option.value}
          component="label"
          sx={{
            position: "relative",
            display: "block",
            cursor: disabled ? "default" : "pointer",
          }}
        >
          <Box
            component="input"
            type="radio"
            name="reading-status"
            value={option.value}
            checked={option.value === status}
            disabled={disabled}
            onChange={handleChange}
            sx={{
              position: "absolute",
              inset: 0,
              opacity: 0,
              m: 0,
              cursor: "inherit",
              "&:focus-visible + span": {
                outline: "2px solid",
                outlineColor: "primary.main",
                outlineOffset: 1,
              },
              // El elegido lleva borde y letras del color de su estado.
              "&:checked + span": {
                bgcolor: "background.default",
                borderColor: toneColors[option.tone],
                color: selectedTextColors[option.tone],
              },
            }}
          />
          <Box
            component="span"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 44,
              px: 1,
              border: `${SEGMENT_BORDER_WIDTH} solid transparent`,
              borderRadius: SEGMENT_RADIUS,
              fontSize: "0.875rem",
              fontWeight: 500,
              color: "text.secondary",
              transition: "background-color .15s, color .15s",
            }}
          >
            {option.label}
          </Box>
        </Box>
      ))}
    </Box>
  );
};

export default StatusSelector;
