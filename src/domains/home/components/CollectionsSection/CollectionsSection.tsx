import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import HorizontalCarousel from "../../../../components/ui/HorizontalCarousel/HorizontalCarousel";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import { useGetCollectionsQuery } from "../../../books/booksApi";
import AddBooksToCollectionModal from "../../../collections/components/AddBooksToCollectionModal/AddBooksToCollectionModal";
import CollectionCard from "../../../collections/components/CollectionCard/CollectionCard";
import NewCollectionCard from "../../../collections/components/NewCollectionCard/NewCollectionCard";
import type { Collection } from "../../../collections/dto/Collection";
import LoadingRow from "../LoadingRow/LoadingRow";
import SectionHeader from "../SectionHeader/SectionHeader";

const TITLE = "Colecciones";
const CARD_WIDTH = { xs: 168, sm: 180 };
// Alto / ancho aproximado de la tarjeta, para centrar las flechas en ella.
const CARD_RATIO = 1.2;
// Con ratón: tarjetas completas por página (tablet y escritorio).
const CARDS_PER_PAGE = { sm: 4, md: 5 };
const SKELETON_COUNT = 3;

// Las colecciones en Inicio (D-086), entre los libros recientes y las citas: las
// mismas carpetas que en la pantalla de colecciones, en un carrusel, y la
// primera siempre la vacía para crear una. Así se ve aunque aún no haya ninguna:
// invita a crear la primera. Tocar una carpeta abre esa colección; «Ver todas»,
// la pantalla donde se renombran y eliminan.
const CollectionsSection = () => {
  const { data, isLoading, isError, refetch } = useGetCollectionsQuery();
  const [adding, setAdding] = useState<Collection | null>(null);

  const renderContent = () => {
    if (isLoading) {
      return (
        <Box role="status" aria-label="Cargando tus colecciones">
          <LoadingRow itemWidth={CARD_WIDTH} itemsPerPage={CARDS_PER_PAGE}>
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <Box component="li" key={index} aria-hidden="true">
                <Skeleton
                  variant="rounded"
                  sx={{ height: 250, borderRadius: 2 }}
                />
              </Box>
            ))}
          </LoadingRow>
        </Box>
      );
    }

    if (isError || !data) {
      return (
        <InlineError
          message="No hemos podido cargar tus colecciones."
          onRetry={() => void refetch()}
        />
      );
    }

    return (
      <HorizontalCarousel
        label={TITLE}
        itemWidth={CARD_WIDTH}
        itemsPerPage={CARDS_PER_PAGE}
        mediaRatio={CARD_RATIO}
      >
        {data.items.map((collection) => (
          <Box component="li" key={collection.id} sx={{ listStyle: "none" }}>
            <CollectionCard
              to={`/collections/${collection.id}`}
              name={collection.name}
              count={collection.count}
              coverUrls={collection.coverUrls}
              onAddBooks={() => setAdding(collection)}
            />
          </Box>
        ))}
        <Box component="li" sx={{ listStyle: "none" }}>
          <NewCollectionCard hasCollections={data.items.length > 0} />
        </Box>
      </HorizontalCarousel>
    );
  };

  return (
    <Box component="section">
      <SectionHeader
        title={TITLE}
        seeAllLabel="Ver todas"
        seeAllTo="/library?tab=collections"
      />
      {renderContent()}
      {adding && data && (
        <AddBooksToCollectionModal
          collection={adding}
          collections={data.items}
          onClose={() => setAdding(null)}
        />
      )}
    </Box>
  );
};

export default CollectionsSection;
