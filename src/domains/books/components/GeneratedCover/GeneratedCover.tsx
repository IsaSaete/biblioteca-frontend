import Box from "@mui/material/Box";
import type { SpineColors } from "../../hooks/useSpineColors";
import "../../../../styles/landingFonts.css";

interface GeneratedCoverProps {
  title: string;
  author?: string;
  colors: SpineColors;
}

// Por debajo de este ancho el aviso «Portada no disponible» sería ilegible.
const LABEL_MIN_WIDTH = "110px";

// Portada para un libro del que no hay ninguna imagen (D-082): el color del
// lomo, el título, el autor y un aviso de que la portada no está disponible. Se
// dibuja a la medida de su contenedor (unidades `cqw`), así que sirve igual en
// la cuadrícula, la lista, la ficha y el libro abierto de la estantería. Los
// textos van como contenido CSS (`data-text`): el nombre accesible lo da quien la
// usa (`BookCover`), y así el título no se repite en el árbol junto al texto de
// la tarjeta que ya lo lleva.
const GeneratedCover = ({ title, author, colors }: GeneratedCoverProps) => (
  <Box
    data-testid="generated-cover"
    sx={{
      position: "relative",
      width: "100%",
      height: "100%",
      containerType: "inline-size",
    }}
  >
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "4cqw",
        textAlign: "center",
        px: "10cqw",
        pt: "12cqw",
        pb: "18cqw",
        bgcolor: colors.background,
        color: colors.text,
        backgroundImage:
          "linear-gradient(135deg, rgba(255,255,255,.14), rgba(0,0,0,.12))",
        "&::before, &::after": {
          content: '""',
          position: "absolute",
          left: "10cqw",
          right: "10cqw",
          height: "1.2cqw",
          bgcolor: "currentColor",
          opacity: 0.45,
        },
        "&::before": { top: "9cqw" },
        "&::after": { bottom: "15cqw" },
      }}
    >
      <Box
        component="span"
        data-text={title}
        sx={{
          "&::before": { content: "attr(data-text)" },
          typography: "landingDisplay",
          fontWeight: 500,
          fontSize: "10.5cqw",
          lineHeight: 1.2,
          overflowWrap: "anywhere",
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 4,
          overflow: "hidden",
        }}
      ></Box>
      {author && (
        <Box
          component="span"
          data-text={author}
          sx={{
            "&::before": { content: "attr(data-text)" },
            typography: "landingNote",
            fontSize: "6.5cqw",
            lineHeight: 1.3,
            opacity: 0.9,
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: 2,
            overflow: "hidden",
          }}
        ></Box>
      )}
      <Box
        component="span"
        data-text="Portada no disponible"
        sx={{
          "&::before": { content: "attr(data-text)" },
          position: "absolute",
          left: 0,
          right: 0,
          bottom: "4cqw",
          fontSize: "4.4cqw",
          fontWeight: 600,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          opacity: 0.85,
          [`@container (max-width: ${LABEL_MIN_WIDTH})`]: { display: "none" },
        }}
      ></Box>
    </Box>
  </Box>
);

export default GeneratedCover;
