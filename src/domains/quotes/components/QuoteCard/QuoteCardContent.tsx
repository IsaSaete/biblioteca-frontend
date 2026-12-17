import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Highlighted from "../../../../components/ui/Highlighted/Highlighted";
import type { Quote } from "../../dto/Quote";
import { excerptAroundMatch } from "../../../../utils/excerptAroundMatch";
import { formatQuoteDate } from "../../utils/formatQuoteDate";
import { formatQuotePages } from "../../utils/formatQuotePages";
import BookReference from "../BookReference/BookReference";
import { referenceLineSx } from "../BookReference/referenceLineSx";

// Cuánto texto cabe a la vista en la tarjeta (tres líneas), aproximadamente.
const CARD_VISIBLE_CHARS = 120;

interface QuoteCardContentProps {
  quote: Quote;
  showBook?: boolean;
  // Deja sitio al final del pie al «⋯» de la tarjeta, para que no tape nada.
  reserveMenuSpace?: boolean;
  // Lo buscado, para marcarlo en el texto y en el libro (D-088).
  highlight?: string;
}

// Una cita sin libro, con la tipografía del libro: con fuente, la fuente arriba
// y debajo cuándo se guardó, en dos niveles; sin fuente, solo «Guardada el…»,
// en una línea centrada con el icono. Ocupa lo mismo que una cita con libro.
const SourceReference = ({
  quote,
  highlight,
}: {
  quote: Quote;
  highlight?: string;
}) => {
  const saved = `Guardada el ${formatQuoteDate(quote.createdAt)}`;

  if (!quote.source) {
    return (
      <Box
        sx={{
          minWidth: 0,
          // Dos líneas de alto, para medir lo mismo, con la fecha en medio.
          minHeight: "3em",
          display: "flex",
          alignItems: "center",
        }}
      >
        <Box sx={{ ...referenceLineSx, fontWeight: 500 }}>{saved}</Box>
      </Box>
    );
  }

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ ...referenceLineSx, fontWeight: 500 }}>
        <Highlighted text={quote.source} query={highlight} />
      </Box>
      <Box component="em" sx={{ ...referenceLineSx, display: "block" }}>
        {saved}
      </Box>
    </Box>
  );
};

// Texto en Lora cursiva, truncado a 3 líneas, y un pie separado por una línea
// fina: el
// libro (autor en negrita y, debajo, título en cursiva, cada uno en una sola
// línea), la página en una pastilla («p. 7») y, si la tarjeta lleva «⋯», su
// sitio al final. Sin el libro a la vista, solo la página, si la hay.
const QuoteCardContent = ({
  quote,
  showBook = true,
  reserveMenuSpace = false,
  highlight,
}: QuoteCardContentProps) => {
  const pages = formatQuotePages(quote);
  const hasFooter = showBook || Boolean(pages) || reserveMenuSpace;

  return (
    <>
      <Typography
        variant="quote"
        sx={{
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 3,
          overflow: "hidden",
          overflowWrap: "anywhere",
          mb: hasFooter ? 3 : 0,
        }}
      >
        <Highlighted
          text={
            highlight
              ? excerptAroundMatch(quote.text, highlight, CARD_VISIBLE_CHARS)
              : quote.text
          }
          query={highlight}
        />
      </Typography>
      {hasFooter && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2.5,
            mt: "auto",
            pt: 1.5,
            borderTop: 1,
            borderColor: "secondary.main",
            // El «⋯» (44 px) va fuera del enlace, encima de este hueco.
            minHeight: reserveMenuSpace ? 50 : undefined,
            pr: reserveMenuSpace ? "44px" : 0,
            fontSize: "0.8125rem",
          }}
        >
          {showBook && (
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {quote.book ? (
                <BookReference
                  title={quote.book.title}
                  authors={quote.book.authors}
                  highlight={highlight}
                />
              ) : (
                <SourceReference quote={quote} highlight={highlight} />
              )}
            </Box>
          )}
          {pages && (
            <Box
              component="span"
              sx={{
                flex: "none",
                ml: "auto",
                px: "9px",
                py: "3px",
                borderRadius: 999,
                bgcolor: "background.default",
                color: "text.secondary",
                fontSize: "0.75rem",
                fontWeight: 500,
                lineHeight: 1.4,
              }}
            >
              {pages}
            </Box>
          )}
        </Box>
      )}
    </>
  );
};

export default QuoteCardContent;
