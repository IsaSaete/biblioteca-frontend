import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import {
  useDeleteCollectionMutation,
  useGetCollectionsQuery,
  useRenameCollectionMutation,
} from "../../../books/booksApi";
import CollectionActions from "../CollectionActions/CollectionActions";
import AddBooksToCollectionModal from "../AddBooksToCollectionModal/AddBooksToCollectionModal";
import CollectionCard from "../CollectionCard/CollectionCard";
import NewCollectionCard from "../NewCollectionCard/NewCollectionCard";
import type { Collection } from "../../dto/Collection";

const SKELETON_COUNT = 4;

const gridSx = {
  m: 0,
  p: 0,
  listStyle: "none",
  display: "grid",
  gap: 4,
  gridTemplateColumns: {
    xs: "repeat(2, 1fr)",
    sm: "repeat(3, 1fr)",
    md: "repeat(4, 1fr)",
  },
} as const;

// Las colecciones de la biblioteca (D-084), la pestaña «Colecciones»: la primera
// carpeta siempre es la vacía para crear una nueva; después, una por colección,
// con el mosaico de sus portadas y su menú ⋯. No hay «Sin colección»: los libros
// se ven en «Libros».
const CollectionsGrid = () => {
  const { data, isLoading, isError, refetch } = useGetCollectionsQuery();
  const renameMutation = useRenameCollectionMutation();
  const deleteMutation = useDeleteCollectionMutation();
  // La colección sobre la que se actúa y desde qué botón se abrió su menú.
  const [menu, setMenu] = useState<{
    collection: Collection;
    anchor: HTMLElement;
  } | null>(null);
  const [adding, setAdding] = useState<Collection | null>(null);

  const renderContent = () => {
    if (isLoading) {
      return (
        <Box role="status" aria-label="Cargando tus colecciones">
          <Box component="ul" aria-hidden="true" sx={gridSx}>
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <Box component="li" key={index} sx={{ listStyle: "none" }}>
                <Skeleton
                  variant="rounded"
                  sx={{ height: 250, borderRadius: 2 }}
                />
              </Box>
            ))}
          </Box>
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
      <>
        {data.items.length === 0 && (
          <Typography color="text.secondary" sx={{ mb: 4 }}>
            Una colección es una carpeta con nombre para ordenar tus libros,
            como «Política» o «Novela negra». Cada libro está en una sola.
          </Typography>
        )}
        <Box component="ul" aria-label="Tus colecciones" sx={gridSx}>
          <Box component="li" sx={{ listStyle: "none" }}>
            <NewCollectionCard hasCollections={data.items.length > 0} />
          </Box>
          {data.items.map((collection) => (
            <Box component="li" key={collection.id} sx={{ listStyle: "none" }}>
              <CollectionCard
                to={`/collections/${collection.id}`}
                name={collection.name}
                count={collection.count}
                coverUrls={collection.coverUrls}
                onMenu={(anchor) => setMenu({ collection, anchor })}
                onAddBooks={() => setAdding(collection)}
              />
            </Box>
          ))}
        </Box>
      </>
    );
  };

  return (
    <>
      {renderContent()}
      <CollectionActions
        menu={menu}
        onCloseMenu={() => setMenu(null)}
        renameMutation={renameMutation}
        deleteMutation={deleteMutation}
        deleteDescription="Sus libros no se borran: quedan sin colección."
      />
      {adding && data && (
        <AddBooksToCollectionModal
          collection={adding}
          collections={data.items}
          onClose={() => setAdding(null)}
        />
      )}
    </>
  );
};

export default CollectionsGrid;
