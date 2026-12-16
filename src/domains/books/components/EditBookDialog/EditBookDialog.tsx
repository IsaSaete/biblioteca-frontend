import { useCallback, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import Button from "../../../../components/ui/Button/Button";
import FloatingLabelInput from "../../../../components/ui/FloatingLabelInput/FloatingLabelInput";
import FullScreenModal from "../../../../components/ui/FullScreenModal/FullScreenModal";
import { getFormErrorMessage } from "../../../auth/utils/getFormErrorMessage";
import { parseApiError } from "../../../auth/utils/parseApiError";
import { useFieldValidation } from "../../../auth/hooks/useFieldValidation";
import {
  useCreateCollectionMutation,
  useGetCollectionsQuery,
  useUpdateEjemplarMutation,
} from "../../booksApi";
import type { LibraryBook } from "../../dto/LibraryBook";
import { buildEditBookRequest } from "../../utils/buildEditBookRequest";
import { formatLabels, provenanceLabels } from "../../utils/ejemplarOptions";
import GenresEditor from "../GenresEditor/GenresEditor";
import { mergePendingTag } from "../../utils/mergePendingTag";
import CollectionNameDialog from "../../../collections/components/CollectionNameDialog/CollectionNameDialog";
import TagsEditor from "../TagsEditor/TagsEditor";
import { editBookSchema } from "../../utils/editBookSchema";
import type { EditBookFormValues } from "../../utils/editBookSchema";

interface EditBookDialogProps {
  book: LibraryBook;
  tagSuggestions: string[];
  // Abre el editor ya desplazado a «Datos de tu ejemplar».
  scrollToEjemplar?: boolean;
  // Abre el editor con el cursor en la sinopsis (desde «Añadir sinopsis»).
  focusSynopsis?: boolean;
  onClose: () => void;
}

const TITLE_ID = "edit-book-title";

const fieldNames: (keyof EditBookFormValues)[] = [
  "title",
  "authors",
  "publisher",
  "publishedYear",
  "language",
  "pageCount",
  "synopsis",
  "categories",
  "location",
  "format",
  "provenance",
  "collectionId",
  "acquisitionDate",
  "notes",
  "tags",
];

// Valor de la opción «Nueva colección…» del desplegable: no es una colección.
const NEW_COLLECTION = "__new__";

const selectProps = {
  select: { native: true },
  inputLabel: { shrink: true },
} as const;

// Dos campos cortos comparten fila (también en móvil).
const pairSx = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3 };

const fieldsetSx = { display: "grid", gap: 5, border: 0, m: 0, p: 0 };
const legendSx = { fontSize: "0.875rem", fontWeight: 700, mb: 4, p: 0 };

const getDefaultValues = (book: LibraryBook): EditBookFormValues => ({
  title: book.title,
  authors: book.authors.join(", "),
  publisher: book.publisher,
  publishedYear: book.publishedYear?.toString() ?? "",
  language: book.language ?? "",
  pageCount: book.pageCount?.toString() ?? "",
  synopsis: book.synopsis ?? "",
  categories: book.categories ?? [],
  location: book.location ?? "",
  format: book.format ?? "",
  provenance: book.provenance ?? "",
  collectionId: book.collectionId ?? "",
  acquisitionDate: book.acquisitionDate ?? "",
  notes: book.notes ?? "",
  tags: book.tags ?? [],
});

