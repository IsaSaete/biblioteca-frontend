import { useCallback, useState } from "react";
import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Snackbar from "@mui/material/Snackbar";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import LoadingCovers from "../../../../components/ui/LoadingCovers/LoadingCovers";
import LoadMoreSentinel from "../../../../components/ui/LoadMoreSentinel/LoadMoreSentinel";
import BookCard from "../../../books/components/BookCard/BookCard";
import BookRow from "../../../books/components/BookRow/BookRow";
import BooksGrid from "../../../books/components/BooksGrid/BooksGrid";
import BooksList from "../../../books/components/BooksList/BooksList";
import type { LibraryView } from "../../../books/dto/LibraryView";
import type { GetWishlistParams } from "../../dto/GetWishlistParams";
import type { WishlistItem } from "../../dto/WishlistItem";
import { useGetWishlistQuery } from "../../wishlistApi";
import WishlistItemSheet from "../WishlistItemSheet/WishlistItemSheet";

const SKELETON_COUNT = 10;

interface ItemsProps {
  items: WishlistItem[];
  view: LibraryView;
  onSelect: (item: WishlistItem) => void;
}

const Items = ({ items, view, onSelect }: ItemsProps) =>
  items.map((item) =>
    view === "list" ? (
      <BookRow key={item.id} book={item.book} onSelect={() => onSelect(item)} />
    ) : (
      <BookCard
        key={item.id}
        book={item.book}
        onSelect={() => onSelect(item)}
      />
    ),
  );

interface WishlistChunkProps extends Omit<ItemsProps, "items"> {
  params: GetWishlistParams;
  cursor: string;
  isLast: boolean;
  onLoadMore: (cursor: string) => void;
}

// Una tanda de 24 deseados a partir de un cursor. Cada tanda es su propia
// consulta, igual que en Biblioteca.
const WishlistChunk = ({
  params,
  cursor,
  isLast,
  onLoadMore,
  ...itemsProps
}: WishlistChunkProps) => {
  const { data, isFetching, isError, refetch } = useGetWishlistQuery({
    ...params,
    cursor,
  });

  if (isError) {
    return (
      <Box component="li" sx={{ gridColumn: "1 / -1", listStyle: "none" }}>
        <InlineError
          message="No hemos podido cargar más libros."
          onRetry={() => void refetch()}
        />
      </Box>
    );
  }

  if (!data) {
    return <LoadingCovers count={3} />;
  }

  const { nextCursor } = data;

  return (
    <>
      <Items items={data.items} {...itemsProps} />
      {isFetching && <LoadingCovers count={3} />}
      {isLast && nextCursor && (
        <LoadMoreSentinel onVisible={() => onLoadMore(nextCursor)} />
      )}
    </>
  );
};

interface WishlistBooksProps {
  // Orden y colección. Quien lo usa lo remonta (`key`) al cambiarlos, para que
  // no se mezclen las tandas de una combinación con las de otra.
  params: GetWishlistParams;
  view: LibraryView;
  emptyState: ReactNode;
}

// Los libros deseados con scroll infinito; al tocar uno se abre su hoja.
const WishlistBooks = ({ params, view, emptyState }: WishlistBooksProps) => {
  const [moreCursors, setMoreCursors] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<WishlistItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { data, isLoading, isError, refetch } = useGetWishlistQuery(params);

  const loadMore = useCallback(
    (cursor: string) =>
      setMoreCursors((cursors) =>
        cursors.includes(cursor) ? cursors : [...cursors, cursor],
      ),
    [],
  );

  const Container = view === "list" ? BooksList : BooksGrid;

  const renderContent = () => {
    if (isLoading) {
      return (
        <Box role="status" aria-label="Cargando tu lista de deseos">
          <BooksGrid isPlaceholder>
            <LoadingCovers count={SKELETON_COUNT} />
          </BooksGrid>
        </Box>
      );
    }

    if (isError || !data) {
      return (
        <InlineError
          message="No hemos podido cargar tu lista de deseos."
          onRetry={() => void refetch()}
        />
      );
    }

    if (data.items.length === 0) {
      return emptyState;
    }

    return (
      <Container label="Libros que quieres tener">
        <Items items={data.items} view={view} onSelect={setSelectedItem} />
        {moreCursors.length === 0 && data.nextCursor && (
          <LoadMoreSentinel onVisible={() => loadMore(data.nextCursor ?? "")} />
        )}
        {moreCursors.map((cursor, index) => (
          <WishlistChunk
            key={cursor}
            params={params}
            view={view}
            cursor={cursor}
            isLast={index === moreCursors.length - 1}
            onLoadMore={loadMore}
            onSelect={setSelectedItem}
          />
        ))}
      </Container>
    );
  };

  return (
    <>
      {renderContent()}
      {selectedItem && (
        <WishlistItemSheet
          key={selectedItem.id}
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onDone={setNotice}
        />
      )}
      <Snackbar
        open={notice !== null}
        autoHideDuration={4000}
        onClose={() => setNotice(null)}
        message={notice}
      />
    </>
  );
};

export default WishlistBooks;
