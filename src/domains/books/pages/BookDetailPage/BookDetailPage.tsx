import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import ExpandableText from "../../../../components/ui/ExpandableText/ExpandableText";
import Button from "../../../../components/ui/Button/Button";
import ConfirmDialog from "../../../../components/ui/ConfirmDialog/ConfirmDialog";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import { parseApiError } from "../../../auth/utils/parseApiError";
import {
  useGetBookQuery,
  useDeleteBookMutation,
  useGetBooksQuery,
  useUpdateEjemplarMutation,
} from "../../booksApi";
import AuthorsLine from "../../components/AuthorsLine/AuthorsLine";
import BookCover from "../../components/BookCover/BookCover";
import EditBookDialog from "../../components/EditBookDialog/EditBookDialog";
import EjemplarDataSection from "../../components/EjemplarDataSection/EjemplarDataSection";
import BookQuotesSection from "../../../quotes/components/BookQuotesSection/BookQuotesSection";
import LoanSection from "../../components/LoanSection/LoanSection";
import ShareBookSheet from "../../components/ShareBookSheet/ShareBookSheet";
import { useReadingStatus } from "../../hooks/useReadingStatus";
import StatusSelector from "../../components/StatusSelector/StatusSelector";
import TagList from "../../components/TagList/TagList";
import { getTagSuggestions } from "../../utils/getTagSuggestions";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import { formatLanguage } from "../../utils/formatLanguage";

// En móvil y tablet la ficha es una columna con las zonas apiladas en este
// orden. En escritorio (≥ 1024 px) la identidad del libro queda fija a la
// izquierda y el resto —sinopsis, ejemplar, citas y eliminar— fluye a su altura
// natural a la derecha (pantallas-y-flujos.md, «Reglas de adaptación»).
const contentGridSx = {
  display: "grid",
  gap: 5,
  gridTemplateAreas: '"info" "synopsis" "ejemplar" "quotes" "danger"',
  gridTemplateColumns: "minmax(0, 1fr)",
  "@media (min-width: 1024px)": {
    gridTemplateAreas: '"info synopsis" "info ejemplar" "info quotes"',
    gridTemplateColumns: "minmax(0, 320px) minmax(0, 1fr)",
    columnGap: 8,
    alignItems: "start",
  },
} as const;

// La columna izquierda: la identidad del libro (fija al bajar) y, a continuación
// y con un hueco fijo, «Eliminar libro» (solo en escritorio).
const sideSx = {
  gridArea: "info",
  display: "flex",
  flexDirection: "column",
  gap: 8,
  minWidth: 0,
} as const;

const identitySx = {
  display: "grid",
  gap: 5,
  justifyItems: "center",
  minWidth: 0,
  "@media (min-width: 1024px)": {
    position: "sticky",
    top: 16,
  },
} as const;

const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
  </svg>
);

const PencilIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </svg>
);

const ShareIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 15V3.5M8 7l4-4 4 4M7 11H5.5v9.5h13V11H17" />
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

