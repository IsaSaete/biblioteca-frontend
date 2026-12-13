import { useTheme } from "@mui/material/styles";
import type { LandingPalette } from "../../../theme/theme";
import { themeVars } from "../../../utils/themeVars";
import {
  fallbackSpineIndex,
  isHexColor,
  spineTextColor,
} from "../utils/spineColors";

const SPINE_KEYS = [
  ["spine1", "onSpine1"],
  ["spine2", "onSpine2"],
  ["spine3", "onSpine3"],
  ["spine4", "onSpine4"],
  ["spine5", "onSpine5"],
  ["spine6", "onSpine6"],
] as const;

export interface SpineColors {
  background: string;
  text: string;
}

// El color de un libro: su `spineColor` (calculado por el backend a partir de la
// portada) con el texto que mejor contraste da; o, si aún no lo tiene, uno de
// los lomos de la paleta elegido según `seed` (D-082).
export const useSpineColors = (
  spineColor: string | undefined,
  seed: string,
): SpineColors => {
  const theme = useTheme();
  const { palette } = themeVars(theme);
  const landing: LandingPalette | undefined = palette.landing;

  if (isHexColor(spineColor)) {
    return { background: spineColor, text: spineTextColor(spineColor) };
  }

  const [background, text] =
    SPINE_KEYS[fallbackSpineIndex(seed) - 1] ?? SPINE_KEYS[0];

  // Un tema sin la paleta de la landing (algunos tests) usa el color secundario.
  return {
    background: landing?.[background] ?? palette.secondary.main,
    text: landing?.[text] ?? palette.secondary.contrastText,
  };
};
