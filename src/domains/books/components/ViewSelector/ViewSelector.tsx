import type { ChangeEvent } from "react";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import OptionsPanel from "../../../../components/ui/OptionsPanel/OptionsPanel";
import ToolbarButton from "../../../../components/ui/ToolbarButton/ToolbarButton";
import { useAnchoredPanel } from "../../../../hooks/useAnchoredPanel";
import type { LibraryView } from "../../dto/LibraryView";

interface ViewSelectorProps {
  view: LibraryView;
  onChange: (view: LibraryView) => void;
  // Las vistas que se ofrecen; por defecto, las tres.
  views?: LibraryView[];
  title?: string;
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

const isLibraryView = (value: string): value is LibraryView =>
  options.some((option) => option.value === value);

// Elige cómo se ve la Biblioteca (HU-10, D-082): un solo botón con el icono de
// la vista actual, junto al título, que abre una hoja con las tres vistas. Con
// tres vistas, tres iconos seguidos ocupaban media cabecera en un móvil.
const ViewSelector = ({
  view,
  onChange,
  views,
  title = "Vista de biblioteca",
}: ViewSelectorProps) => {
  const panel = useAnchoredPanel();
  const current = options.find((option) => option.value === view);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (isLibraryView(event.target.value)) {
      onChange(event.target.value);
      panel.close();
    }
  };

  return (
    <>
      <ToolbarButton
        icon={current?.icon}
        ariaLabel={`Vista: ${current?.label ?? ""}`}
        isExpanded={panel.isOpen}
        onClick={panel.open}
      />
      <OptionsPanel
        open={panel.isOpen}
        title={title}
        anchorEl={panel.anchorEl}
        align="end"
        onClose={panel.close}
      >
        <RadioGroup aria-label={title} value={view} onChange={handleChange}>
          {options
            .filter((option) => !views || views.includes(option.value))
            .map((option) => (
              <FormControlLabel
                key={option.value}
                value={option.value}
                label={option.label}
                control={<Radio />}
                sx={{ minHeight: 44 }}
              />
            ))}
        </RadioGroup>
      </OptionsPanel>
    </>
  );
};

export default ViewSelector;
