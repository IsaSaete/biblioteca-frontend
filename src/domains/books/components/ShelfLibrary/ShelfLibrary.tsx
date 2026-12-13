import { useCallback, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import LoadMoreSentinel from "../../../../components/ui/LoadMoreSentinel/LoadMoreSentinel";
import { useGetBooksQuery } from "../../booksApi";
import type { BooksPage } from "../../booksApi";
import type { GetBooksParams } from "../../dto/GetBooksParams";
import ShelfView from "../ShelfView/ShelfView";

interface ShelfPageLoaderProps {
  params?: GetBooksParams;
  cursor: string;
  onLoaded: (cursor: string, page: BooksPage) => void;
}

// Pide una tanda de libros y se la da a `ShelfLibrary`: la estantería reparte
// todos los libros cargados en baldas, así que necesita la lista entera y no
// una tanda cada vez como la cuadrícula.
const ShelfPageLoader = ({
  params,
  cursor,
  onLoaded,
}: ShelfPageLoaderProps) => {
  const { data, isError, refetch } = useGetBooksQuery({ ...params, cursor });

  useEffect(() => {
    if (data) {
      onLoaded(cursor, data);
    }
  }, [cursor, data, onLoaded]);

  return isError ? (
    <InlineError
      message="No hemos podido cargar más libros."
      onRetry={() => void refetch()}
    />
  ) : null;
};

interface ShelfLibraryProps {
  params?: GetBooksParams;
  firstPage: BooksPage;
}

// La Biblioteca como estantería, con carga de más libros al llegar al final
// (como la cuadrícula y la lista), a partir de la primera tanda ya cargada.
const ShelfLibrary = ({ params, firstPage }: ShelfLibraryProps) => {
  const [cursors, setCursors] = useState<string[]>([]);
  const [pages, setPages] = useState<Record<string, BooksPage>>({});

  const loadMore = useCallback(
    (cursor: string) =>
      setCursors((current) =>
        current.includes(cursor) ? current : [...current, cursor],
      ),
    [],
  );

  const onLoaded = useCallback(
    (cursor: string, page: BooksPage) =>
      setPages((current) => ({ ...current, [cursor]: page })),
    [],
  );

  const loadedPages = [
    firstPage,
    ...cursors.flatMap((cursor) => pages[cursor] ?? []),
  ];
  const books = loadedPages.flatMap((page) => page.items);
  const nextCursor = loadedPages[loadedPages.length - 1]?.nextCursor;
  const isLoadingNext = cursors.length > loadedPages.length - 1;

  return (
    <ShelfView books={books}>
      {cursors.map((cursor) => (
        <ShelfPageLoader
          key={cursor}
          params={params}
          cursor={cursor}
          onLoaded={onLoaded}
        />
      ))}
      {nextCursor && !isLoadingNext && (
        <LoadMoreSentinel as="div" onVisible={() => loadMore(nextCursor)} />
      )}
      {isLoadingNext && (
        <Box
          role="status"
          aria-label="Cargando más libros"
          sx={{ height: 24 }}
        />
      )}
    </ShelfView>
  );
};

export default ShelfLibrary;
