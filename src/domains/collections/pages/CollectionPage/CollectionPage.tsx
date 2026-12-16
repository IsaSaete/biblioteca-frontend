import { useState } from "react";
import { useNavigate, useParams } from "react-router";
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
import { useGetCollectionsQuery } from "../../../books/booksApi";
import ViewSelector from "../../../books/components/ViewSelector/ViewSelector";
import { useLibraryView } from "../../../books/hooks/useLibraryView";
import { LibraryGrid } from "../../../books/pages/LibraryPage/LibraryPage";
import AddBooksToCollectionModal from "../../components/AddBooksToCollectionModal/AddBooksToCollectionModal";
import CollectionIcon from "../../components/CollectionIcon/CollectionIcon";

// La ruta `/collections/none` son los libros que no están en ninguna colección.
export const UNCOLLECTED_ID = "none";

const noop = () => undefined;

const PlusIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

// Los libros de una colección (D-084), o de «Sin colección»: la misma biblioteca
// filtrada, con sus vistas. Desde aquí se le añaden libros; renombrarla o
// eliminarla se hace en la pantalla de colecciones.
const CollectionPage = () => {
  const { collectionId = "" } = useParams();
  const navigate = useNavigate();
  const isUncollected = collectionId === UNCOLLECTED_ID;
  const { data, isLoading, isError, refetch } = useGetCollectionsQuery();
  const collection = data?.items.find((item) => item.id === collectionId);
  const { view, setView } = useLibraryView();
  const [isAdding, setIsAdding] = useState(false);
  const title = isUncollected ? "Sin colección" : (collection?.name ?? "");
  const count = isUncollected ? data?.uncollectedCount : collection?.count;
  useDocumentTitle(title || "Colecciones");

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

    if (!isUncollected && !collection) {
      return (
        <EmptyState
          icon={<CollectionIcon size={48} />}
          title="Esta colección no existe"
          description="Puede que se haya eliminado."
          action={
            <Button onClick={() => void navigate("/collections")}>
              Ver colecciones
            </Button>
          }
        />
      );
    }

    return (
      <>
        {collection && collection.count > 0 && (
          <ButtonBase
            onClick={() => setIsAdding(true)}
            sx={{
              width: "100%",
              minHeight: 48,
              mb: 4,
              gap: 2,
              borderRadius: 1.5,
              border: "1.5px dashed",
              borderColor: "divider",
              color: "primary.main",
              fontWeight: 600,
              fontSize: "0.875rem",
            }}
          >
            <PlusIcon />
            Añadir libros a esta colección
          </ButtonBase>
        )}
        <LibraryGrid
          params={
            isUncollected ? { uncollected: true } : { collection: collectionId }
          }
          view={view}
          isFiltered={false}
          onClearFilters={noop}
          emptyState={
            <EmptyState
              icon={<CollectionIcon size={48} />}
              title={
                isUncollected
                  ? "Todos tus libros están en una colección"
                  : "Esta colección está vacía"
              }
              description={
                isUncollected
                  ? undefined
                  : "Elige los libros que quieres guardar en ella."
              }
              action={
                isUncollected ? undefined : (
                  <Button onClick={() => setIsAdding(true)}>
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
        <BackButton fallbackTo="/collections" />
      </Box>
      <PageHeader
        title={title}
        meta={
          count === undefined
            ? undefined
            : formatCount(count, "libro", "libros")
        }
        action={
          (isUncollected || collection) && (
            <Box sx={{ mr: -2 }}>
              <ViewSelector view={view} onChange={setView} />
            </Box>
          )
        }
      />
      {renderContent()}
      {isAdding && data && collection && (
        <AddBooksToCollectionModal
          collection={collection}
          collections={data.items}
          onClose={() => setIsAdding(false)}
        />
      )}
    </Box>
  );
};

export default CollectionPage;