// Ficha de libro (HU-20): por ahora los datos del libro, su estado y la
// sinopsis. Los datos del ejemplar, las etiquetas, el favorito, las citas y
// eliminar se añaden con sus historias; no se muestra nada que no funcione.
const BookDetailPage = () => {
  const [isSharing, setIsSharing] = useState(false);
  const navigate = useNavigate();
  const { bookId = "" } = useParams();
  const theme = useTheme();
  // Mismo punto que el layout con sesión: desde aquí es escritorio.
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const {
    data: book,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetBookQuery(bookId);
  const readingStatus = useReadingStatus(book, isFetching);
  useDocumentTitle(book?.title);
  const [updateEjemplar, { isError: hasUpdateFailed, isLoading: isUpdating }] =
    useUpdateEjemplarMutation();
  // Sugerencias a partir de los libros que ya hay cargados: el contrato no
  // tiene un endpoint de etiquetas.
  const { data: library } = useGetBooksQuery();
  const location = useLocation();
  // Desde la contraportada del libro abierto («Añádela desde la ficha») se
  // llega con la señal `addSynopsis`: el editor nace abierto en la sinopsis.
  const [wantsToAddSynopsis] = useState(
    (location.state as { addSynopsis?: boolean } | null)?.addSynopsis === true,
  );
  const [isEditingBook, setIsEditingBook] = useState(wantsToAddSynopsis);
  // Desde «Añadir datos» el editor se abre ya en los datos del ejemplar.
  const [editsEjemplar, setEditsEjemplar] = useState(false);

  const [editsSynopsis, setEditsSynopsis] = useState(wantsToAddSynopsis);

  // Limpia la señal para que no se repita al volver a esta ficha.
  useEffect(() => {
    if (wantsToAddSynopsis) {
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [wantsToAddSynopsis, navigate, location.pathname]);

  const openEditor = (atEjemplar: boolean, atSynopsis = false) => {
    setEditsEjemplar(atEjemplar);
    setEditsSynopsis(atSynopsis);
    setIsEditingBook(true);
  };
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [deleteBook, { isLoading: isDeleting, isError: hasDeleteFailed }] =
    useDeleteBookMutation();

  // Prestar y devolver son un PATCH del ejemplar; la hoja se cierra solo si el
  // servidor lo acepta.
  const changeLoan = async (loan: { borrowerName: string } | null) => {
    if (!book) {
      return false;
    }

    const result = await updateEjemplar({
      bookId: book.id,
      changes: { loan },
    });

    return !result.error;
  };

  const handleDelete = async () => {
    const result = await deleteBook(bookId);

    if (!result.error) {
      await navigate("/library", { replace: true });
    }
  };

  // Volver al sitio de origen (Biblioteca o Citas); si se entró directamente
  // por el enlace, a la Biblioteca.
  const goBack = () => {
    const hasHistory = (window.history.state as { idx?: number } | null)?.idx;

    if (hasHistory) {
      void navigate(-1);
    } else {
      void navigate("/library");
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <Box role="status" aria-label="Cargando el libro">
          <Skeleton
            variant="rounded"
            sx={{ width: 160, height: 240, mx: "auto" }}
          />
        </Box>
      );
    }

    if (parseApiError(error)?.code === "BOOK_NOT_FOUND") {
      return (
        <Box role="alert" sx={{ textAlign: "center", py: 8 }}>
          <Typography color="text.secondary">
            Este libro no está en tu biblioteca.
          </Typography>
        </Box>
      );
    }

    if (error || !book) {
      return (
        <InlineError
          message="No hemos podido cargar este libro."
          onRetry={() => void refetch()}
        />
      );
    }

    const details = [
      book.publisher,
      book.publishedYear?.toString(),
      book.pageCount ? `${book.pageCount} páginas` : undefined,
      book.language ? formatLanguage(book.language) : undefined,
    ].filter((detail): detail is string => Boolean(detail));

    // «Eliminar libro» se pinta una sola vez: al pie de la identidad fija en
    // escritorio y al final de la página en móvil y tablet.
    const deleteBlock = (
      <>
        {hasDeleteFailed && (
          <Alert severity="error" sx={{ width: "100%" }}>
            No se pudo eliminar el libro. Inténtalo de nuevo.
          </Alert>
        )}
        <Button
          variant="text"
          onClick={() => setIsConfirmingDelete(true)}
          sx={{
            justifySelf: "center",
            color: "error.main",
            fontSize: "0.875rem",
            textDecoration: "underline",
            textUnderlineOffset: "0.2em",
          }}
        >
          Eliminar libro de mi biblioteca
        </Button>
        <ConfirmDialog
          open={isConfirmingDelete}
          title="¿Eliminar este libro?"
          description="Se quitará de tu biblioteca junto con sus citas. Esta acción no se puede deshacer."
          confirmLabel="Sí, eliminar"
          pendingLabel="Eliminando…"
          isPending={isDeleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setIsConfirmingDelete(false)}
        />
      </>
    );

    return (
      <Box sx={contentGridSx}>
        <Box sx={sideSx}>
          <Box sx={identitySx}>
            <Box sx={{ width: 160 }}>
              <BookCover
                title={book.title}
                coverUrl={book.coverUrl}
                author={book.authors.join(", ")}
                spineColor={book.spineColor}
              />
            </Box>
            <Box sx={{ textAlign: "center" }}>
              <Typography
                variant="h6"
                component="h1"
                sx={{ fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.25 }}
              >
                {book.title}
              </Typography>
              <AuthorsLine authors={book.authors} />
              <Typography
                color="text.secondary"
                sx={{ mt: 1, fontSize: "0.875rem" }}
              >
                {details.join(" · ")}
              </Typography>
              {book.categories && book.categories.length > 0 && (
                <Typography
                  color="text.secondary"
                  sx={{ mt: 0.5, fontSize: "0.875rem" }}
                >
                  {book.categories.join(" · ")}
                </Typography>
              )}
            </Box>
            <Box sx={{ width: "100%", display: "grid", gap: 3 }}>
              <StatusSelector
                status={readingStatus.status ?? book.status}
                onChange={readingStatus.changeStatus}
              />
              <LoanSection
                loan={book.loan}
                isPending={isUpdating}
                hasFailed={hasUpdateFailed}
                onSave={(borrowerName) => changeLoan({ borrowerName })}
                onReturn={() => changeLoan(null)}
              />
            </Box>
            {book.tags && book.tags.length > 0 && (
              <Box sx={{ width: "100%", textAlign: "left" }}>
                <Typography
                  component="h2"
                  color="text.secondary"
                  sx={{ mb: 2, fontSize: "0.875rem" }}
                >
                  Etiquetas
                </Typography>
                <TagList tags={book.tags} />
              </Box>
            )}
            {isEditingBook && (
              <EditBookDialog
                book={book}
                tagSuggestions={getTagSuggestions(library?.items ?? [])}
                scrollToEjemplar={editsEjemplar}
                focusSynopsis={editsSynopsis}
                onClose={() => setIsEditingBook(false)}
              />
            )}
          </Box>
          {isDesktop && (
            <Box sx={{ width: "100%", display: "grid", gap: 5 }}>
              {deleteBlock}
            </Box>
          )}
        </Box>
        <Box sx={{ gridArea: "synopsis", minWidth: 0 }}>
          <Box
            component="section"
            aria-labelledby="synopsis-title"
            sx={{ width: "100%" }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                minHeight: 44,
              }}
            >
              <Typography
                id="synopsis-title"
                component="h2"
                color="text.secondary"
                sx={{ fontSize: "0.875rem" }}
              >
                Sinopsis
              </Typography>
              {!book.synopsis && (
                <Link
                  component="button"
                  type="button"
                  underline="none"
                  onClick={() => openEditor(false, true)}
                  sx={{
                    font: "inherit",
                    fontSize: "0.875rem",
                    color: "primary.main",
                    minHeight: 44,
                  }}
                >
                  Añadir sinopsis
                </Link>
              )}
            </Box>
            <Box
              sx={{
                bgcolor: "background.paper",
                borderRadius: 1.5,
                p: 4,
              }}
            >
              {book.synopsis ? (
                <ExpandableText text={book.synopsis} />
              ) : (
                <Typography color="text.secondary" sx={{ fontSize: "1rem" }}>
                  Este libro todavía no tiene sinopsis.
                </Typography>
              )}
            </Box>
          </Box>
        </Box>
        <Box sx={{ gridArea: "ejemplar", minWidth: 0 }}>
          <EjemplarDataSection book={book} onEdit={() => openEditor(true)} />
        </Box>
        <Box sx={{ gridArea: "quotes", minWidth: 0 }}>
          <BookQuotesSection
            bookId={book.id}
            ejemplarId={book.ejemplarId}
            bookTitle={book.title}
          />
        </Box>
        {!isDesktop && (
          <Box
            sx={{ gridArea: "danger", display: "grid", gap: 5, minWidth: 0 }}
          >
            {deleteBlock}
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box
      component="main"
      sx={{
        maxWidth: { xs: 480, md: 960 },
        mx: "auto",
        px: 4,
        pb: 8,
        display: "grid",
        gap: 4,
      }}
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
        {book && (
          <Box sx={{ display: "flex" }}>
            <IconButton
              aria-label="Compartir libro"
              onClick={() => setIsSharing(true)}
              sx={{ width: 44, height: 44, color: "text.secondary" }}
            >
              <ShareIcon />
            </IconButton>
            <IconButton
              aria-label="Editar datos"
              onClick={() => openEditor(false)}
              sx={{ width: 44, height: 44, color: "text.secondary" }}
            >
              <PencilIcon />
            </IconButton>
            <IconButton
              aria-label={
                book.favorite ? "Quitar de favoritos" : "Añadir a favoritos"
              }
              aria-pressed={book.favorite}
              onClick={() =>
                void updateEjemplar({
                  bookId: book.id,
                  changes: { favorite: !book.favorite },
                })
              }
              sx={{
                width: 44,
                height: 44,
                color: book.favorite ? "primary.main" : "text.secondary",
              }}
            >
              <StarIcon filled={book.favorite} />
            </IconButton>
          </Box>
        )}
      </Box>
      {(hasUpdateFailed || readingStatus.hasFailed) && (
        <Alert severity="error">
          No se pudo guardar el cambio. Inténtalo de nuevo.
        </Alert>
      )}
      {renderContent()}
      {book && (
        <ShareBookSheet
          title={book.title}
          authors={book.authors}
          coverUrl={book.coverUrl}
          spineColor={book.spineColor}
          open={isSharing}
          onClose={() => setIsSharing(false)}
        />
      )}
    </Box>
  );
};

export default BookDetailPage;
