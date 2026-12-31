// Lo que comparten los selectores segmentados («Libros / Colecciones» y el
// estado de lectura): una pista suave y, dentro, segmentos concéntricos (12 px
// fuera y 9 px dentro, con 3 de margen). La elegida se marca con un borde y las
// letras de su color.
export const segmentedTrackSx = {
  p: "3px",
  gap: "3px",
  borderRadius: 1.5,
  bgcolor: "background.paper",
} as const;

export const SEGMENT_RADIUS = "9px";
export const SEGMENT_BORDER_WIDTH = "1.5px";

// El mismo diseño para un `ToggleButtonGroup` de MUI. La clase va repetida para
// ganar a MUI, que deja rectas las esquinas interiores de un grupo.
export const segmentedGroupSx = {
  ...segmentedTrackSx,
  "& .MuiToggleButtonGroup-grouped.MuiToggleButtonGroup-grouped": {
    minHeight: 44,
    m: 0,
    border: `${SEGMENT_BORDER_WIDTH} solid transparent`,
    borderRadius: SEGMENT_RADIUS,
    color: "text.secondary",
    textTransform: "none",
    fontSize: "0.875rem",
    "&.Mui-selected, &.Mui-selected:hover": {
      borderColor: "primary.main",
      bgcolor: "background.default",
      color: "primary.main",
    },
  },
} as const;
