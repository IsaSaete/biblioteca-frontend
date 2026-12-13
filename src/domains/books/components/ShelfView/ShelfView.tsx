import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import type { LibraryBook } from "../../dto/LibraryBook";
import "../../../../styles/landingFonts.css";
import { measureSpineText, SPINE_FONT_FAMILY } from "../../utils/measureText";
import { packShelves } from "../../utils/packShelves";
import { spineHeight, spineWidth } from "../../utils/spineGeometry";
import { layoutSpineTitle } from "../../utils/spineTitle";
import OpenBook from "../OpenBook/OpenBook";
import ShelfSpine from "../ShelfSpine/ShelfSpine";
import type { SpineOrigin } from "../ShelfSpine/ShelfSpine";

interface ShelfViewProps {
  books: LibraryBook[];
  // Lo que va tras la última balda (el aviso de «cargando más» o un error).
  children?: ReactNode;
}

interface SelectedBook {
  bookId: string;
  origin: SpineOrigin;
  element: HTMLButtonElement;
}

const SHELF_HEIGHT = 252;
// Aire a cada lado de la balda, y lo que sobresale la tabla por los lados.
const SHELF_PADDING = 8;

// Vista Estantería de Biblioteca (D-082): los libros de pie en baldas, con su
// lomo a la vista. Cada balda se llena hasta que no cabe otro libro; al tocar un
// lomo, el libro sale y se abre hacia el usuario (`OpenBook`).
const ShelfView = ({ books, children }: ShelfViewProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [selected, setSelected] = useState<SelectedBook | null>(null);
  // Los títulos se miden con la letra del lomo: hasta que no está cargada, la
  // medida sería la de otra letra y los títulos se cortarían.
  const [measure, setMeasure] = useState(() => measureSpineText);

  useEffect(() => {
    if (typeof document === "undefined" || !document.fonts) {
      return;
    }

    void document.fonts
      .load(`500 12px ${SPINE_FONT_FAMILY}`)
      .then(() =>
        setMeasure(
          () => (text: string, fontSize: number) =>
            measureSpineText(text, fontSize),
        ),
      );
  }, []);

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    setContainerWidth(container.clientWidth);

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(() =>
      setContainerWidth(container.clientWidth),
    );
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  const spines = useMemo(
    () =>
      books.map((book) => {
        const width = spineWidth(book.pageCount);
        const height = spineHeight({
          pageCount: book.pageCount,
          format: book.format,
          seed: book.title,
        });
        const layout = layoutSpineTitle({
          title: book.title,
          width,
          height,
          measure,
        });

        return { book, width, layout };
      }),
    [books, measure],
  );

  const shelves = useMemo(
    () =>
      containerWidth === 0
        ? []
        : packShelves(
            spines.map((spine) => spine.width),
            containerWidth - SHELF_PADDING * 2,
          ),
    [spines, containerWidth],
  );

  const selectedSpine = selected
    ? spines.find((spine) => spine.book.id === selected.bookId)
    : undefined;

  return (
    <Box ref={containerRef}>
      {shelves.map((shelf, shelfIndex) => (
        <Box key={shelf[0]}>
          <Box
            component="ul"
            aria-label={`Balda ${shelfIndex + 1} de ${shelves.length}`}
            sx={{
              m: 0,
              p: 0,
              px: `${SHELF_PADDING}px`,
              height: SHELF_HEIGHT,
              display: "flex",
              alignItems: "flex-end",
              gap: "3px",
            }}
          >
            {shelf.map((index) => {
              const spine = spines[index];

              return spine ? (
                <ShelfSpine
                  key={spine.book.ejemplarId}
                  book={spine.book}
                  width={spine.width}
                  layout={spine.layout}
                  isOut={selected?.bookId === spine.book.id}
                  onOpen={(origin, element) =>
                    setSelected({ bookId: spine.book.id, origin, element })
                  }
                />
              ) : null;
            })}
          </Box>
          <Box
            aria-hidden="true"
            sx={(theme) => {
              const { palette } = theme.vars ?? theme;
              const plank = palette.landing?.plank ?? palette.divider;

              return {
                height: 14,
                mx: "-6px",
                mb: 6,
                borderRadius: "2px",
                background: `linear-gradient(color-mix(in srgb, ${plank} 70%, white) 0 3px, ${plank} 3px)`,
                boxShadow: "0 8px 12px -6px rgba(60, 40, 20, 0.35)",
              };
            }}
          />
        </Box>
      ))}
      {children}
      {selected && selectedSpine && (
        <OpenBook
          key={selected.bookId}
          book={selectedSpine.book}
          origin={selected.origin}
          depth={selectedSpine.width}
          layout={selectedSpine.layout}
          onClosed={() => {
            const { element } = selected;

            setSelected(null);
            requestAnimationFrame(() => element.focus({ preventScroll: true }));
          }}
        />
      )}
    </Box>
  );
};

export default ShelfView;
