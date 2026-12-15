import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

interface SheetOptionProps {
  label: string;
  count?: number;
  selected: boolean;
  // La opción no se puede elegir ahora (por ejemplo, se llegó al máximo).
  disabled?: boolean;
  onClick: () => void;
}

// Fila de una opción dentro de una hoja inferior: nombre (con ✓ si es la
// elegida) y, opcionalmente, cuántos elementos tiene.
const SheetOption = ({
  label,
  count,
  selected,
  disabled = false,
  onClick,
}: SheetOptionProps) => (
  <ButtonBase
    onClick={onClick}
    disabled={disabled}
    aria-pressed={selected}
    sx={{
      width: "100%",
      minHeight: 44,
      px: 2,
      justifyContent: "space-between",
      textAlign: "left",
      borderRadius: 1.5,
      gap: 3,
      "&.Mui-disabled": { opacity: 0.5 },
    }}
  >
    <Typography
      sx={{
        fontSize: "1rem",
        fontWeight: selected ? 500 : 400,
        // Lo elegido va en terracota, además de con la ✓: el color solo no
        // basta para quien no lo distingue.
        color: selected ? "primary.main" : "text.primary",
        overflowWrap: "anywhere",
      }}
    >
      {selected && <span aria-hidden="true">✓ </span>}
      {label}
    </Typography>
    {count !== undefined && (
      <Typography color="text.secondary" sx={{ fontSize: "0.875rem" }}>
        {count}
      </Typography>
    )}
  </ButtonBase>
);

export default SheetOption;
