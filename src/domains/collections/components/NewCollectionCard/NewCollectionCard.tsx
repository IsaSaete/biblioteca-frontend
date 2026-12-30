import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { parseApiError } from "../../../auth/utils/parseApiError";
import { useCreateCollectionMutation } from "../../../books/booksApi";
import type { CollectionMutation } from "../../dto/CollectionMutation";
import CollectionNameDialog from "../CollectionNameDialog/CollectionNameDialog";

interface NewCollectionCardProps {
  // Si aún no tiene ninguna, la tarjeta invita a crear la primera.
  hasCollections: boolean;
}

interface NewCollectionTileProps extends NewCollectionCardProps {
  // La mutación que crea: las colecciones de la biblioteca y las de la lista de
  // deseos son distintas.
  mutation: CollectionMutation<string>;
}

const PlusIcon = () => (
  <svg
    width="28"
    height="28"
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

// La carpeta para crear una colección (D-086): siempre vacía, con el hueco
// punteado y un «＋», igual que el «＋ Añadir libros» de una colección vacía. Va
// la primera de la cuadrícula, en Colecciones y en Inicio. Al pulsarla pide solo
// el nombre; la colección nueva aparece a continuación, vacía y lista para
// llenarla.
export const NewCollectionTile = ({
  hasCollections,
  mutation,
}: NewCollectionTileProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [createCollection, { isLoading, error, reset }] = mutation;

  const save = async (name: string) => {
    const result = await createCollection(name);

    if (!("error" in result)) {
      setIsOpen(false);
    }
  };

  return (
    <>
      <ButtonBase
        onClick={() => {
          reset();
          setIsOpen(true);
        }}
        sx={{
          display: "block",
          width: "100%",
          px: 2.5,
          pt: 3,
          pb: 3,
          borderRadius: 2,
          textAlign: "left",
          bgcolor: "background.paper",
          "&.Mui-focusVisible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: 2,
          },
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            aspectRatio: "3 / 4",
            display: "grid",
            placeItems: "center",
            borderRadius: 1.5,
            border: "1.5px dashed",
            borderColor: "divider",
            color: "primary.main",
          }}
        >
          <PlusIcon />
        </Box>
        <Box sx={{ mt: 2.5, px: 0.5 }}>
          <Typography
            component="span"
            sx={{ display: "block", fontSize: "0.875rem", fontWeight: 600 }}
          >
            {hasCollections ? "Nueva colección" : "Crea tu primera colección"}
          </Typography>
          <Typography
            component="span"
            color="text.secondary"
            sx={{ display: "block", fontSize: "0.75rem" }}
          >
            {hasCollections
              ? "Una carpeta vacía"
              : "Una carpeta para ordenar tus libros"}
          </Typography>
        </Box>
      </ButtonBase>
      <CollectionNameDialog
        open={isOpen}
        title="Nueva colección"
        submitLabel="Crear"
        pendingLabel="Creando…"
        isPending={isLoading}
        errorMessage={
          error
            ? (parseApiError(error)?.message ??
              "No se pudo crear. Inténtalo de nuevo.")
            : undefined
        }
        onSave={(name) => void save(name)}
        onCancel={() => setIsOpen(false)}
      />
    </>
  );
};

const NewCollectionCard = (props: NewCollectionCardProps) => (
  <NewCollectionTile {...props} mutation={useCreateCollectionMutation()} />
);

export default NewCollectionCard;
