import { useState } from "react";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";

interface AuthorsLineProps {
  authors: string[];
}

// A partir de cuántos autores se contrae la lista.
export const AUTHORS_COLLAPSE_FROM = 4;
const VISIBLE_AUTHORS = 2;

// Los autores del libro. Con muchos (una obra colectiva, un diccionario) la
// línea descompensa la ficha: se enseñan los dos primeros y «y N más», que
// despliega la lista entera.
const AuthorsLine = ({ authors }: AuthorsLineProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isCollapsible = authors.length >= AUTHORS_COLLAPSE_FROM;
  const shown =
    isCollapsible && !isExpanded ? authors.slice(0, VISIBLE_AUTHORS) : authors;
  const hiddenCount = authors.length - VISIBLE_AUTHORS;

  return (
    <Typography color="text.secondary" sx={{ fontSize: "1rem" }}>
      {shown.join(", ")}
      {isCollapsible && (
        <>
          {" "}
          <ButtonBase
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((expanded) => !expanded)}
            sx={{
              display: "inline",
              verticalAlign: "baseline",
              minHeight: 44,
              px: 1,
              font: "inherit",
              fontWeight: 600,
              color: "primary.dark",
              textDecoration: "underline",
              textUnderlineOffset: "0.2em",
            }}
          >
            {isExpanded ? "ver menos" : `y ${hiddenCount} más`}
          </ButtonBase>
        </>
      )}
    </Typography>
  );
};

export default AuthorsLine;
