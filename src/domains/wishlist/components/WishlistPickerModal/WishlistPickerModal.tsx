import { useCallback, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "../../../../components/ui/Button/Button";
import FullScreenModal from "../../../../components/ui/FullScreenModal/FullScreenModal";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import LoadMoreSentinel from "../../../../components/ui/LoadMoreSentinel/LoadMoreSentinel";
import { PickerRow } from "../../../collections/components/AddBooksToCollectionModal/AddBooksToCollectionModal";
import type { Collection } from "../../../collections/dto/Collection";
import {
  useGetWishlistQuery,
  useSetWishlistItemCollectionMutation,
} from "../../wishlistApi";

const TITLE_ID = "wishlist-picker-title";

interface PageProps {
  cursor?: string;
  isLast: boolean;
  onLoadMore: (cursor: string) => void;
  collectionId: string;
  collectionNames: Map<string, string>;
  changes: Record<string, boolean>;
  onToggle: (itemId: string, isSelected: boolean) => void;
}

// Una tanda de deseados; los de esta colección salen marcados.
const PickerPage = ({
  cursor,
  isLast,
  onLoadMore,
  collectionId,
  collectionNames,
  changes,
  onToggle,
}: PageProps) => {
  const { data, isLoading, isError, refetch } = useGetWishlistQuery(
    cursor ? { cursor } : undefined,
  );

  if (isLoading) {
    return (
      <Typography
        role="status"
        component="li"
        color="text.secondary"
        sx={{ listStyle: "none", py: 3 }}
      >
        Cargando tu lista…
      </Typography>
    );
  }

  if (isError || !data) {
    return (
      <Box component="li" sx={{ listStyle: "none" }}>
        <InlineError
          message="No hemos podido cargar tu lista de deseos."
          onRetry={() => void refetch()}
        />
      </Box>
    );
  }

  const { nextCursor } = data;

  return (
    <>
      {data.items.map((item) => (
        <PickerRow
          key={item.id}
          book={{ ...item.book, id: item.id }}
          currentCollection={
            item.collectionId
              ? collectionNames.get(item.collectionId)
              : undefined
          }
          isSelected={changes[item.id] ?? item.collectionId === collectionId}
          onToggle={onToggle}
        />
      ))}
      {isLast && nextCursor && (
        <LoadMoreSentinel onVisible={() => onLoadMore(nextCursor)} />
      )}
    </>
  );
};

interface WishlistPickerModalProps {
  collection: Pick<Collection, "id" | "name">;
  collections: Collection[];
  onClose: () => void;
}

// «Editar colección» en la lista de deseos: cada toque añade o quita un libro y
// se guarda al momento, como en la biblioteca.
const WishlistPickerModal = ({
  collection,
  collections,
  onClose,
}: WishlistPickerModalProps) => {
  const [moreCursors, setMoreCursors] = useState<string[]>([]);
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [hasFailed, setHasFailed] = useState(false);
  const [setItemCollection] = useSetWishlistItemCollectionMutation();

  const loadMore = useCallback(
    (cursor: string) =>
      setMoreCursors((cursors) =>
        cursors.includes(cursor) ? cursors : [...cursors, cursor],
      ),
    [],
  );

  // El cambio se ve al instante y se deshace si el servidor lo rechaza.
  const toggle = async (itemId: string, isSelected: boolean) => {
    setHasFailed(false);
    setChanges((current) => ({ ...current, [itemId]: !isSelected }));
    const result = await setItemCollection({
      id: itemId,
      collectionId: isSelected ? null : collection.id,
    });

    if ("error" in result) {
      setHasFailed(true);
      setChanges((current) => ({ ...current, [itemId]: isSelected }));
    }
  };

  const pageProps = {
    collectionId: collection.id,
    collectionNames: new Map(collections.map((item) => [item.id, item.name])),
    changes,
    onToggle: (itemId: string, isSelected: boolean) =>
      void toggle(itemId, isSelected),
    onLoadMore: loadMore,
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
        <Box
          component="ul"
          aria-label="Libros de tu lista de deseos"
          sx={{ m: 0, p: 0, display: "grid", gap: 1 }}
        >
          <PickerPage {...pageProps} isLast={moreCursors.length === 0} />
          {moreCursors.map((cursor, index) => (
            <PickerPage
              key={cursor}
              {...pageProps}
              cursor={cursor}
              isLast={index === moreCursors.length - 1}
            />
          ))}
        </Box>
        {hasFailed && (
          <Typography role="alert" color="error">
            No se pudo guardar el último cambio. Inténtalo de nuevo.
          </Typography>
        )}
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

export default WishlistPickerModal;
