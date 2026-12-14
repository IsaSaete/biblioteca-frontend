import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { capitalizeWords } from "../../utils/capitalizeFirst";

interface TagListProps {
  tags: string[];
}

// El contorno de una etiqueta: rectángulo que acaba en punta. Lo comparten la
// ficha y el editor de etiquetas.
export const TAG_CLIP_PATH =
  "polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%)";

// Cuántas etiquetas se ven antes de «+N».
export const VISIBLE_TAGS = 3;

// Las etiquetas del libro, con forma de etiqueta (rectángulo terracota que
// acaba en punta): no parecen botones. Se ven las tres primeras y «+N» muestra el resto.
const TagList = ({ tags }: TagListProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const hiddenCount = tags.length - VISIBLE_TAGS;
  const shown = isExpanded ? tags : tags.slice(0, VISIBLE_TAGS);

  return (
    <Box
      component="ul"
      aria-label="Etiquetas"
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "8px 10px",
        m: 0,
        p: 0,
        listStyle: "none",
      }}
    >
      {shown.map((tag) => (
        <Typography
          key={tag}
          component="li"
          sx={{
            py: "6px",
            pl: "11px",
            pr: "24px",
            fontSize: "0.8125rem",
            fontWeight: 600,
            bgcolor: "primary.main",
            color: "primary.contrastText",
            borderRadius: "3px 0 0 3px",
            clipPath: TAG_CLIP_PATH,
          }}
        >
          {capitalizeWords(tag)}
        </Typography>
      ))}
      {hiddenCount > 0 && (
        <li>
          <ButtonBase
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((expanded) => !expanded)}
            sx={{
              minHeight: 44,
              px: 2,
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: "primary.dark",
              textDecoration: "underline",
              textUnderlineOffset: "0.2em",
            }}
          >
            {isExpanded ? "Ver menos" : `+${hiddenCount} más`}
          </ButtonBase>
        </li>
      )}
    </Box>
  );
};

export default TagList;
