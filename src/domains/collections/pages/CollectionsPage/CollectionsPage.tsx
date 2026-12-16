import { useState } from "react";
import type { Collection } from "../../dto/Collection";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import BackButton from "../../../../components/ui/BackButton/BackButton";
import Button from "../../../../components/ui/Button/Button";
import ConfirmDialog from "../../../../components/ui/ConfirmDialog/ConfirmDialog";
import EmptyState from "../../../../components/ui/EmptyState/EmptyState";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import OptionsPanel from "../../../../components/ui/OptionsPanel/OptionsPanel";
import PageHeader from "../../../../components/ui/PageHeader/PageHeader";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import { formatCount } from "../../../../utils/formatCount";
import { parseApiError } from "../../../auth/utils/parseApiError";
import {
  useCreateCollectionMutation,
  useDeleteCollectionMutation,
  useGetBooksQuery,
  useGetCollectionsQuery,
  useRenameCollectionMutation,
} from "../../../books/booksApi";
import AddBooksToCollectionModal from "../../components/AddBooksToCollectionModal/AddBooksToCollectionModal";
import CollectionCard from "../../components/CollectionCard/CollectionCard";
import CollectionIcon from "../../components/CollectionIcon/CollectionIcon";
import CollectionNameDialog from "../../components/CollectionNameDialog/CollectionNameDialog";

// Cuántas portadas enseña la carpeta «Sin colección».
const UNCOLLECTED_COVERS = 3;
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

// Colecciones (D-084): carpetas con nombre para ordenar la biblioteca. Cada una
// es una tarjeta con la pila de sus portadas, y al final «Sin colección» con los
// libros que aún no están en ninguna. «Nueva» pide solo el nombre.
const CollectionsPage = () => {
  useDocumentTitle("Colecciones");
  const [isCreating, setIsCreating] = useState(false);
  const { data, isLoading, isError, refetch } = useGetCollectionsQuery();
  // Las portadas de «Sin colección» son las de los últimos libros añadidos que
  // no están en ninguna colección.
  const { data: uncollected } = useGetBooksQuery({ uncollected: true });
  const [createCollection, { isLoading: isSaving, error }] =
    useCreateCollectionMutation();
  const [
    renameCollection,
    { isLoading: isRenamingPending, error: renameError },
  ] = useRenameCollectionMutation();
  const [deleteCollection, { isLoading: isDeleting }] =
    useDeleteCollectionMutation();
  // La colección sobre la que se actúa y desde qué botón se abrió su menú.
  const [menu, setMenu] = useState<{
    collection: Collection;
    anchor: HTMLElement;
  } | null>(null);
  const [renaming, setRenaming] = useState<Collection | null>(null);
  const [deleting, setDeleting] = useState<Collection | null>(null);
  const [adding, setAdding] = useState<Collection | null>(null);

  const save = async (name: string) => {
    const result = await createCollection(name);

    if (!("error" in result)) {
      setIsCreating(false);
    }
  };

  const rename = async (name: string) => {
    if (!renaming) {
      return;
    }

    const result = await renameCollection({ id: renaming.id, name });

    if (!("error" in result)) {
      setRenaming(null);
    }
  };

  const remove = async () => {
    if (!deleting) {
      return;
    }

    const result = await deleteCollection(deleting.id);

    if (!("error" in result)) {
      setDeleting(null);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <Box role="status" aria-label="Cargando tus colecciones">
          <Box component="ul" aria-hidden="true" sx={gridSx}>
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <Box component="li" key={index} sx={{ listStyle: "none" }}>
                <Skeleton
                  variant="rounded"
                  sx={{ height: 200, borderRadius: 2 }}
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

    if (data.items.length === 0) {
      return (
        <EmptyState
          icon={<CollectionIcon size={48} />}
          title="Aún no tienes colecciones"
          description="Una colección es una carpeta con nombre para ordenar tus libros, como «Política» o «Novela negra». Cada libro está en una sola."
          action={
            <Button onClick={() => setIsCreating(true)}>
              Crear una colección
            </Button>
          }
        />
      );
    }

    return (
      <Box component="ul" aria-label="Tus colecciones" sx={gridSx}>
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
        {data.uncollectedCount > 0 && (
          <Box component="li" sx={{ listStyle: "none" }}>
            <CollectionCard
              to="/collections/none"
              name="Sin colección"
              count={data.uncollectedCount}
              coverUrls={(uncollected?.items ?? [])
                .flatMap((book) => (book.coverUrl ? [book.coverUrl] : []))
                .slice(0, UNCOLLECTED_COVERS)}
              isDashed
            />
          </Box>
        )}
      </Box>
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
        action={
          data &&
          data.items.length > 0 && (
            <Button
              onClick={() => setIsCreating(true)}
              sx={{ px: 4, borderRadius: "999px" }}
            >
              Nueva
            </Button>
          )
        }
      />
      {renderContent()}
      <OptionsPanel
        open={menu !== null}
        title={menu?.collection.name ?? "Colección"}
        anchorEl={menu?.anchor ?? null}
        align="end"
        onClose={() => setMenu(null)}
      >
        <Box sx={{ display: "grid", gap: 1, mt: 2 }}>
          <Button
            variant="text"
            onClick={() => {
              setRenaming(menu?.collection ?? null);
              setMenu(null);
            }}
            sx={{
              minHeight: 48,
              justifyContent: "flex-start",
              color: "text.primary",
            }}
          >
            Renombrar
          </Button>
          <Button
            variant="text"
            onClick={() => {
              setDeleting(menu?.collection ?? null);
              setMenu(null);
            }}
            sx={{
              minHeight: 48,
              justifyContent: "flex-start",
              color: "error.main",
            }}
          >
            Eliminar colección
          </Button>
        </Box>
      </OptionsPanel>
      <CollectionNameDialog
        key={renaming?.id}
        open={renaming !== null}
        title="Renombrar colección"
        submitLabel="Guardar"
        pendingLabel="Guardando…"
        initialName={renaming?.name}
        isPending={isRenamingPending}
        errorMessage={
          renameError
            ? (parseApiError(renameError)?.message ??
              "No se pudo guardar. Inténtalo de nuevo.")
            : undefined
        }
        onSave={(name) => void rename(name)}
        onCancel={() => setRenaming(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="¿Eliminar esta colección?"
        description="Sus libros no se borran: quedan sin colección."
        confirmLabel="Sí, eliminar"
        pendingLabel="Eliminando…"
        isPending={isDeleting}
        onConfirm={() => void remove()}
        onCancel={() => setDeleting(null)}
      />
      {adding && data && (
        <AddBooksToCollectionModal
          collection={adding}
          collections={data.items}
          onClose={() => setAdding(null)}
        />
      )}
      <CollectionNameDialog
        open={isCreating}
        title="Nueva colección"
        submitLabel="Crear"
        pendingLabel="Creando…"
        isPending={isSaving}
        errorMessage={
          error
            ? (parseApiError(error)?.message ??
              "No se pudo crear. Inténtalo de nuevo.")
            : undefined
        }
        onSave={(name) => void save(name)}
        onCancel={() => setIsCreating(false)}
      />
    </Box>
  );
};

export default CollectionsPage;
