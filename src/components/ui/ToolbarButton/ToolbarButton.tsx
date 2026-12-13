import type { MouseEvent, ReactNode } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

interface ToolbarButtonProps {
  // Sin texto, el botón es solo icono y necesita `ariaLabel`.
  children?: ReactNode;
  icon?: ReactNode;
  // Flecha tras el texto: el botón abre una hoja con opciones.
  hasChevron?: boolean;
  // Cuenta de elementos activos (por ejemplo, filtros) en una insignia.
  badge?: number;
  // Punto sobre el icono: algo está distinto de lo habitual (por ejemplo, un
  // orden que no es el de por defecto) y no hay texto que lo diga.
  hasDot?: boolean;
  ariaLabel?: string;
  // El panel que abre está desplegado (para lectores de pantalla).
  isExpanded?: boolean;
  // Recibe el evento: el botón pulsado es el ancla del panel en pantallas anchas.
  onClick: (event: MouseEvent<HTMLElement>) => void;
}

const ChevronDownIcon = () => (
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
  >
    <path d="M5 9l7 7 7-7" />
  </svg>
);

// Botón de las barras de herramientas de las listas (filtros y orden de
// Biblioteca y Citas): texto con su icono, flecha o insignia (o solo el icono,
// con un punto si algo está cambiado), sin fondo ni
// borde, para que la acción principal de la pantalla sea lo único con color. Mide
// 44px de alto para tocarlo bien; al pasar el ratón, un fondo muy suave.
const ToolbarButton = ({
  children,
  icon,
  hasChevron = false,
  badge = 0,
  hasDot = false,
  ariaLabel,
  isExpanded = false,
  onClick,
}: ToolbarButtonProps) => (
  <ButtonBase
    onClick={onClick}
    aria-haspopup="dialog"
    aria-expanded={isExpanded}
    aria-label={ariaLabel}
    // Solo icono: en escritorio, el nombre aparece al pasar el ratón.
    title={children ? undefined : ariaLabel}
    sx={{
      minHeight: 44,
      minWidth: 44,
      maxWidth: "100%",
      px: 2,
      gap: 2,
      borderRadius: 2,
      color: "text.primary",
      fontSize: "0.875rem",
      fontWeight: 500,
      "&:hover": { bgcolor: "background.paper" },
      "&.Mui-focusVisible": {
        outline: "2px solid",
        outlineColor: "primary.main",
        outlineOffset: 2,
      },
    }}
  >
    {icon}
    {hasDot && (
      <Box
        component="span"
        data-testid="toolbar-dot"
        aria-hidden="true"
        sx={{
          position: "absolute",
          top: 8,
          right: 8,
          width: 8,
          height: 8,
          borderRadius: "50%",
          bgcolor: "primary.main",
        }}
      />
    )}
    {children && (
      <Box
        component="span"
        sx={{
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </Box>
    )}
    {badge > 0 && (
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          minWidth: 20,
          height: 20,
          px: 1,
          borderRadius: "999px",
          display: "grid",
          placeItems: "center",
          bgcolor: "primary.main",
          color: "primary.contrastText",
          fontSize: "0.75rem",
        }}
      >
        {badge}
      </Box>
    )}
    {hasChevron && <ChevronDownIcon />}
  </ButtonBase>
);

export default ToolbarButton;
