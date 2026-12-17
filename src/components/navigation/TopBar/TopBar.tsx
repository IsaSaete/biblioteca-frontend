import { useState } from "react";
import { useMatch, useNavigate } from "react-router";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { skipToken } from "@reduxjs/toolkit/query";
import { useGetBooksQuery } from "../../../domains/books/booksApi";
import BookCover from "../../../domains/books/components/BookCover/BookCover";
import type { LibraryBook } from "../../../domains/books/dto/LibraryBook";
import { useDebouncedValue } from "../../../domains/books/hooks/useDebouncedValue";
import { useHasCamera } from "../../../domains/books/hooks/useHasCamera";
import type { Quote } from "../../../domains/quotes/dto/Quote";
import { useGetQuotesQuery } from "../../../domains/quotes/quotesApi";
import { excerptAroundMatch } from "../../../utils/excerptAroundMatch";
import { normalizeText } from "../../../utils/normalizeText";
import { useOpenAddBookModal } from "../useOpenAddBookModal";
import Highlighted from "../../ui/Highlighted/Highlighted";
import QuotesSearchField from "../../../domains/quotes/components/QuotesSearchField/QuotesSearchField";
import { SearchIcon } from "./SearchIcon";

const SEARCH_DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;
const MAX_SUGGESTIONS = 5;
const MAX_QUOTE_SUGGESTIONS = 3;
// Lo que cabe a la vista de una cita sugerida (dos líneas), aproximadamente.
const SUGGESTION_VISIBLE_CHARS = 70;
const SEARCH_LABEL = "Buscar en tu biblioteca";
// Buscador y botón de escaneo miden lo mismo.
const BAR_HEIGHT = 48;

const ScanIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
    <path d="M8 9v6M11 9v6M13.5 9v6M16 9v6" />
  </svg>
);

// Lo que se sugiere: un libro o una cita (grupo «Citas», D-088).
type Suggestion =
  | { kind: "book"; id: string; book: LibraryBook }
  | { kind: "quote"; id: string; quote: Quote };

const getGroup = (suggestion: Suggestion): string =>
  suggestion.kind === "book" ? "Libros" : "Citas";

// Como en el servidor (HU-11): cada palabra escrita debe aparecer en el título,
// los autores o las etiquetas, sin distinguir mayúsculas ni tildes y en
// cualquier orden.
const matches = (book: LibraryBook, query: string): boolean => {
  const text = normalizeText(
    [book.title, ...book.authors, ...(book.tags ?? [])].join(" "),
  );

  return normalizeText(query)
    .split(/\s+/)
    .filter((word) => word !== "")
    .every((word) => text.includes(word));
};

const BookSuggestion = ({ book }: { book: LibraryBook }) => (
  <>
    <Box sx={{ width: 32, flexShrink: 0 }}>
      <BookCover
        title={book.title}
        coverUrl={book.coverUrl}
        size="small"
        decorative
      />
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
        {book.title}
      </Typography>
      <Typography
        color="text.secondary"
        sx={{ fontSize: "0.875rem", overflowWrap: "anywhere" }}
      >
        {book.authors.join(", ")}
      </Typography>
    </Box>
  </>
);

// Una cita sugerida: su texto (dos líneas como máximo) y, debajo, de dónde sale.
const QuoteSuggestion = ({ quote, query }: { quote: Quote; query: string }) => {
  const origin = quote.book
    ? `${quote.book.authors.join(", ")} · ${quote.book.title}`
    : quote.source;

  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        variant="quote"
        sx={{
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 2,
          overflow: "hidden",
          overflowWrap: "anywhere",
          fontSize: "0.9375rem",
        }}
      >
        <Highlighted
          text={excerptAroundMatch(quote.text, query, SUGGESTION_VISIBLE_CHARS)}
          query={query}
        />
      </Typography>
      {origin && (
        <Typography
          color="text.secondary"
          sx={{ fontSize: "0.8125rem", overflowWrap: "anywhere" }}
        >
          <Highlighted text={origin} query={query} />
        </Typography>
      )}
    </Box>
  );
};