// Editor único (HU-21, HU-22) con dos secciones y un solo «Guardar»: los datos
// del libro se guardan como override en el ejemplar, nunca en el libro
// compartido (modelo-de-datos.md), y vaciar un campo opcional quita la
// corrección; los datos del ejemplar y las etiquetas van en el mismo PATCH.
const EditBookDialog = ({
  book,
  tagSuggestions,
  scrollToEjemplar = false,
  focusSynopsis = false,
  onClose,
}: EditBookDialogProps) => {
  const form = useForm<EditBookFormValues>({
    resolver: zodResolver(editBookSchema),
    defaultValues: getDefaultValues(book),
  });
  const {
    register: field,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = form;
  const validationHandlers = useFieldValidation(form);
  const [formError, setFormError] = useState<string | null>(null);
  // Lo escrito en «Añadir etiqueta» y no añadido: al guardar cuenta como etiqueta.
  const [pendingTag, setPendingTag] = useState("");
  const [updateEjemplar, { isLoading }] = useUpdateEjemplarMutation();
  const { data: collections } = useGetCollectionsQuery();
  const [
    createCollection,
    { isLoading: isCreatingCollection, error: collectionError },
  ] = useCreateCollectionMutation();
  const [isNamingCollection, setIsNamingCollection] = useState(false);
  // Ref con callback y estable: el contenido del modal llega después del primer
  // renderizado, y así se desplaza una sola vez, no en cada pulsación.
  const ejemplarRef = useCallback(
    (section: HTMLElement | null) => {
      if (section && scrollToEjemplar) {
        section.scrollIntoView({ block: "start" });
      }
    },
    [scrollToEjemplar],
  );

  const synopsisRef = useCallback(
    (wrapper: HTMLElement | null) => {
      if (wrapper && focusSynopsis) {
        wrapper.scrollIntoView({ block: "center" });
        wrapper.querySelector("textarea")?.focus({ preventScroll: true });
      }
    },
    [focusSynopsis],
  );

  const onSubmit = async (values: EditBookFormValues) => {
    setFormError(null);
    const changes = buildEditBookRequest(book, {
      ...values,
      tags: mergePendingTag(values.tags, pendingTag),
    });

    if (!changes) {
      onClose();
      return;
    }

    const result = await updateEjemplar({ bookId: book.id, changes });

    if (!result.error) {
      onClose();
      return;
    }

    const apiError = parseApiError(result.error);
    const apiField = apiError?.field?.replace(/^overrides\./, "");
    const name = fieldNames.find((fieldName) => fieldName === apiField);

    if (apiError?.code === "VALIDATION_ERROR" && name) {
      setError(name, { message: apiError.message });
      return;
    }

    setFormError(
      getFormErrorMessage(
        result.error,
        "No se pudieron guardar los datos. Inténtalo de nuevo.",
      ),
    );
  };

  return (
    <FullScreenModal titleId={TITLE_ID} onClose={onClose}>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        sx={{ display: "grid", gap: 5, pt: 4 }}
      >
        <Box sx={{ textAlign: "center" }}>
          <Typography id={TITLE_ID} variant="h6" component="h2">
            Edita tu libro
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Los cambios solo afectan a tu biblioteca. Si vacías un dato opcional
            del libro, vuelve el original.
          </Typography>
        </Box>
        {formError && <Alert severity="error">{formError}</Alert>}
        <Box component="fieldset" sx={fieldsetSx}>
          <Typography component="legend" sx={legendSx}>
            Datos del libro
          </Typography>
          <FloatingLabelInput
            label="Título"
            error={!!errors.title}
            helperText={errors.title?.message}
            {...field("title", validationHandlers("title"))}
          />
          <FloatingLabelInput
            label="Autor/a"
            error={!!errors.authors}
            helperText={
              errors.authors?.message ?? "Separa varios autores/as con comas."
            }
            {...field("authors", validationHandlers("authors"))}
          />
          <FloatingLabelInput
            label="Editorial"
            error={!!errors.publisher}
            helperText={errors.publisher?.message}
            {...field("publisher", validationHandlers("publisher"))}
          />
          <Box sx={pairSx}>
            <FloatingLabelInput
              label="Año"
              error={!!errors.publishedYear}
              helperText={errors.publishedYear?.message}
              slotProps={{ htmlInput: { inputMode: "numeric" } }}
              {...field("publishedYear", validationHandlers("publishedYear"))}
            />
            <FloatingLabelInput
              label="Páginas"
              error={!!errors.pageCount}
              helperText={errors.pageCount?.message}
              slotProps={{ htmlInput: { inputMode: "numeric" } }}
              {...field("pageCount", validationHandlers("pageCount"))}
            />
          </Box>
          <FloatingLabelInput label="Idioma" {...field("language")} />
          <Controller
            control={control}
            name="categories"
            render={({ field: { value, onChange } }) => (
              <GenresEditor
                genres={value}
                onChange={onChange}
                error={errors.categories?.message}
                disabled={isLoading}
              />
            )}
          />
          <Box ref={synopsisRef}>
            <FloatingLabelInput
              label="Sinopsis"
              multiline
              minRows={4}
              {...field("synopsis")}
            />
          </Box>
        </Box>
        <Box component="fieldset" ref={ejemplarRef} sx={fieldsetSx}>
          <Typography component="legend" sx={legendSx}>
            Datos de tu ejemplar
          </Typography>
          <FloatingLabelInput label="Ubicación" {...field("location")} />
          <Controller
            control={control}
            name="collectionId"
            render={({ field: { value, onChange, onBlur, name, ref } }) => (
              <>
                <FloatingLabelInput
                  label="Colección"
                  slotProps={selectProps}
                  select
                  name={name}
                  inputRef={ref}
                  value={value}
                  onBlur={onBlur}
                  onChange={(event) => {
                    // «Nueva colección…» no es un valor: abre la hoja del nombre
                    // y la elegida es la que se cree.
                    if (event.target.value === NEW_COLLECTION) {
                      setIsNamingCollection(true);
                      return;
                    }
                    onChange(event);
                  }}
                >
                  <option value="">Ninguna</option>
                  {collections?.items.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.name}
                    </option>
                  ))}
                  <option value={NEW_COLLECTION}>＋ Nueva colección…</option>
                </FloatingLabelInput>
                <CollectionNameDialog
                  open={isNamingCollection}
                  title="Nueva colección"
                  submitLabel="Crear y elegirla"
                  pendingLabel="Creando…"
                  isPending={isCreatingCollection}
                  errorMessage={
                    collectionError
                      ? (parseApiError(collectionError)?.message ??
                        "No se pudo crear. Inténtalo de nuevo.")
                      : undefined
                  }
                  onSave={(collectionName) =>
                    void createCollection(collectionName).then((result) => {
                      if ("data" in result && result.data) {
                        onChange(result.data.id);
                        setIsNamingCollection(false);
                      }
                    })
                  }
                  onCancel={() => setIsNamingCollection(false)}
                />
              </>
            )}
          />
          <Box sx={pairSx}>
            <FloatingLabelInput
              label="Formato"
              slotProps={selectProps}
              select
              {...field("format")}
            >
              <option value="" />
              {Object.entries(formatLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </FloatingLabelInput>
            <FloatingLabelInput
              label="Cómo lo conseguí"
              slotProps={selectProps}
              select
              {...field("provenance")}
            >
              <option value="" />
              {Object.entries(provenanceLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </FloatingLabelInput>
          </Box>
          <FloatingLabelInput
            label="Fecha de adquisición"
            type="date"
            {...field("acquisitionDate")}
          />
          <Controller
            control={control}
            name="tags"
            render={({ field: { value, onChange } }) => (
              <TagsEditor
                tags={value}
                suggestions={tagSuggestions}
                onChange={onChange}
                text={pendingTag}
                onTextChange={setPendingTag}
                disabled={isLoading}
              />
            )}
          />
          <FloatingLabelInput
            label="Notas"
            multiline
            minRows={3}
            {...field("notes")}
          />
        </Box>
        <Box sx={{ display: "grid", gap: 2 }}>
          <Button type="submit" fullWidth disabled={isLoading}>
            {isLoading ? "Guardando…" : "Guardar"}
          </Button>
          <Button
            variant="text"
            fullWidth
            disabled={isLoading}
            onClick={onClose}
          >
            Cancelar
          </Button>
        </Box>
      </Box>
    </FullScreenModal>
  );
};

export default EditBookDialog;
