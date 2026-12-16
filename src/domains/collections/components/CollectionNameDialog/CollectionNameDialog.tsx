import { useState } from "react";
import type { MouseEvent } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import BottomSheet from "../../../../components/ui/BottomSheet/BottomSheet";
import Button from "../../../../components/ui/Button/Button";
import FloatingLabelInput from "../../../../components/ui/FloatingLabelInput/FloatingLabelInput";
import { capitalizeFirst } from "../../../books/utils/capitalizeFirst";

export const MAX_COLLECTION_NAME_LENGTH = 40;

interface CollectionNameDialogProps {
  open: boolean;
  // «Nueva colección» o «Renombrar colección».
  title: string;
  // Texto del botón que guarda y el que muestra mientras se guarda.
  submitLabel: string;
  pendingLabel: string;
  // Nombre actual al renombrar; vacío al crear.
  initialName?: string;
  isPending: boolean;
  // El mensaje del servidor si falló (nombre repetido, límite…).
  errorMessage?: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}

interface FormProps extends Omit<CollectionNameDialogProps, "open" | "title"> {
  idPrefix: string;
}

// En el móvil, tocar un botón con el teclado abierto lo cierra y la hoja se
// recoloca antes de que llegue el «click»: había que pulsar dos veces. Con el
// campo sin perder el foco, el primer toque ya guarda o cancela.
const keepKeyboardOpen = (event: MouseEvent<HTMLElement>) =>
  event.preventDefault();

// Un solo campo: el nombre de la colección.
const NameForm = ({
  idPrefix,
  submitLabel,
  pendingLabel,
  initialName = "",
  isPending,
  errorMessage,
  onSave,
  onCancel,
}: FormProps) => {
  const [name, setName] = useState(initialName);
  const trimmed = name.trim();

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        // El diálogo se abre desde dentro de otros formularios (el editor del
        // libro): en React, un envío dentro de un portal sube por el árbol hasta
        // el formulario de arriba, que guardaría el libro sin querer.
        event.stopPropagation();

        if (trimmed) {
          // Los nombres empiezan en mayúscula, también si se escriben sin ella
          // (en el móvil el teclado ya la pone; en el ordenador, no).
          onSave(capitalizeFirst(trimmed));
        }
      }}
      sx={{ display: "grid", gap: 3, pt: 1 }}
    >
      <FloatingLabelInput
        id={`${idPrefix}-name`}
        label="Nombre"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={Boolean(errorMessage)}
        helperText={errorMessage ?? ""}
        slotProps={{
          htmlInput: {
            maxLength: MAX_COLLECTION_NAME_LENGTH,
            autoCapitalize: "sentences",
          },
        }}
        // Es el único campo y el motivo de abrir la hoja.
        // eslint-disable-next-line jsx-a11y/no-autofocus
        autoFocus
      />
      <Box sx={{ display: "grid", gap: 2 }}>
        <Button
          type="submit"
          disabled={!trimmed || isPending}
          onMouseDown={keepKeyboardOpen}
        >
          {isPending ? pendingLabel : submitLabel}
        </Button>
        <Button
          variant="text"
          disabled={isPending}
          onMouseDown={keepKeyboardOpen}
          onClick={onCancel}
        >
          Cancelar
        </Button>
      </Box>
    </Box>
  );
};

// Crear o renombrar una colección: hoja inferior en móvil (menos de 768 px) y
// diálogo centrado desde tablet, como las confirmaciones (D-031). El formulario
// se monta al abrir, así que siempre empieza con el nombre actual.
const CollectionNameDialog = ({
  open,
  title,
  ...formProps
}: CollectionNameDialogProps) => {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up("sm"));

  if (!isWide) {
    return (
      <BottomSheet open={open} title={title} onClose={formProps.onCancel}>
        <Box sx={{ mt: 3 }}>
          <NameForm idPrefix="collection-sheet" {...formProps} />
        </Box>
      </BottomSheet>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={formProps.onCancel}
      aria-labelledby="collection-dialog-title"
      fullWidth
      maxWidth={false}
      slotProps={{ paper: { sx: { maxWidth: 400, borderRadius: "20px" } } }}
    >
      <DialogTitle
        id="collection-dialog-title"
        sx={{ fontSize: "1rem", fontWeight: 500, pt: 5, px: 5, pb: 2 }}
      >
        {title}
      </DialogTitle>
      <DialogContent sx={{ px: 5, pb: 5, pt: 2 }}>
        <Box sx={{ pt: 1 }}>
          <NameForm idPrefix="collection-dialog" {...formProps} />
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default CollectionNameDialog;
