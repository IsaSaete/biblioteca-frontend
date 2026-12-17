import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import type { SxProps, Theme } from "@mui/material/styles";
import Button from "../../../../components/ui/Button/Button";
import ConfirmDialog from "../../../../components/ui/ConfirmDialog/ConfirmDialog";
import OptionsPanel from "../../../../components/ui/OptionsPanel/OptionsPanel";
import type { Quote } from "../../dto/Quote";
import { useDeleteQuoteMutation } from "../../quotesApi";
import QuoteFormDialog from "../QuoteFormDialog/QuoteFormDialog";
import ShareQuoteSheet from "../ShareQuoteSheet/ShareQuoteSheet";

interface QuoteActionsMenuProps {
  quote: Quote;
  // Qué hacer cuando la cita se ha eliminado (por ejemplo, salir de su detalle).
  onDeleted?: () => void;
  sx?: SxProps<Theme>;
}

const MoreIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);

const optionSx = {
  minHeight: 48,
  justifyContent: "flex-start",
  color: "text.primary",
} as const;

// El «⋯» de una cita (D-090): Compartir, Editar y Eliminar, igual que el de las
// colecciones, para que la tarjeta no cargue con tres botones. Lleva consigo los
// diálogos de editar, compartir y confirmar el borrado.
const QuoteActionsMenu = ({ quote, onDeleted, sx }: QuoteActionsMenuProps) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [deleteQuote, { isLoading: isDeleting, isError: hasDeleteFailed }] =
    useDeleteQuoteMutation();

  const handleDelete = async () => {
    const result = await deleteQuote(quote.id);

    if (!result.error) {
      setIsConfirmingDelete(false);
      onDeleted?.();
    }
  };

  const choose = (action: () => void) => () => {
    setAnchor(null);
    action();
  };

  return (
    <>
      <IconButton
        aria-label="Opciones de la cita"
        aria-haspopup="dialog"
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={[
          { width: 44, height: 44, color: "text.secondary" },
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      >
        <MoreIcon />
      </IconButton>
      <OptionsPanel
        open={anchor !== null}
        title="Opciones de la cita"
        anchorEl={anchor}
        align="end"
        onClose={() => setAnchor(null)}
      >
        <Box sx={{ display: "grid", gap: 1, mt: 2 }}>
          <Button
            variant="text"
            onClick={choose(() => setIsSharing(true))}
            sx={optionSx}
          >
            Compartir
          </Button>
          <Button
            variant="text"
            onClick={choose(() => setIsEditing(true))}
            sx={optionSx}
          >
            Editar
          </Button>
          <Button
            variant="text"
            onClick={choose(() => setIsConfirmingDelete(true))}
            sx={{ ...optionSx, color: "error.main" }}
          >
            Eliminar cita
          </Button>
        </Box>
      </OptionsPanel>
      <ShareQuoteSheet
        quote={quote}
        open={isSharing}
        onClose={() => setIsSharing(false)}
      />
      {isEditing && (
        <QuoteFormDialog
          ejemplarId={quote.ejemplarId}
          bookTitle={quote.book?.title}
          quote={quote}
          onClose={() => setIsEditing(false)}
        />
      )}
      <ConfirmDialog
        open={isConfirmingDelete}
        title="¿Eliminar esta cita?"
        description={
          hasDeleteFailed
            ? "No se pudo eliminar la cita. Inténtalo de nuevo."
            : "Esta acción no se puede deshacer."
        }
        confirmLabel="Sí, eliminar"
        pendingLabel="Eliminando…"
        isPending={isDeleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setIsConfirmingDelete(false)}
      />
    </>
  );
};

export default QuoteActionsMenu;
