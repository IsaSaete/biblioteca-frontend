import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import type { Quote } from "../../dto/Quote";
import { formatQuotePages } from "../../utils/formatQuotePages";

const formatSavedDate = (isoDate: string): string => {
  const date = new Date(isoDate);

  return Number.isNaN(date.getTime())
    ? isoDate
    : date.toLocaleDateString("es", { dateStyle: "medium", timeZone: "UTC" });
};

const ChevronIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

interface QuoteDetailContentProps {
  quote: Quote;
  // En la landing se enseña igual que en la app, pero sin enlazar a ningún
  // libro.
  isPreview?: boolean;
}

// El texto completo de una cita, de dónde sale y cuándo se guardó (D-090).
const QuoteDetailContent = ({
  quote,
  isPreview = false,
}: QuoteDetailContentProps) => {
  const pages = formatQuotePages(quote);
  // El recuadro de abajo: el libro (autor y «título · página») o, si la cita
  // no tiene libro, su fuente y la página.
  const origin = quote.book
    ? {
        top: quote.book.authors.join(", "),
        bottom: [quote.book.title, pages].filter(Boolean).join(" · "),
      }
    : { top: quote.source ?? "", bottom: quote.source ? (pages ?? "") : "" };
  const originBoxSx = {
    display: "flex",
    alignItems: "center",
    gap: 3,
    bgcolor: "background.paper",
    borderRadius: 1.5,
    px: 3.5,
    py: 3,
  } as const;
  const originText = (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography
        sx={{
          fontSize: "0.8125rem",
          fontWeight: 500,
          overflowWrap: "anywhere",
        }}
      >
        {origin.top || (pages ?? "")}
      </Typography>
      {origin.bottom && (
        <Typography
          color="text.secondary"
          sx={{
            fontSize: "0.8125rem",
            fontStyle: quote.book ? "italic" : "normal",
            overflowWrap: "anywhere",
          }}
        >
          {origin.bottom}
        </Typography>
      )}
    </Box>
  );

  return (
    <Box sx={{ display: "grid", gap: 4 }}>
      <Typography
        component="article"
        variant="quote"
        sx={{
          fontSize: "1.25rem",
          lineHeight: 1.55,
          whiteSpace: "pre-line",
          overflowWrap: "anywhere",
        }}
      >
        {quote.text}
      </Typography>
      {quote.book ? (
        <Link
          {...(isPreview
            ? { component: "div" as const }
            : { component: RouterLink, to: `/library/${quote.book.id}` })}
          underline="none"
          color="inherit"
          sx={originBoxSx}
        >
          {originText}
          <Box
            component="span"
            sx={{
              flex: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: 0.5,
              color: "primary.main",
              fontSize: "0.8125rem",
              fontWeight: 500,
            }}
          >
            Ir al libro
            <ChevronIcon />
          </Box>
        </Link>
      ) : (
        (quote.source || pages) && <Box sx={originBoxSx}>{originText}</Box>
      )}
      <Typography
        color="text.secondary"
        sx={{ fontSize: "0.875rem", textAlign: "center" }}
      >
        Guardada el {formatSavedDate(quote.createdAt)}
      </Typography>
    </Box>
  );
};

export default QuoteDetailContent;
