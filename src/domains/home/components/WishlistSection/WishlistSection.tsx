import { useState } from "react";
import Box from "@mui/material/Box";
import Snackbar from "@mui/material/Snackbar";
import HorizontalCarousel from "../../../../components/ui/HorizontalCarousel/HorizontalCarousel";
import BookCard from "../../../books/components/BookCard/BookCard";
import WishlistItemSheet from "../../../wishlist/components/WishlistItemSheet/WishlistItemSheet";
import type { WishlistItem } from "../../../wishlist/dto/WishlistItem";
import { useGetWishlistQuery } from "../../../wishlist/wishlistApi";
import SectionHeader from "../SectionHeader/SectionHeader";

const TITLE = "Lista de deseos";
const MAX_BOOKS = 10;
const BOOK_WIDTH = { xs: 160, sm: 180 };
// Las portadas son 2:3 (alto / ancho), para centrar las flechas en ellas.
const COVER_RATIO = 1.5;
const BOOKS_PER_PAGE = { sm: 4, md: 5 };

// Tu lista de deseos en Inicio (D-089), tras las colecciones: solo si hay algún
// libro en ella. Inicio resume lo que ya tienes y lo que te interesa, y una
// lista vacía no aporta nada (y empujaría a rellenarla). Mientras carga o si
// falla no ocupa sitio: es un atajo, no una sección de la que dependa nada. Un
// deseado no tiene ficha: al tocarlo se abre su hoja, como en la lista.
const WishlistSection = () => {
  const { data } = useGetWishlistQuery();
  const [selectedItem, setSelectedItem] = useState<WishlistItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!data || data.items.length === 0) {
    return null;
  }

  return (
    <Box component="section">
      <SectionHeader
        title={TITLE}
        seeAllLabel="Ver todos"
        seeAllTo="/wishlist"
      />
      <HorizontalCarousel
        label={TITLE}
        itemWidth={BOOK_WIDTH}
        itemsPerPage={BOOKS_PER_PAGE}
        mediaRatio={COVER_RATIO}
      >
        {data.items.slice(0, MAX_BOOKS).map((item) => (
          <BookCard
            key={item.id}
            book={item.book}
            onSelect={() => setSelectedItem(item)}
          />
        ))}
      </HorizontalCarousel>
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
    </Box>
  );
};

export default WishlistSection;
