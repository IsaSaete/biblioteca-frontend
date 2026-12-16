import { useCallback, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import Button from "../../../../components/ui/Button/Button";
import FloatingLabelInput from "../../../../components/ui/FloatingLabelInput/FloatingLabelInput";
import FullScreenModal from "../../../../components/ui/FullScreenModal/FullScreenModal";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import LoadMoreSentinel from "../../../../components/ui/LoadMoreSentinel/LoadMoreSentinel";
import {
  useGetBooksQuery,
  useUpdateEjemplarMutation,
} from "../../../books/booksApi";
import BookCover from "../../../books/components/BookCover/BookCover";
import type { LibraryBook } from "../../../books/dto/LibraryBook";
import type { Collection } from "../../dto/Collection";

const TITLE_ID = "add-books-title";
const SEARCH_DELAY_MS = 300;

interface AddBooksToCollectionModalProps {
  // La colección a la que se añaden los libros.
  collection: Pick<Collection, "id" | "name">;
  // Todas las colecciones, para decir en cuál está ahora cada libro.
  collections: Collection[];
  onClose: () => void;
}

interface PickerRowProps {
  book: LibraryBook;
  // El nombre de la colección en la que está ahora, si está en otra.
  currentCollection?: string;
  isSelected: boolean;
  onToggle: (bookId: string) => void;
}

const CheckIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12.5l4.5 4.5L19 7" />
  </svg>
);

// Un libro de la lista: se marca o desmarca con un toque.
const PickerRow = ({
  book,
  currentCollection,
  isSelected,
  onToggle,
}: PickerRowProps) => (
  <Box component="li" sx={{ listStyle: "none" }}>
    <ButtonBase
      aria-pressed={isSelected}
      onClick={() => onToggle(book.id)}
      sx={{
        width: "100%",
        minHeight: 64,
        gap: 3,
        px: 2,
        py: 1.5,
        borderRadius: 1.5,
        justifyContent: "flex-start",
        textAlign: "left",
        bgcolor: isSelected ? "secondary.main" : "transparent",
        "&.Mui-focusVisible": {
          outline: "2px solid",
          outlineColor: "primary.main",
          outlineOffset: 2,
        },
      }}
    >
      <Box sx={{ width: 40, flex: "none" }}>
        <BookCover
          title={book.title}
          coverUrl={book.coverUrl}
          author={book.authors.join(", ")}
          spineColor={book.spineColor}
          size="small"
          decorative
        />
      </Box>
      <Box component="span" sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography
          component="span"
          sx={{ display: "block", fontWeight: 500, overflowWrap: "anywhere" }}
        >
          {book.title}
        </Typography>
        <Typography
          component="span"
          color="text.secondary"
          sx={{ display: "block", fontSize: "0.8125rem" }}
        >
          {currentCollection
            ? `Ahora en ${currentCollection}`
            : book.authors.join(", ")}
        </Typography>
      </Box>
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          width: 24,
          height: 24,
          flex: "none",
          display: "grid",
          placeItems: "center",
          borderRadius: "50%",
          border: "1.5px solid",
          borderColor: isSelected ? "primary.main" : "divider",
          bgcolor: isSelected ? "primary.main" : "transparent",
          color: "primary.contrastText",
        }}
      >
        {isSelected && <CheckIcon />}
      </Box>
    </ButtonBase>
  </Box>
);

interface PickerPageProps extends Omit<PickerListProps, "search"> {
  search: string;
  cursor?: string;
  isLast: boolean;
  onLoadMore: (cursor: string) => void;
}

interface PickerListProps {
  collectionId: string;
  collectionNames: Map<string, string>;
  selected: Set<string>;
  onToggle: (bookId: string) => void;
  search: string;
}

