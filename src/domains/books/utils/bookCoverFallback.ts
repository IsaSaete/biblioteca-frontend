import type { Palette } from "@mui/material/styles";
import theme from "../../../theme/theme";
import type { LandingPalette } from "../../../theme/theme";
import { fallbackSpineIndex, isHexColor, spineTextColor } from "./spineColors";

const { light } = (
  theme as unknown as {
    colorSchemes: {
      light: { palette: Palette & { landing: LandingPalette } };
    };
  }
).colorSchemes;

// Los colores de la portada dibujada, con los valores reales de la paleta: el
// lienzo no entiende las variables CSS que usa la pantalla (`useSpineColors`).
export const bookCoverFallback = (
  spineColor: string | undefined,
  seed: string,
): { background: string; text: string } => {
  if (isHexColor(spineColor)) {
    return { background: spineColor, text: spineTextColor(spineColor) };
  }

  const spines = [
    [light.palette.landing.spine1, light.palette.landing.onSpine1],
    [light.palette.landing.spine2, light.palette.landing.onSpine2],
    [light.palette.landing.spine3, light.palette.landing.onSpine3],
    [light.palette.landing.spine4, light.palette.landing.onSpine4],
    [light.palette.landing.spine5, light.palette.landing.onSpine5],
    [light.palette.landing.spine6, light.palette.landing.onSpine6],
  ] as const;
  const [background, text] = spines[fallbackSpineIndex(seed) - 1] ?? spines[0];

  return { background, text };
};
