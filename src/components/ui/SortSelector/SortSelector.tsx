import type { ChangeEvent } from "react";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import { useAnchoredPanel } from "../../../hooks/useAnchoredPanel";
import OptionsPanel from "../OptionsPanel/OptionsPanel";
import ToolbarButton from "../ToolbarButton/ToolbarButton";

export interface SortOption<T extends string> {
  value: T;
  // Texto completo, en la hoja y para lectores de pantalla.
  label: string;
}

interface SortSelectorProps<T extends string> {
  options: SortOption<T>[];
  value: T;
  // El orden con el que se abre la lista: si el elegido es otro, el botón lo
  // avisa con un punto.
  defaultValue: T;
  onChange: (sort: T) => void;
}

const SortIcon = () => (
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
    <path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" />
  </svg>
);

// «Orden» de una lista: un botón solo de icono (un ajuste, no un filtro) que
// abre una hoja pequeña con las opciones (mismo criterio que «Tema» en Perfil).
// El orden actual va en su nombre accesible y, si no es el de por defecto, un
// punto lo avisa. Lo usan Biblioteca y Citas.
const SortSelector = <T extends string>({
  options,
  value,
  defaultValue,
  onChange,
}: SortSelectorProps<T>) => {
  const panel = useAnchoredPanel();
  const current = options.find((option) => option.value === value);
  const currentLabel = current?.label ?? "";

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = options.find(
      (option) => option.value === event.target.value,
    );

    if (chosen) {
      onChange(chosen.value);
      panel.close();
    }
  };

  return (
    <>
      <ToolbarButton
        icon={<SortIcon />}
        hasDot={value !== defaultValue}
        ariaLabel={`Ordenar por: ${currentLabel}`}
        isExpanded={panel.isOpen}
        onClick={panel.open}
      />
      <OptionsPanel
        open={panel.isOpen}
        title="Ordenar por"
        anchorEl={panel.anchorEl}
        align="end"
        onClose={panel.close}
      >
        <RadioGroup
          aria-label="Ordenar por"
          value={value}
          onChange={handleChange}
        >
          {options.map((option) => (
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

export default SortSelector;
