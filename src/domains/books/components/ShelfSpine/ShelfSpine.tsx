import ButtonBase from "@mui/material/ButtonBase";
import Box from "@mui/material/Box";
import type { LibraryBook } from "../../dto/LibraryBook";
import { useSpineColors } from "../../hooks/useSpineColors";
import { SPINE_FONT_FAMILY } from "../../utils/measureText";
import type { SpineTitleLayout } from "../../utils/spineTitle";

export interface SpineOrigin {
  // Centro del lomo en la ventana y su medida.
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ShelfSpineProps {
  book: LibraryBook;
  width: number;
  layout: SpineTitleLayout;
  // Su libro está fuera de la balda: el hueco queda vacío.
  isOut: boolean;
  onOpen: (origin: SpineOrigin, element: HTMLButtonElement) => void;
}

// Las bandas del lomo toman el color del texto (`currentColor`): claras sobre
// los lomos oscuros y oscuras sobre los claros.
const BAND = "color-mix(in srgb, currentColor 32%, transparent)";

// Un lomo de la estantería (D-082): un botón con el título en vertical, de abajo
// arriba. Su nombre accesible lleva título y autores; el título completo está
// también en `title`, aunque el lomo lo muestre acortado.
const ShelfSpine = ({
  book,
  width,
  layout,
  isOut,
  onOpen,
}: ShelfSpineProps) => {
  const colors = useSpineColors(book.spineColor, book.title);
  const authors = book.authors.join(", ");

  return (
    <Box component="li" sx={{ listStyle: "none", display: "flex" }}>
      <ButtonBase
        aria-label={authors ? `${book.title}, ${authors}` : book.title}
        title={book.title}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();

          onOpen(
            {
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
              width: rect.width,
              height: rect.height,
            },
            event.currentTarget,
          );
        }}
        sx={{
          position: "relative",
          width,
          height: layout.height,
          overflow: "hidden",
          justifyContent: "center",
          alignItems: "center",
          borderRadius: "2px 2px 0 0",
          bgcolor: colors.background,
          color: colors.text,
          visibility: isOut ? "hidden" : "visible",
          boxShadow:
            "inset -3px 0 0 rgba(0,0,0,.15), inset 2px 0 0 rgba(255,255,255,.14)",
          transition: "transform .35s cubic-bezier(.3,1.4,.5,1)",
          "&::before, &::after": {
            content: '""',
            position: "absolute",
            left: 0,
            right: 0,
            height: 2,
            bgcolor: BAND,
          },
          "&::before": { top: 14 },
          "&::after": { bottom: 16 },
          "&:hover, &.Mui-focusVisible": { transform: "translateY(-9px)" },
          "&.Mui-focusVisible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: 2,
          },
          "@media (prefers-reduced-motion: reduce)": {
            transition: "none",
            "&:hover, &.Mui-focusVisible": { transform: "none" },
          },
        }}
      >
        {book.favorite && (
          <Box
            component="span"
            aria-hidden="true"
            sx={{
              position: "absolute",
              top: 0,
              left: "50%",
              ml: "-4px",
              width: 8,
              height: 26,
              bgcolor: "primary.main",
              clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)",
            }}
          />
        )}
        <Box
          component="span"
          aria-hidden="true"
          sx={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
            whiteSpace: "pre",
            textAlign: "center",
            lineHeight: 1.15,
            overflow: "hidden",
            textOverflow: layout.isTruncated ? "ellipsis" : "clip",
            maxHeight: "calc(100% - 58px)",
            fontFamily: SPINE_FONT_FAMILY,
            fontWeight: 500,
            fontSize: layout.fontSize,
            letterSpacing: "0.02em",
          }}
        >
          {layout.lines.join("\n")}
        </Box>
      </ButtonBase>
    </Box>
  );
};

export default ShelfSpine;
