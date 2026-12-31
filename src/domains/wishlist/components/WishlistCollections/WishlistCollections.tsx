import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import CollectionActions from "../../../collections/components/CollectionActions/CollectionActions";
import CollectionCard from "../../../collections/components/CollectionCard/CollectionCard";
import { NewCollectionTile } from "../../../collections/components/NewCollectionCard/NewCollectionCard";
import type { Collection } from "../../../collections/dto/Collection";
import {
  useCreateWishlistCollectionMutation,
  useDeleteWishlistCollectionMutation,
  useGetWishlistCollectionsQuery,
  useGetWishlistQuery,
  useRenameWishlistCollectionMutation,
} from "../../wishlistApi";
import WishlistPickerModal from "../WishlistPickerModal/WishlistPickerModal";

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

const itemSx = { listStyle: "none" } as const;

// «Sin colección»: solo aparece si ya hay carpetas y queda algún libro fuera.
// Las portadas salen de la propia lista filtrada.
const UncollectedCard = () => {
  const { data } = useGetWishlistQuery({ uncollected: true });

  if (!data || data.total === 0) {
    return null;
  }

  return (
    <Box component="li" sx={itemSx}>
      <CollectionCard
        to="/wishlist/collections/none"
        name="Sin colección"
        count={data.total}
        coverUrls={data.items
          .flatMap((item) => item.book.coverUrl ?? [])
          .slice(0, 3)}
        isDashed
      />
    </Box>
  );
};

// Las colecciones de la lista de deseos como carpetas, igual que en la
// biblioteca.
const WishlistCollections = () => {
  const { data, isLoading, isError, refetch } =
    useGetWishlistCollectionsQuery();
  const createMutation = useCreateWishlistCollectionMutation();
  const renameMutation = useRenameWishlistCollectionMutation();
  const deleteMutation = useDeleteWishlistCollectionMutation();
  const [menu, setMenu] = useState<{
    collection: Collection;
    anchor: HTMLElement;
  } | null>(null);
  const [adding, setAdding] = useState<Collection | null>(null);

  if (isLoading) {
    return (
      <Box role="status" aria-label="Cargando tus colecciones">
        <Box component="ul" aria-hidden="true" sx={gridSx}>
          {Array.from({ length: 2 }, (_, index) => (
            <Box component="li" key={index} sx={itemSx}>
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

  const hasCollections = data.items.length > 0;

  return (
    <>
      {!hasCollections && (
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Agrupa los libros que quieres en carpetas, como «Para regalar» o «Para
          el verano». Cada libro está en una sola.
        </Typography>
      )}
      <Box component="ul" aria-label="Tus colecciones" sx={gridSx}>
        <Box component="li" sx={itemSx}>
          <NewCollectionTile
            hasCollections={hasCollections}
            mutation={createMutation}
          />
        </Box>
        {data.items.map((collection) => (
          <Box component="li" key={collection.id} sx={itemSx}>
            <CollectionCard
              to={`/wishlist/collections/${collection.id}`}
              name={collection.name}
              count={collection.count}
              coverUrls={collection.coverUrls}
              onMenu={(anchor) => setMenu({ collection, anchor })}
              onAddBooks={() => setAdding(collection)}
            />
          </Box>
        ))}
        {hasCollections && <UncollectedCard />}
      </Box>
      <CollectionActions
        menu={menu}
        onCloseMenu={() => setMenu(null)}
        renameMutation={renameMutation}
        deleteMutation={deleteMutation}
        deleteDescription="Sus libros no se borran: siguen en tu lista de deseos."
      />
      {adding && (
        <WishlistPickerModal
          collection={adding}
          collections={data.items}
          onClose={() => setAdding(null)}
        />
      )}
    </>
  );
};

export default WishlistCollections;
