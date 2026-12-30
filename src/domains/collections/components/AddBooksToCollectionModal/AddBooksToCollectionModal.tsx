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
  book: Pick<
    LibraryBook,
    "id" | "title" | "authors" | "coverUrl" | "spineColor"
  >;
  // El nombre de la colección en la que está ahora, si está en otra.
  currentCollection?: string;
  isSelected: boolean;
  onToggle: (bookId: string, isSelected: boolean) => void;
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

// Un libro de la lista: se marca o desmarca con un toque. Lo usa también el
// selector de la lista de deseos.
export const PickerRow = ({
  book,
  currentCollection,
  isSelected,
  onToggle,
}: PickerRowProps) => (
  <Box component="li" sx={{ listStyle: "none" }}>
    <ButtonBase
      aria-pressed={isSelected}
      onClick={() => onToggle(book.id, isSelected)}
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
          {currentCollection && !isSelected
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
  // Lo que el usuario acaba de cambiar y aún no se ha refrescado: manda sobre lo
  // que dice el libro.
  changes: Record<string, boolean>;
  onToggle: (bookId: string, isSelected: boolean) => void;
  search: string;
}

// Una tanda de libros (la primera, sin cursor; las demás, con el de la anterior).
// Los que ya están en esta colección salen marcados.
const PickerPage = ({
  search,
  cursor,
  isLast,
  onLoadMore,
  collectionId,
  collectionNames,
  changes,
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
      {data.items.map((book) => (
        <PickerRow
          key={book.ejemplarId}
          book={book}
          currentCollection={
            book.collectionId
              ? collectionNames.get(book.collectionId)
              : undefined
          }
          isSelected={changes[book.id] ?? book.collectionId === collectionId}
          onToggle={onToggle}
        />
      ))}
      {isLast && nextCursor && (
        <LoadMoreSentinel onVisible={() => onLoadMore(nextCursor)} />
      )}
    </>
  );
};

// Editar una colección desde ella misma (D-086): añadir y quitar libros: una lista de
// los libros de la biblioteca, con buscador, donde cada toque se guarda al
// momento (no hay botón de guardar, que con muchos libros quedaría lejos). Los de
// la colección salen marcados y se quitan con otro toque. Un libro está en una
// sola colección: los que están en otra salen con «Ahora en …» y se mueven a esta.
// «Listo» cierra y siempre está a la vista.
const AddBooksToCollectionModal = ({
  collection,
  collections,
  onClose,
}: AddBooksToCollectionModalProps) => {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [moreCursors, setMoreCursors] = useState<string[]>([]);
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [hasFailed, setHasFailed] = useState(false);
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

  // El cambio se ve al instante y se deshace si el servidor lo rechaza.
  const toggle = async (bookId: string, isSelected: boolean) => {
    setHasFailed(false);
    setChanges((current) => ({ ...current, [bookId]: !isSelected }));
    const result = await updateEjemplar({
      bookId,
      changes: { collectionId: isSelected ? null : collection.id },
    });

    if ("error" in result) {
      setHasFailed(true);
      setChanges((current) => ({ ...current, [bookId]: isSelected }));
    }
  };

  const listProps = {
    collectionId: collection.id,
    collectionNames,
    changes,
    onToggle: (bookId: string, isSelected: boolean) =>
      void toggle(bookId, isSelected),
    search,
  };

  return (
    <FullScreenModal titleId={TITLE_ID} onClose={onClose}>
      <Box sx={{ display: "grid", gap: 4 }}>
        <Box>
          <Typography
            id={TITLE_ID}
            component="h2"
            variant="h6"
            sx={{ overflowWrap: "anywhere" }}
          >
            Editar «{collection.name}»
          </Typography>
          <Typography
            color="text.secondary"
            sx={{ mt: 1, fontSize: "0.875rem" }}
          >
            Toca un libro para añadirlo o quitarlo. Se guarda al momento.
          </Typography>
        </Box>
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
        {hasFailed && (
          <Typography role="alert" color="error">
            No se pudo guardar el último cambio. Inténtalo de nuevo.
          </Typography>
        )}
        {/* Siempre a la vista, aunque haya muchos libros: no hay que bajar hasta
            el final para cerrar. */}
        <Box
          sx={{
            position: "sticky",
            bottom: 0,
            mx: -4,
            mb: -6,
            px: 4,
            py: 3,
            bgcolor: "background.paper",
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          <Button fullWidth onClick={onClose}>
            Listo
          </Button>
        </Box>
      </Box>
    </FullScreenModal>
  );
};

export default AddBooksToCollectionModal;
