import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import Button from "../../../../components/ui/Button/Button";
import FloatingLabelInput from "../../../../components/ui/FloatingLabelInput/FloatingLabelInput";
import OptionsPanel from "../../../../components/ui/OptionsPanel/OptionsPanel";
import SheetOption from "../../../../components/ui/SheetOption/SheetOption";
import { useAnchoredPanel } from "../../../../hooks/useAnchoredPanel";
import { parseApiError } from "../../../auth/utils/parseApiError";
import CollectionNameDialog from "../../../collections/components/CollectionNameDialog/CollectionNameDialog";
import {
  useCreateWishlistCollectionMutation,
  useGetWishlistCollectionsQuery,
} from "../../wishlistApi";

// Con más colecciones que estas, buscar es más rápido que recorrer la lista.
const SEARCH_FROM = 8;

// Para buscar sin que importen las mayúsculas ni las tildes.
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

interface WishlistCollectionFieldProps {
  // La colección elegida; `null` es ninguna.
  value: string | null;
  onChange: (collectionId: string | null) => void;
}

const optionItemSx = {
  listStyle: "none",
  py: 1,
  borderBottom: 1,
  borderColor: "divider",
} as const;

// La colección de un libro deseado. Ocupa siempre una fila, haya una o
// cincuenta: la lista se abre aparte (hoja en el móvil, panel junto a la fila en
// pantallas anchas). Sin ninguna, la fila pide directamente el nombre de la
// primera.
const WishlistCollectionField = ({
  value,
  onChange,
}: WishlistCollectionFieldProps) => {
  const { data } = useGetWishlistCollectionsQuery();
  const panel = useAnchoredPanel();
  const [search, setSearch] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createCollection, { isLoading, error, reset }] =
    useCreateWishlistCollectionMutation();

  if (!data) {
    return null;
  }

  const hasCollections = data.items.length > 0;
  const current = data.items.find((collection) => collection.id === value);
  const summary = current?.name ?? (hasCollections ? "Ninguna" : "Añadir");
  const matches = data.items.filter((collection) =>
    normalize(collection.name).includes(normalize(search.trim())),
  );

  const choose = (collectionId: string | null) => {
    panel.close();
    onChange(collectionId);
  };

  const startCreating = () => {
    panel.close();
    reset();
    setIsCreating(true);
  };

  const createAndChoose = async (name: string) => {
    const result = await createCollection(name);

    if (!("error" in result)) {
      setIsCreating(false);
      onChange(result.data.id);
    }
  };

  return (
    <>
      <ButtonBase
        aria-haspopup="dialog"
        onClick={(event) => {
          if (hasCollections) {
            setSearch("");
            panel.open(event);
          } else {
            startCreating();
          }
        }}
        sx={{
          width: "100%",
          minHeight: 52,
          gap: 4,
          justifyContent: "space-between",
          borderTop: 1,
          borderBottom: 1,
          borderColor: "divider",
          "&.Mui-focusVisible": {
            outline: "2px solid",
            outlineColor: "primary.main",
          },
        }}
      >
        <Typography component="span">Colección</Typography>
        <Typography
          component="span"
          noWrap
          sx={{
            minWidth: 0,
            color: hasCollections ? "text.secondary" : "primary.main",
          }}
        >
          {summary} <span aria-hidden="true">›</span>
        </Typography>
      </ButtonBase>
      <OptionsPanel
        open={panel.isOpen}
        title="Colección"
        anchorEl={panel.anchorEl}
        align="end"
        showCloseButton
        onClose={panel.close}
      >
        {data.items.length > SEARCH_FROM && (
          <Box sx={{ mt: 3 }}>
            <FloatingLabelInput
              label="Buscar colección"
              fullWidth
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </Box>
        )}
        <Box
          component="ul"
          aria-label="Tus colecciones"
          sx={{ m: 0, mt: 2, p: 0, maxHeight: "40dvh", overflowY: "auto" }}
        >
          {!search && (
            <Box component="li" sx={optionItemSx}>
              <SheetOption
                label="Ninguna"
                selected={!current}
                onClick={() => choose(null)}
              />
            </Box>
          )}
          {matches.map((collection) => (
            <Box component="li" key={collection.id} sx={optionItemSx}>
              <SheetOption
                label={collection.name}
                count={collection.count}
                selected={collection.id === value}
                onClick={() => choose(collection.id)}
              />
            </Box>
          ))}
        </Box>
        {matches.length === 0 && (
          <Typography role="status" color="text.secondary" sx={{ py: 3 }}>
            Ninguna colección con ese nombre.
          </Typography>
        )}
        <Button
          variant="text"
          onClick={startCreating}
          sx={{ alignSelf: "flex-start", mt: 2 }}
        >
          ＋ Nueva colección
        </Button>
      </OptionsPanel>
      <CollectionNameDialog
        open={isCreating}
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
        onSave={(name) => void createAndChoose(name)}
        onCancel={() => setIsCreating(false)}
      />
    </>
  );
};

export default WishlistCollectionField;
