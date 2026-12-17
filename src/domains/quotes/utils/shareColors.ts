import type { Palette } from "@mui/material/styles";
import theme from "../../../theme/theme";
import type { ShareColors, ShareTemplate } from "./renderQuoteImage";

type SchemesTheme = {
  colorSchemes: Record<"light" | "dark", { palette: Palette }>;
};

const { light, dark } = (theme as unknown as SchemesTheme).colorSchemes;

// Los colores de cada estilo de imagen salen de la paleta de la app (no hay
// valores sueltos): Papel y Terracota, de la clara; Noche, de la oscura. La
// imagen es igual con el tema claro y con el oscuro.
export const shareColors: Record<ShareTemplate, ShareColors> = {
  paper: {
    background: light.palette.background.paper,
    text: light.palette.text.primary,
    muted: light.palette.text.secondary,
    accent: light.palette.primary.main,
  },
  terracotta: {
    background: light.palette.primary.main,
    text: light.palette.primary.contrastText,
    muted: light.palette.primary.contrastText,
    accent: light.palette.secondary.main,
  },
  night: {
    background: dark.palette.background.default,
    text: dark.palette.text.primary,
    muted: dark.palette.text.secondary,
    accent: dark.palette.primary.main,
  },
};
