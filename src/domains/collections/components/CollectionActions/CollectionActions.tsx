import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "../../../../components/ui/Button/Button";
import ConfirmDialog from "../../../../components/ui/ConfirmDialog/ConfirmDialog";
import OptionsPanel from "../../../../components/ui/OptionsPanel/OptionsPanel";
import { parseApiError } from "../../../auth/utils/parseApiError";
import type { Collection } from "../../dto/Collection";
import type { CollectionMutation } from "../../dto/CollectionMutation";
import CollectionNameDialog from "../CollectionNameDialog/CollectionNameDialog";

interface CollectionActionsProps {
  // La colección sobre la que se actúa y desde qué botón se abrió su menú.
  menu: { collection: Collection; anchor: HTMLElement } | null;
  onCloseMenu: () => void;
  renameMutation: CollectionMutation<{ id: string; name: string }>;
  deleteMutation: CollectionMutation<string>;
  // Qué pasa con su contenido al eliminarla.
  deleteDescription: string;
}

// El menú ⋯ de una colección con sus dos acciones: renombrar y eliminar.
const CollectionActions = ({
  menu,
  onCloseMenu,
  renameMutation,
  deleteMutation,
  deleteDescription,
}: CollectionActionsProps) => {
  const [
    renameCollection,
    { isLoading: isRenamingPending, error: renameError },
  ] = renameMutation;
  const [deleteCollection, { isLoading: isDeleting }] = deleteMutation;
  const [renaming, setRenaming] = useState<Collection | null>(null);
  const [deleting, setDeleting] = useState<Collection | null>(null);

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

  return (
    <>
      <OptionsPanel
        open={menu !== null}
        title={menu?.collection.name ?? "Colección"}
        anchorEl={menu?.anchor ?? null}
        align="end"
        onClose={onCloseMenu}
      >
        <Box sx={{ display: "grid", gap: 1, mt: 2 }}>
          <Button
            variant="text"
            onClick={() => {
              setRenaming(menu?.collection ?? null);
              onCloseMenu();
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
              onCloseMenu();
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
        description={deleteDescription}
        confirmLabel="Sí, eliminar"
        pendingLabel="Eliminando…"
        isPending={isDeleting}
        onConfirm={() => void remove()}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
};

export default CollectionActions;
