import Box from "@mui/material/Box";
import { useGetBooksQuery } from "../../../books/booksApi";
import { useSpineColors } from "../../../books/hooks/useSpineColors";
import type { LibraryBook } from "../../../books/dto/LibraryBook";
import { spineHeight, spineWidth } from "../../../books/utils/spineGeometry";

// Más de los que caben en cualquier pantalla: el tope solo evita dibujar, y
// maquetar, lomos que nunca se verían.
const MAX_RENDERED_SPINES = 30;
// La balda aparece con más de tres libros.
const MIN_SHELF_BOOKS = 4;
const SHELF_HEIGHT = 118;
const SPINE_GAP = 2;
const WIDTH_SCALE = 0.3;
const HEIGHT_SCALE = 0.42;

const miniSpineWidth = (book: LibraryBook): number =>
  Math.round(spineWidth(book.pageCount) * WIDTH_SCALE);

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
        width: miniSpineWidth(book),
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
// debajo dicen lo mismo con números (D-099).
//
// Ocupa siempre el ancho de las cifras, con sus patas como en la vista
// Estantería. Los lomos se colocan de izquierda a derecha hasta llenarla: los que
// no caben pasan a una segunda línea que no se ve (la fila tiene altura fija y
// recorta lo que sobra), así una biblioteca grande nunca desborda y ningún lomo
// queda cortado a medias.
const ProfileShelf = () => {
  const { data } = useGetBooksQuery();
  const books = data?.items.slice(0, MAX_RENDERED_SPINES) ?? [];

  // Con tan pocos libros la balda queda pobre: no se dibuja y las cifras bastan.
  if (books.length < MIN_SHELF_BOOKS) {
    return null;
  }

  return (
    <Box aria-hidden="true" sx={{ pb: "8px" }}>
      <Box
        sx={{
          height: SHELF_HEIGHT,
          display: "flex",
          flexWrap: "wrap",
          alignContent: "flex-start",
          alignItems: "flex-end",
          justifyContent: "center",
          columnGap: `${SPINE_GAP}px`,
          // Más que la altura: lo que pasa a otra línea queda fuera.
          rowGap: `${SHELF_HEIGHT * 2}px`,
          overflow: "hidden",
          px: 3.5,
        }}
      >
        {/* Da a la primera línea la altura de la fila, para que los lomos se
            apoyen en la balda aunque el más alto sea más bajo que ella. */}
        <Box
          component="span"
          sx={{ flex: "none", width: 0, height: SHELF_HEIGHT }}
        />
        {books.map((book) => (
          <MiniSpine key={book.ejemplarId} book={book} />
        ))}
      </Box>
      <Box
        sx={(theme) => {
          const { palette } = theme.vars ?? theme;
          const plank = palette.landing?.plank ?? palette.divider;

          return {
            position: "relative",
            height: 10,
            borderRadius: "2px",
            background: `linear-gradient(color-mix(in srgb, ${plank} 70%, white) 0 2px, ${plank} 2px)`,
            boxShadow: "0 6px 10px -4px rgba(60, 40, 20, 0.4)",
            // Dos patas pequeñas, como las de la vista Estantería.
            "&::before, &::after": {
              content: '""',
              position: "absolute",
              top: "100%",
              width: 12,
              height: 6,
              borderRadius: "0 0 2px 2px",
              boxShadow: "2px 3px 4px rgba(40, 25, 10, 0.3)",
              background: `color-mix(in srgb, ${plank} 80%, black)`,
            },
            "&::before": { left: 10 },
            "&::after": { right: 10 },
          };
        }}
      />
    </Box>
  );
};

export default ProfileShelf;