// Una tanda de libros (la primera, sin cursor; las demás, con el de la anterior).
// Los que ya están en esta colección no salen: no hay nada que añadir.
const PickerPage = ({
  search,
  cursor,
  isLast,
  onLoadMore,
  collectionId,
  collectionNames,
  selected,
  onToggle,
}: PickerPageProps) => {
  const { data, isLoading, isError, refetch } = useGetBooksQuery({
    ...(search && { search }),
    ...(cursor && { cursor }),
  });

  if (isLoading) {
    return (
      <Typography
        role="status"
        component="li"
        color="text.secondary"
        sx={{ listStyle: "none", py: 3 }}
      >
        Cargando tus libros…
      </Typography>
    );
  }

  if (isError || !data) {
    return (
      <Box component="li" sx={{ listStyle: "none" }}>
        <InlineError
          message="No hemos podido cargar tus libros."
          onRetry={() => void refetch()}
        />
      </Box>
    );
  }

  const { nextCursor } = data;

  return (
    <>
      {data.items
        .filter((book) => book.collectionId !== collectionId)
        .map((book) => (
          <PickerRow
            key={book.ejemplarId}
            book={book}
            currentCollection={
              book.collectionId
                ? collectionNames.get(book.collectionId)
                : undefined
            }
            isSelected={selected.has(book.id)}
            onToggle={onToggle}
          />
        ))}
      {isLast && nextCursor && (
        <LoadMoreSentinel onVisible={() => onLoadMore(nextCursor)} />
      )}
    </>
  );
};

// Añadir libros a una colección desde la propia colección (D-086): una lista de
// los libros de la biblioteca, con buscador, donde se marcan varios y se añaden de
// una vez. Un libro está en una sola colección: los que ya están en otra salen
// con «Ahora en …» y se mueven a esta. No hay endpoint para asignar varios a la
// vez, así que se envía un cambio por libro.
const AddBooksToCollectionModal = ({
  collection,
  collections,
  onClose,
}: AddBooksToCollectionModalProps) => {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [moreCursors, setMoreCursors] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [failedCount, setFailedCount] = useState(0);
  const [isAdding, setIsAdding] = useState(false);
  const [updateEjemplar] = useUpdateEjemplarMutation();
  const collectionNames = new Map(
    collections.map((item) => [item.id, item.name]),
  );

  // Busca cuando se deja de escribir, no en cada pulsación.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(text.trim());
      setMoreCursors([]);
    }, SEARCH_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [text]);

  const loadMore = useCallback(
    (cursor: string) =>
      setMoreCursors((cursors) =>
        cursors.includes(cursor) ? cursors : [...cursors, cursor],
      ),
    [],
  );

  const toggle = (bookId: string) =>
    setSelected((current) => {
      const next = new Set(current);

      if (!next.delete(bookId)) {
        next.add(bookId);
      }

      return next;
    });

  const add = async () => {
    setIsAdding(true);
    setFailedCount(0);
    const results = await Promise.all(
      [...selected].map((bookId) =>
        updateEjemplar({ bookId, changes: { collectionId: collection.id } }),
      ),
    );
    const failed = results.filter((result) => "error" in result).length;

    setIsAdding(false);

    if (failed === 0) {
      onClose();
      return;
    }

    setFailedCount(failed);
  };

  const listProps = {
    collectionId: collection.id,
    collectionNames,
    selected,
    onToggle: toggle,
    search,
  };

  return (
    <FullScreenModal titleId={TITLE_ID} onClose={onClose}>
      <Box sx={{ display: "grid", gap: 4 }}>
        <Typography
          id={TITLE_ID}
          component="h2"
          variant="h6"
          sx={{ overflowWrap: "anywhere" }}
        >
          Añadir a «{collection.name}»
        </Typography>
        <FloatingLabelInput
          label="Buscar en tu biblioteca"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Box
          component="ul"
          aria-label="Libros de tu biblioteca"
          sx={{ m: 0, p: 0, display: "grid", gap: 1 }}
        >
          <PickerPage
            {...listProps}
            isLast={moreCursors.length === 0}
            onLoadMore={loadMore}
          />
          {moreCursors.map((cursor, index) => (
            <PickerPage
              key={`${search}-${cursor}`}
              {...listProps}
              cursor={cursor}
              isLast={index === moreCursors.length - 1}
              onLoadMore={loadMore}
            />
          ))}
        </Box>
        {failedCount > 0 && (
          <Typography role="alert" color="error">
            No se pudieron añadir {failedCount}{" "}
            {failedCount === 1 ? "libro" : "libros"}. Inténtalo de nuevo.
          </Typography>
        )}
        <Box sx={{ display: "grid", gap: 2 }}>
          <Button
            disabled={selected.size === 0 || isAdding}
            onClick={() => void add()}
          >
            {isAdding
              ? "Añadiendo…"
              : selected.size === 0
                ? "Añadir libros"
                : `Añadir ${selected.size} ${selected.size === 1 ? "libro" : "libros"}`}
          </Button>
          <Button variant="text" disabled={isAdding} onClick={onClose}>
            Cancelar
          </Button>
        </Box>
      </Box>
    </FullScreenModal>
  );
};

export default AddBooksToCollectionModal;
