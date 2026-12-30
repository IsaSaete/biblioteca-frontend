import { useState } from "react";
import { useParams } from "react-router";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import BackButton from "../../../../components/ui/BackButton/BackButton";
import Button from "../../../../components/ui/Button/Button";
import EmptyState from "../../../../components/ui/EmptyState/EmptyState";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import PageHeader from "../../../../components/ui/PageHeader/PageHeader";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import { formatCount } from "../../../../utils/formatCount";
import CollectionIcon from "../../../collections/components/CollectionIcon/CollectionIcon";
import WishlistBooks from "../../components/WishlistBooks/WishlistBooks";
import WishlistPickerModal from "../../components/WishlistPickerModal/WishlistPickerModal";
import WishlistToolbar from "../../components/WishlistToolbar/WishlistToolbar";
import { useWishlistSort } from "../../hooks/useWishlistSort";
import { useWishlistView } from "../../hooks/useWishlistView";
import {
  useGetWishlistCollectionsQuery,
  useGetWishlistQuery,
} from "../../wishlistApi";

// `none` es «Sin colección»: los deseados que no están en ninguna.
const UNCOLLECTED = "none";

const WishlistCollectionPage = () => {
  const { collectionId = "" } = useParams();
  const isUncollected = collectionId === UNCOLLECTED;
  const [isEditing, setIsEditing] = useState(false);
  const { sort, setSort } = useWishlistSort();
  const { view, setView } = useWishlistView();
  const { data, isLoading, isError, refetch } =
    useGetWishlistCollectionsQuery();
  const collection = data?.items.find((item) => item.id === collectionId);
  const filter = isUncollected
    ? { uncollected: true }
    : { collection: collectionId };
  const exists = isUncollected || collection !== undefined;
  const { data: page } = useGetWishlistQuery(
    { ...filter, sort },
    { skip: !exists },
  );
  const title = isUncollected ? "Sin colección" : (collection?.name ?? "");
  useDocumentTitle(title || "Lista de deseos");

  const renderContent = () => {
    if (isLoading) {
      return <Typography role="status">Cargando la colección…</Typography>;
    }

    if (isError || !data) {
      return (
        <InlineError
          message="No hemos podido cargar la colección."
          onRetry={() => void refetch()}
        />
      );
    }

    if (!exists) {
      return (
        <EmptyState
          icon={<CollectionIcon size={48} />}
          title="Esta colección no existe"
          description="Puede que se haya eliminado."
        />
      );
    }

    return (
      <>
        {collection && collection.count > 0 && (
          <ButtonBase
            onClick={() => setIsEditing(true)}
            sx={{
              width: "100%",
              minHeight: 48,
              mb: 2,
              borderRadius: 1.5,
              border: "1.5px dashed",
              borderColor: "divider",
              color: "primary.main",
              fontWeight: 600,
              fontSize: "0.875rem",
            }}
          >
            Editar colección
          </ButtonBase>
        )}
        {page && page.total > 0 && (
          <WishlistToolbar
            sort={sort}
            onSortChange={setSort}
            view={view}
            onViewChange={setView}
          />
        )}
        <WishlistBooks
          key={sort}
          params={{ ...filter, sort }}
          view={view}
          emptyState={
            <EmptyState
              icon={<CollectionIcon size={48} />}
              title={
                isUncollected
                  ? "Todos tus libros están en alguna colección"
                  : "Esta colección está vacía"
              }
              action={
                collection && (
                  <Button onClick={() => setIsEditing(true)}>
                    Añadir libros
                  </Button>
                )
              }
            />
          }
        />
      </>
    );
  };

  return (
    <Box component="main" sx={{ maxWidth: 960, mx: "auto", p: 4 }}>
      <Box sx={{ pt: "env(safe-area-inset-top)", mb: 2, ml: -2 }}>
        <BackButton fallbackTo="/wishlist?tab=collections" />
      </Box>
      <PageHeader
        title={title}
        meta={page ? formatCount(page.total, "libro", "libros") : undefined}
      />
      {renderContent()}
      {isEditing && data && collection && (
        <WishlistPickerModal
          collection={collection}
          collections={data.items}
          onClose={() => setIsEditing(false)}
        />
      )}
    </Box>
  );
};

export default WishlistCollectionPage;
