import { Link as RouterLink, useNavigate, useParams } from "react-router";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import { parseApiError } from "../../../auth/utils/parseApiError";
import QuoteActionsMenu from "../../components/QuoteActionsMenu/QuoteActionsMenu";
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
            component={RouterLink}
            to={`/library/${quote.book.id}`}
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

  return (
    <Box
      component="main"
      sx={{ maxWidth: 480, mx: "auto", px: 4, pb: 8, display: "grid", gap: 4 }}
    >
      <Box
        sx={{
          // 16 px y no 8: en el móvil, el borde translúcido del sistema (la barra
          // de estado, con su desenfoque) llegaba a la flecha y a los puntos.
          pt: "calc(env(safe-area-inset-top) + 16px)",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        {/* Las zonas táctiles (44 px) salen hacia los lados para que la flecha y
            los puntos queden alineados con los bordes del texto de la cita. */}
        <IconButton
          aria-label="Volver"
          onClick={goBack}
          sx={{ width: 44, height: 44, ml: "-16px" }}
        >
          <BackIcon />
        </IconButton>
        {quote && (
          <QuoteActionsMenu
            quote={quote}
            onDeleted={() => void navigate(homePath, { replace: true })}
            sx={{ mr: "-15px" }}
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
