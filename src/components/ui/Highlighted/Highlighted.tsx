import Box from "@mui/material/Box";
import { highlightMatches } from "../../../utils/highlightMatches";

interface HighlightedProps {
  text: string;
  // Lo buscado; sin él, el texto sale tal cual.
  query?: string;
}

// Un texto con las palabras buscadas marcadas, como con un rotulador (D-088):
// fondo suave del color secundario, sin negrita ni subrayado, para que el texto
// no cambie de ancho ni de forma.
const Highlighted = ({ text, query }: HighlightedProps) => {
  if (!query) {
    return <>{text}</>;
  }

  return (
    <>
      {highlightMatches(text, query).map((segment, index) =>
        segment.match ? (
          <Box
            component="mark"
            key={index}
            sx={{
              bgcolor: "secondary.main",
              color: "inherit",
              borderRadius: "2px",
              px: "1px",
            }}
          >
            {segment.text}
          </Box>
        ) : (
          segment.text
        ),
      )}
    </>
  );
};

export default Highlighted;
