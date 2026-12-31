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

const noop = () => undefined;

// Los libros de una colección (D-084): la misma biblioteca filtrada, con sus
// vistas. «Editar colección» abre el selector donde se añaden y se quitan libros;
// renombrarla o eliminarla se hace en la pantalla de colecciones.
const CollectionPage = () => {
  const { collectionId = "" } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useGetCollectionsQuery();
  const collection = data?.items.find((item) => item.id === collectionId);
  const { view, setView } = useLibraryView();
  const [isAdding, setIsAdding] = useState(false);
  const title = collection?.name ?? "";
  const count = collection?.count;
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

    if (!collection) {
      return (
        <EmptyState
          icon={<CollectionIcon size={48} />}
          title="Esta colección no existe"
          description="Puede que se haya eliminado."
          action={
            <Button onClick={() => void navigate("/library?tab=collections")}>
              Ver colecciones
            </Button>
          }
        />
      );
    }

    return (
      <>
        {collection.count > 0 && (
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
            Editar colección
          </ButtonBase>
        )}
        <LibraryGrid
          params={{ collection: collectionId }}
          view={view}
          isFiltered={false}
          onClearFilters={noop}
          emptyState={
            <EmptyState
              icon={<CollectionIcon size={48} />}
              title="Esta colección está vacía"
              description="Elige los libros que quieres guardar en ella."
              action={
                <Button onClick={() => setIsAdding(true)}>Añadir libros</Button>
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
        <BackButton fallbackTo="/library?tab=collections" />
      </Box>
      <PageHeader
        title={title}
        meta={
          count === undefined
            ? undefined
            : formatCount(count, "libro", "libros")
        }
        action={
          collection && (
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
