import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

interface CollapsibleFilterSectionProps {
  title: string;
  // Lo elegido, a la vista aunque la sección esté plegada.
  summary: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

// Sección plegable de la hoja de Filtros («Etiquetas», «Géneros»): se abre
// plegada siempre, porque con muchas opciones ocuparía la hoja entera y
// escondería el resto de filtros.
const CollapsibleFilterSection = ({
  title,
  summary,
  isOpen,
  onToggle,
  children,
}: CollapsibleFilterSectionProps) => (
  <Box>
    <ButtonBase
      aria-expanded={isOpen}
      onClick={onToggle}
      sx={{
        width: "100%",
        minHeight: 48,
        px: 2,
        borderRadius: 1.5,
        justifyContent: "space-between",
        textAlign: "left",
        "&.Mui-focusVisible": {
          outline: "2px solid",
          outlineColor: "primary.main",
          outlineOffset: 2,
        },
      }}
    >
      <Typography component="span">
        {title}
        {summary && (
          <Box component="span" sx={{ ml: 2, color: "primary.main" }}>
            · {summary}
          </Box>
        )}
      </Typography>
      {/* Ocupa el ancho de un interruptor y la flecha va pegada a su borde
          derecho: queda alineada con el final de los interruptores de
          Favoritos y Prestados. */}
      <Box
        component="span"
        sx={{
          width: 58,
          pr: "12px",
          display: "flex",
          justifyContent: "flex-end",
        }}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{ transform: isOpen ? "rotate(180deg)" : "none" }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </Box>
    </ButtonBase>
    {isOpen && children}
  </Box>
);

export default CollapsibleFilterSection;