// Barra superior de contenido: buscador de tu propia biblioteca (nunca un
// catálogo externo) y escaneo de código de barras que abre la cámara
// directamente. Con sugerencias mientras escribes, en dos grupos: «Libros» (abre
// su ficha) y «Citas» (abre su detalle). En la pantalla Citas no hay
// sugerencias: filtra la propia lista (D-088).
const TopBar = () => {
  const navigate = useNavigate();
  const hasCamera = useHasCamera();
  const openScan = useOpenAddBookModal("scan");
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const search = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  // En la pantalla Citas el buscador filtra la propia lista (D-088).
  const isQuotesScreen = useMatch("/quotes") !== null;
  const hasQuery = search.length >= MIN_QUERY_LENGTH && !isQuotesScreen;
  const { data, isFetching } = useGetBooksQuery(
    hasQuery ? { search } : undefined,
    {
      skip: !hasQuery,
    },
  );
  const { data: quotesData, isFetching: isFetchingQuotes } = useGetQuotesQuery(
    hasQuery ? { search } : skipToken,
  );
  // Por si el servidor no filtra o aún no ha respondido a la última tecla, los
  // libros que se sugieren siempre coinciden con lo escrito. Las citas ya vienen
  // filtradas por el servidor (sus reglas de búsqueda son más amplias).
  const suggestions: Suggestion[] = hasQuery
    ? [
        ...(data?.items ?? [])
          .filter((book) => matches(book, query.trim()))
          .slice(0, MAX_SUGGESTIONS)
          .map((book): Suggestion => ({ kind: "book", id: book.id, book })),
        ...(quotesData?.items ?? [])
          .slice(0, MAX_QUOTE_SUGGESTIONS)
          .map((quote): Suggestion => ({ kind: "quote", id: quote.id, quote })),
      ]
    : [];

  return (
    <Box
      component="header"
      sx={{
        maxWidth: 960,
        mx: "auto",
        px: 4,
        pt: "calc(env(safe-area-inset-top) + 16px)",
        display: "flex",
        alignItems: "flex-start",
        gap: 2,
      }}
    >
      <Box role="search" sx={{ flex: 1, minWidth: 0 }}>
        {isQuotesScreen ? (
          <QuotesSearchField label="Buscar en tus citas" />
        ) : (
          <Autocomplete
            fullWidth
            options={suggestions}
            value={null}
            inputValue={query}
            open={isOpen && query.trim().length >= MIN_QUERY_LENGTH}
            onOpen={() => setIsOpen(true)}
            onClose={() => setIsOpen(false)}
            onInputChange={(_event, value, reason) =>
              setQuery(reason === "reset" ? "" : value)
            }
            onChange={(_event, suggestion) => {
              if (suggestion?.kind === "book") {
                void navigate(`/library/${suggestion.book.id}`);
              } else if (suggestion?.kind === "quote") {
                void navigate(`/quotes/${suggestion.quote.id}`);
              }
            }}
            filterOptions={(options) => options}
            groupBy={getGroup}
            getOptionLabel={(suggestion) =>
              suggestion.kind === "book"
                ? suggestion.book.title
                : suggestion.quote.text
            }
            isOptionEqualToValue={(a, b) => a.kind === b.kind && a.id === b.id}
            loading={isFetching || isFetchingQuotes}
            loadingText="Buscando…"
            noOptionsText="Nada de tu biblioteca coincide."
            forcePopupIcon={false}
            renderOption={({ key, ...props }, suggestion) => (
              <Box
                component="li"
                key={key}
                {...props}
                sx={{ display: "flex", gap: 3, minHeight: 56 }}
              >
                {suggestion.kind === "book" ? (
                  <BookSuggestion book={suggestion.book} />
                ) : (
                  <QuoteSuggestion
                    quote={suggestion.quote}
                    query={query.trim()}
                  />
                )}
              </Box>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder={SEARCH_LABEL}
                slotProps={{
                  ...params.slotProps,
                  htmlInput: {
                    ...params.slotProps.htmlInput,
                    "aria-label": SEARCH_LABEL,
                  },
                  input: {
                    ...params.slotProps.input,
                    sx: {
                      borderRadius: "999px",
                      height: BAR_HEIGHT,
                      "& .MuiInputBase-input": { py: 0, height: "100%" },
                    },
                    startAdornment: (
                      <InputAdornment
                        position="start"
                        sx={{ color: "text.secondary" }}
                      >
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            )}
          />
        )}
      </Box>
      {hasCamera && (
        <IconButton
          aria-label="Escanear el código de barras de un libro"
          onClick={openScan}
          sx={{
            width: BAR_HEIGHT,
            height: BAR_HEIGHT,
            flexShrink: 0,
            bgcolor: "secondary.main",
            color: "secondary.contrastText",
            "&:hover": { bgcolor: "secondary.main", opacity: 0.85 },
          }}
        >
          <ScanIcon />
        </IconButton>
      )}
    </Box>
  );
};

export default TopBar;
