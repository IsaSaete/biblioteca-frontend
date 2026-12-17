import type { ChangeEvent } from "react";
import Box from "@mui/material/Box";
import type { PillTone } from "../../../../components/ui/Pill/Pill";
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
        width: "100%",
        display: "grid",
        gridTemplateColumns: `repeat(${options.length}, 1fr)`,
        p: "3px",
        // 12 px, como las tarjetas de la ficha; el segmento de dentro, 9 px (12 menos
        // los 3 del margen) para que sean concéntricos.
        borderRadius: 1.5,
        bgcolor: "action.selected",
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
              // El elegido se ve «pulsado»: fondo con un tono marcado de su
              // color y una sombra hacia dentro. El texto sigue siendo el normal
              // (contraste) y un punto lleva el color.
              "&:checked + span": (theme) => ({
                bgcolor: `color-mix(in srgb, ${toneColors[option.tone]} 38%, var(--mui-palette-background-paper, #fff))`,
                color: "text.primary",
                boxShadow:
                  "inset 0 2px 4px rgba(0,0,0,.28), inset 0 0 0 1px rgba(0,0,0,.08)",
                // En oscuro el hundido no se ve: más color y un aro del tono.
                ...theme.applyStyles("dark", {
                  bgcolor: `color-mix(in srgb, ${toneColors[option.tone]} ${option.tone === "neutral" ? 38 : 52}%, var(--mui-palette-background-paper, #211e19))`,
                  boxShadow: `inset 0 2px 5px rgba(0,0,0,.5), inset 0 0 0 1.5px color-mix(in srgb, ${toneColors[option.tone]} 70%, transparent)`,
                }),
              }),
              "&:checked + span::before": { opacity: 1 },
            }}
          />
          <Box
            component="span"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1.5,
              "&::before": {
                content: '""',
                width: 8,
                height: 8,
                borderRadius: "50%",
                bgcolor: toneColors[option.tone],
                opacity: 0,
              },
              minHeight: 44,
              px: 1,
              borderRadius: "9px",
              fontSize: "0.875rem",
              fontWeight: 600,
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
