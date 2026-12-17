import { Link as RouterLink, useNavigate, useParams } from "react-router";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import { parseApiError } from "../../../auth/utils/parseApiError";
import QuoteActionsMenu from "../../components/QuoteActionsMenu/QuoteActionsMenu";
import BookCover from "../../../books/components/BookCover/BookCover";
import { useGetBookQuery } from "../../../books/booksApi";
import { useGetQuoteQuery } from "../../quotesApi";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import { visuallyHidden } from "../../../../utils/visuallyHidden";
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

const BackIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);

// Detalle de cita (HU-29, HU-30, D-090): texto completo y página; las acciones
// (compartir, editar, eliminar) están tras el «⋯» de arriba. Ir al libro solo
// ocurre si el usuario toca su fila, nunca al abrir la cita.
const QuoteDetailPage = () => {
  const navigate = useNavigate();
  const { quoteId = "" } = useParams();
  const { data: quote, isLoading, error, refetch } = useGetQuoteQuery(quoteId);
  const pageTitle = quote
    ? `Cita${quote.book ? ` de ${quote.book.title}` : ""}`
    : undefined;
  useDocumentTitle(pageTitle);
  // La cita no trae portada (api-contract.md): se toma del libro, que suele
  // estar ya en caché por la ficha.
  const { data: book } = useGetBookQuery(quote?.book?.id ?? "", {
    skip: !quote?.book,
  });
  // Dónde queda el usuario al salir: la ficha del libro de la cita o, si es una
  // cita sin libro, la pestaña Citas.
  const homePath = quote?.book ? `/library/${quote.book.id}` : "/quotes";

  // Volver al sitio de origen; si se entró directamente por el enlace, a la
  // ficha del libro de la cita.
  const goBack = () => {
    const hasHistory = (window.history.state as { idx?: number } | null)?.idx;

    if (hasHistory) {
      void navigate(-1);
    } else {
      void navigate(homePath);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <Box role="status" aria-label="Cargando la cita">
          <Skeleton variant="rounded" sx={{ height: 160 }} />
        </Box>
      );
    }

    if (parseApiError(error)?.code === "QUOTE_NOT_FOUND") {
      return (
        <Box role="alert" sx={{ textAlign: "center", py: 8 }}>
          <Typography color="text.secondary">
            Esta cita no existe o ya no está en tu biblioteca.
          </Typography>
        </Box>
      );
    }

    if (error || !quote) {
      return (
        <InlineError
          message="No hemos podido cargar esta cita."
          onRetry={() => void refetch()}
        />
      );
    }

    return (
      <Box sx={{ display: "grid", gap: 5 }}>
        <Box>
          <Box
            component="article"
            sx={{ bgcolor: "background.paper", borderRadius: 1.5, p: 4 }}
          >
            <Typography
              variant="quote"
              sx={{
                fontSize: "1.125rem",
                whiteSpace: "pre-line",
                overflowWrap: "anywhere",
              }}
            >
              {quote.text}
            </Typography>
            {formatQuotePages(quote) && (
              <Typography
                color="text.secondary"
                sx={{ mt: 2, fontSize: "0.875rem" }}
              >
                {formatQuotePages(quote)}
              </Typography>
            )}
            {quote.book ? (
              <Link
                component={RouterLink}
                to={`/library/${quote.book.id}`}
                underline="none"
                color="inherit"
                sx={{
                  mt: 4,
                  pt: 4,
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  borderTop: 1,
                  borderColor: "divider",
                }}
              >
                <Box sx={{ width: 40, flexShrink: 0 }}>
                  <BookCover
                    title={quote.book.title}
                    coverUrl={book?.coverUrl}
                    size="small"
                  />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography
                    sx={{ fontWeight: 700, overflowWrap: "anywhere" }}
                  >
                    {quote.book.title}
                  </Typography>
                  <Typography
                    color="text.secondary"
                    sx={{ fontSize: "0.875rem", overflowWrap: "anywhere" }}
                  >
                    {quote.book.authors.join(", ")}
                  </Typography>
                </Box>
                <Box
                  component="span"
                  sx={{
                    flex: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.5,
                    color: "primary.main",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                  }}
                >
                  Ir al libro
                  <ChevronIcon />
                </Box>
              </Link>
            ) : (
              quote.source && (
                <Box
                  sx={{
                    mt: 4,
                    pt: 4,
                    borderTop: 1,
                    borderColor: "divider",
                  }}
                >
                  <Typography
                    color="text.secondary"
                    sx={{ fontSize: "0.875rem" }}
                  >
                    Fuente
                  </Typography>
                  <Typography sx={{ overflowWrap: "anywhere" }}>
                    {quote.source}
                  </Typography>
                </Box>
              )
            )}
          </Box>
          <Typography
            color="text.secondary"
            sx={{ mt: 2, fontSize: "0.875rem", textAlign: "center" }}
          >
            Guardada el {formatSavedDate(quote.createdAt)}
          </Typography>
        </Box>
      </Box>
    );
  };

  return (
    <Box
      component="main"
      sx={{ maxWidth: 480, mx: "auto", px: 4, pb: 8, display: "grid", gap: 4 }}
    >
      <Box
        sx={{
          pt: "calc(env(safe-area-inset-top) + 8px)",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <IconButton
          aria-label="Volver"
          onClick={goBack}
          sx={{ width: 44, height: 44 }}
        >
          <BackIcon />
        </IconButton>
        {quote && (
          <QuoteActionsMenu
            quote={quote}
            onDeleted={() => void navigate(homePath, { replace: true })}
          />
        )}
      </Box>
      {/* La pantalla no muestra título: este solo lo leen los lectores de pantalla. */}
      <Typography component="h1" sx={visuallyHidden}>
        {pageTitle ?? "Cita"}
      </Typography>
      {renderContent()}
    </Box>
  );
};

export default QuoteDetailPage;
