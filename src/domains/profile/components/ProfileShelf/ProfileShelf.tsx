import Box from "@mui/material/Box";
import { useGetBooksQuery } from "../../../books/booksApi";
import { useSpineColors } from "../../../books/hooks/useSpineColors";
import type { LibraryBook } from "../../../books/dto/LibraryBook";
import { spineHeight, spineWidth } from "../../../books/utils/spineGeometry";

// Cuántos lomos se enseñan como máximo (los últimos añadidos).
const MAX_SPINES = 18;
const WIDTH_SCALE = 0.3;
const HEIGHT_SCALE = 0.42;

// Un lomo en miniatura: el mismo color y las mismas proporciones que en la
// Estantería de Biblioteca, a menor escala.
const MiniSpine = ({ book }: { book: LibraryBook }) => {
  const colors = useSpineColors(book.spineColor, book.title);

  return (
    <Box
      component="span"
      sx={{
        display: "block",
        flex: "none",
        width: Math.round(spineWidth(book.pageCount) * WIDTH_SCALE),
        height: Math.round(
          spineHeight({
            pageCount: book.pageCount,
            format: book.format,
            seed: book.title,
          }) * HEIGHT_SCALE,
        ),
        bgcolor: colors.background,
        borderRadius: "2px 2px 0 0",
        boxShadow:
          "inset -1px 0 0 rgba(0,0,0,.15), inset 1px 0 0 rgba(255,255,255,.14)",
      }}
    />
  );
};

// Una balda con los lomos de tus últimos libros, con sus colores reales (D-089):
// da identidad a Perfil con algo que ya es tuyo. Es decorativa; las cifras
// debajo dicen lo mismo con números. Sin libros no se muestra.
const ProfileShelf = () => {
  const { data } = useGetBooksQuery();
  const books = data?.items.slice(0, MAX_SPINES) ?? [];

  if (books.length === 0) {
    return null;
  }

  return (
    <Box aria-hidden="true">
      <Box
        sx={{
          height: 118,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: "2px",
          px: 1.5,
        }}
      >
        {books.map((book) => (
          <MiniSpine key={book.ejemplarId} book={book} />
        ))}
      </Box>
      <Box
        sx={(theme) => {
          const { palette } = theme.vars ?? theme;
          const plank = palette.landing?.plank ?? palette.divider;

          return {
            height: 10,
            mx: -0.5,
            borderRadius: "2px",
            background: `linear-gradient(color-mix(in srgb, ${plank} 70%, white) 0 2px, ${plank} 2px)`,
            boxShadow: "0 6px 10px -4px rgba(60, 40, 20, 0.4)",
          };
        }}
      />
    </Box>
  );
};

export default ProfileShelf;
