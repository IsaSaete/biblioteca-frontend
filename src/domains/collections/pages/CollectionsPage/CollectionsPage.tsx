import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import BackButton from "../../../../components/ui/BackButton/BackButton";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import PageHeader from "../../../../components/ui/PageHeader/PageHeader";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import { formatCount } from "../../../../utils/formatCount";
import {
  useDeleteCollectionMutation,
  useGetCollectionsQuery,
  useRenameCollectionMutation,
} from "../../../books/booksApi";
import CollectionActions from "../../components/CollectionActions/CollectionActions";
import AddBooksToCollectionModal from "../../components/AddBooksToCollectionModal/AddBooksToCollectionModal";
import CollectionCard from "../../components/CollectionCard/CollectionCard";
import NewCollectionCard from "../../components/NewCollectionCard/NewCollectionCard";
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

// Colecciones (D-084): carpetas con nombre para ordenar la biblioteca. La
// primera carpeta siempre es la vacía para crear una nueva; después, una tarjeta
// por colección con la mosaico de sus portadas. Cada tarjeta tiene su menú ⋯ para
// renombrar o eliminar. No hay una carpeta «Sin colección»: los libros se ven en
// Biblioteca.
const CollectionsPage = () => {
  useDocumentTitle("Colecciones");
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
    <Box component="main" sx={{ maxWidth: 960, mx: "auto", p: 4 }}>
      <Box sx={{ pt: "env(safe-area-inset-top)", mb: 2, ml: -2 }}>
        <BackButton fallbackTo="/library" />
      </Box>
      <PageHeader
        title="Colecciones"
        meta={
          data
            ? formatCount(data.items.length, "colección", "colecciones")
            : undefined
        }
      />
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
    </Box>
  );
};

export default CollectionsPage;
