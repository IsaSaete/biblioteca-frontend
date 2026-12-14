import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import type { LibraryView } from "../../dto/LibraryView";

interface ViewToggleProps {
  view: LibraryView;
  onChange: (view: LibraryView) => void;
}

const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const GridIcon = () => (
  <Icon>
    <rect x="4" y="4" width="7" height="7" rx="1" />
    <rect x="13" y="4" width="7" height="7" rx="1" />
    <rect x="4" y="13" width="7" height="7" rx="1" />
    <rect x="13" y="13" width="7" height="7" rx="1" />
  </Icon>
);

const ListIcon = () => (
  <Icon>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <path d="M4 6h.01M4 12h.01M4 18h.01" />
  </Icon>
);

// Tres lomos de distinta altura sobre una balda.
const ShelfIcon = () => (
  <Icon>
    <rect x="5" y="5" width="4" height="12" rx="0.5" />
    <rect x="10.5" y="8" width="4" height="9" rx="0.5" />
    <rect x="16" y="4" width="3.5" height="13" rx="0.5" />
    <path d="M3 20h18" />
  </Icon>
);

const options: { value: LibraryView; label: string; icon: React.ReactNode }[] =
  [
    { value: "grid", label: "Cuadrícula", icon: <GridIcon /> },
    { value: "list", label: "Lista", icon: <ListIcon /> },
    { value: "shelf", label: "Estantería", icon: <ShelfIcon /> },
  ];

// Elige cómo se ve la Biblioteca (HU-10, D-082): tres botones de solo icono
// juntos, con el de la vista actual marcado. Con tres vistas, un solo botón que
// alterna ya no dice a dónde lleva.
const ViewToggle = ({ view, onChange }: ViewToggleProps) => (
  <Box role="group" aria-label="Vista de biblioteca" sx={{ display: "flex" }}>
    {options.map((option) => {
      const isCurrent = option.value === view;

      return (
        <ButtonBase
          key={option.value}
          aria-label={option.label}
          aria-pressed={isCurrent}
          onClick={() => onChange(option.value)}
          sx={{
            minWidth: 44,
            minHeight: 44,
            borderRadius: 2,
            color: isCurrent ? "primary.main" : "text.secondary",
            bgcolor: isCurrent ? "background.paper" : "transparent",
            "&:hover": { bgcolor: "background.paper" },
            "&.Mui-focusVisible": {
              outline: "2px solid",
              outlineColor: "primary.main",
              outlineOffset: 2,
            },
          }}
        >
          {option.icon}
        </ButtonBase>
      );
    })}
  </Box>
);

export default ViewToggle;
