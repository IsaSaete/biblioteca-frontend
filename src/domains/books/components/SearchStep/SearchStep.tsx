import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import Button from "../../../../components/ui/Button/Button";
import FloatingLabelInput from "../../../../components/ui/FloatingLabelInput/FloatingLabelInput";
import { useIsSlow } from "../../../../hooks/useIsSlow";
import { useLazyLookupIsbnQuery, useSearchExternalQuery } from "../../booksApi";
import type { ExternalBook } from "../../dto/ExternalBook";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { completeBook, needsCompletion } from "../../utils/completeBook";
import { getBookLookupError } from "../../utils/getBookLookupError";
import BookCover from "../BookCover/BookCover";

const SEARCH_DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 3;
// Una búsqueda normal tarda 1-3 s: pasado esto se avisa de que va lenta.
export const SLOW_SEARCH_MS = 4000;

interface SearchStepProps {
  initialQuery?: string;
  onBookSelected: (book: ExternalBook, query: string) => void;
  onManualEntry: (query: string) => void;
}

// «Buscar por título o autor» (HU-16): catálogo externo, no tu biblioteca. La
// consulta espera a que el usuario deje de escribir y a tener 3 letras.
const SearchStep = ({
  initialQuery = "",
  onBookSelected,
  onManualEntry,
}: SearchStepProps) => {
  const [query, setQuery] = useState(initialQuery);
  const debouncedQuery = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const canSearch = debouncedQuery.length >= MIN_QUERY_LENGTH;
  const { data, error, isFetching } = useSearchExternalQuery(debouncedQuery, {
    skip: !canSearch,
  });

  const [lookupIsbn, { isFetching: isCompleting }] = useLazyLookupIsbnQuery();

  const isSlow = useIsSlow(canSearch && isFetching, SLOW_SEARCH_MS);

  const lookupError = error ? getBookLookupError(error) : null;

  // Si al resultado le falta la editorial o el autor y tiene ISBN, se completa
  // con `lookup-isbn` antes de seguir. Si falla, se sigue con lo que había: el
  // usuario lo completa en «Confirma los datos».
  const handleSelect = async (book: ExternalBook) => {
    if (!needsCompletion(book) || !book.isbn) {
      onBookSelected(book, query);
      return;
    }

    const result = await lookupIsbn(book.isbn, true);

    onBookSelected(result.data ? completeBook(book, result.data) : book, query);
  };

  return (
    <Box sx={{ display: "grid", gap: 5 }}>
      <FloatingLabelInput
        label="Título o autor/a"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoComplete="off"
        helperText={`Escribe al menos ${MIN_QUERY_LENGTH} letras.`}
      />

      <Box role="status" aria-live="polite">
        {canSearch && isFetching && (
          <Typography color="text.secondary">
            {isSlow
              ? "Está tardando un poco más de lo habitual. Seguimos buscando…"
              : "Buscando…"}
          </Typography>
        )}
        {isCompleting && (
          <Typography color="text.secondary">
            Buscando los datos del libro…
          </Typography>
        )}
      </Box>

      {canSearch && !isFetching && lookupError && (
        <Alert
          severity="error"
          action={
            lookupError.offersManualEntry && (
              <Button
                variant="text"
                color="inherit"
                onClick={() => onManualEntry(query.trim())}
              >
                Añadir manualmente
              </Button>
            )
          }
        >
          {lookupError.message}
        </Alert>
      )}

      {canSearch && !isFetching && !lookupError && data?.length === 0 && (
        <Box sx={{ display: "grid", gap: 2, justifyItems: "center" }}>
          <Typography color="text.secondary">
            No hemos encontrado ningún libro con esa búsqueda.
          </Typography>
          <Button variant="text" onClick={() => onManualEntry(query.trim())}>
            Añadir manualmente
          </Button>
        </Box>
      )}

      {canSearch && !isFetching && !lookupError && data && data.length > 0 && (
        <List
          aria-label="Resultados"
          disablePadding
          sx={{ display: "grid", gap: 2 }}
        >
          {data.map((book, index) => (
            <ListItemButton
              key={`${book.isbn ?? book.title}-${index}`}
              disabled={isCompleting}
              onClick={() => void handleSelect(book)}
              sx={{
                gap: 4,
                minHeight: 44,
                borderRadius: 2,
                alignItems: "center",
              }}
            >
              <Box sx={{ width: 48, flexShrink: 0 }}>
                <BookCover
                  title={book.title}
                  coverUrl={book.coverUrl}
                  size="small"
                  decorative
                />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 500 }}>{book.title}</Typography>
                <Typography color="text.secondary">
                  {book.authors.join(", ")}
                </Typography>
                {(book.publisher || book.publishedYear) && (
                  <Typography color="text.secondary" variant="caption">
                    {[book.publisher, book.publishedYear]
                      .filter(Boolean)
                      .join(" · ")}
                  </Typography>
                )}
              </Box>
            </ListItemButton>
          ))}
        </List>
      )}
    </Box>
  );
};

export default SearchStep;
