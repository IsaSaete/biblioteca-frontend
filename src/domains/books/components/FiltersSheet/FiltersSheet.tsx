import { useState } from "react";
import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import OptionsPanel from "../../../../components/ui/OptionsPanel/OptionsPanel";
import Button from "../../../../components/ui/Button/Button";
import FloatingLabelInput from "../../../../components/ui/FloatingLabelInput/FloatingLabelInput";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import SheetOption from "../../../../components/ui/SheetOption/SheetOption";
import { normalizeText } from "../../../../utils/normalizeText";
import { useGetBookGenresQuery, useGetBookTagsQuery } from "../../booksApi";
import { capitalizeWords } from "../../utils/capitalizeFirst";
import { getShowLabel } from "../../utils/getShowLabel";
import {
  hasActiveFilters,
  MAX_GENRE_FILTERS,
  MAX_TAG_FILTERS,
  NO_FILTERS,
} from "../../utils/libraryFilters";
import type { LibraryFilterSelection } from "../../utils/libraryFilters";
import CollapsibleFilterSection from "./CollapsibleFilterSection";

// Con más etiquetas que estas, aparece un buscador para no depender del scroll.
const SEARCH_THRESHOLD = 12;
interface FiltersSheetProps {
  open: boolean;
  // El botón «Filtros»: en pantallas anchas el panel sale debajo de él.
  anchorEl: HTMLElement | null;
  selection: LibraryFilterSelection;
  // Libros que cumplen lo elegido ahora (`undefined` mientras se calcula).
  total: number | undefined;
  // Cada toque se aplica en el momento: la biblioteca de fondo ya cambia.
  onChange: (selection: LibraryFilterSelection) => void;
  onClose: () => void;
}

// Hoja «Filtros» de Biblioteca (HU-12): Favoritos y Prestados (interruptores),
// los géneros en uso y todas las etiquetas en uso (en lista, con su número) y
// «Sin catalogar», juntos en una sola hoja. Los filtros se aplican al tocar cada
// fila; «Ver X libros» solo cierra la hoja. Se pueden elegir hasta 5 etiquetas
// y hasta 3 géneros (el libro debe tener todos) y «Sin catalogar» no se combina
// con las etiquetas. Favoritos y Prestados se combinan con cualquiera.
const FiltersSheet = ({
  open,
  anchorEl,
  selection,
  total,
  onChange,
  onClose,
}: FiltersSheetProps) => {
  const [query, setQuery] = useState("");
  // La sección «Etiquetas» se abre plegada siempre: con muchas etiquetas
  // ocuparía la hoja entera y escondería el resto de filtros.
  const [isTagsOpen, setIsTagsOpen] = useState(false);
  const [isGenresOpen, setIsGenresOpen] = useState(false);
  const { data, isLoading, isError, refetch } = useGetBookTagsQuery(undefined, {
    skip: !open,
  });
  const genresQuery = useGetBookGenresQuery(undefined, { skip: !open });
  const genres = genresQuery.data?.items ?? [];
  const tags = data?.items ?? [];
  const untaggedCount = data?.untaggedCount ?? 0;
  const isSearching = query.trim() !== "";
  const visibleTags = tags.filter((item) =>
    normalizeText(item.tag).includes(normalizeText(query.trim())),
  );

  const isTagSelected = (tag: string) =>
    selection.tags.some((other) => normalizeText(other) === normalizeText(tag));
  const isTagLimitReached = selection.tags.length >= MAX_TAG_FILTERS;
  const isGenreSelected = (genre: string) =>
    selection.genres.some(
      (other) => normalizeText(other) === normalizeText(genre),
    );
  const isGenreLimitReached = selection.genres.length >= MAX_GENRE_FILTERS;
  const genresSummary =
    selection.genres.length > 1
      ? `${selection.genres.length} elegidos`
      : (selection.genres[0] ?? "");
  const tagsSummary = selection.untagged
    ? "Sin catalogar"
    : selection.tags.length > 0
      ? selection.tags.length === 1
        ? capitalizeWords(selection.tags[0] ?? "")
        : `${selection.tags.length} elegidas`
      : "";

  const close = () => {
    setQuery("");
    setIsTagsOpen(false);
    setIsGenresOpen(false);
    onClose();
  };

  // Se pueden elegir varias: el libro debe tenerlas todas.
  const toggleTag = (tag: string, isSelected: boolean) =>
    onChange({
      ...selection,
      tags: isSelected
        ? selection.tags.filter(
            (other) => normalizeText(other) !== normalizeText(tag),
          )
        : [...selection.tags, tag],
      untagged: false,
    });

  // Se pueden elegir varios: el libro debe tenerlos todos.
  const toggleGenre = (genre: string, isSelected: boolean) =>
    onChange({
      ...selection,
      genres: isSelected
        ? selection.genres.filter(
            (other) => normalizeText(other) !== normalizeText(genre),
          )
        : [...selection.genres, genre],
    });

  const renderGenres = () => {
    if (genresQuery.isLoading) {
      return (
        <Typography color="text.secondary">Cargando tus géneros…</Typography>
      );
    }

    if (genresQuery.isError || !genresQuery.data) {
      return (
        <InlineError
          message="No hemos podido cargar tus géneros."
          onRetry={() => void genresQuery.refetch()}
        />
      );
    }

    if (genres.length === 0) {
      return (
        <Typography color="text.secondary">
          Aún no tienes géneros. Se añaden al guardar un libro o desde su
          editor.
        </Typography>
      );
    }

    return (
      <Box sx={{ display: "grid", gap: 3 }}>
        <Box sx={{ display: "grid" }}>
          {genres.map((item) => {
            const isSelected = isGenreSelected(item.genre);

            return (
              <SheetOption
                key={item.genre}
                label={item.genre}
                count={item.count}
                selected={isSelected}
                disabled={!isSelected && isGenreLimitReached}
                onClick={() => toggleGenre(item.genre, isSelected)}
              />
            );
          })}
        </Box>
        {isGenreLimitReached && (
          <Typography color="text.secondary" sx={{ fontSize: "0.875rem" }}>
            Puedes elegir hasta {MAX_GENRE_FILTERS} géneros.
          </Typography>
        )}
      </Box>
    );
  };

  const renderTags = () => {
    if (isLoading) {
      return (
        <Typography color="text.secondary">Cargando tus etiquetas…</Typography>
      );
    }

    if (isError || !data) {
      return (
        <InlineError
          message="No hemos podido cargar tus etiquetas."
          onRetry={() => void refetch()}
        />
      );
    }

    if (tags.length === 0 && untaggedCount === 0) {
      return (
        <Typography color="text.secondary">
          Aún no tienes etiquetas. Añádelas desde la ficha de cada libro.
        </Typography>
      );
    }

    return (
      <Box sx={{ display: "grid", gap: 3 }}>
        {tags.length > SEARCH_THRESHOLD && (
          <FloatingLabelInput
            label="Buscar una etiqueta"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        )}
        <Box sx={{ display: "grid" }}>
          {visibleTags.map((item) => {
            const isSelected = !selection.untagged && isTagSelected(item.tag);

            return (
              <SheetOption
                key={item.tag}
                label={capitalizeWords(item.tag)}
                count={item.count}
                selected={isSelected}
                disabled={!isSelected && isTagLimitReached}
                onClick={() => toggleTag(item.tag, isSelected)}
              />
            );
          })}
          {!isSearching && (untaggedCount > 0 || selection.untagged) && (
            <SheetOption
              label="Sin catalogar"
              count={untaggedCount}
              selected={selection.untagged}
              onClick={() =>
                onChange({
                  ...selection,
                  tags: [],
                  untagged: !selection.untagged,
                })
              }
            />
          )}
        </Box>
        {isTagLimitReached && (
          <Typography color="text.secondary" sx={{ fontSize: "0.875rem" }}>
            Puedes elegir hasta {MAX_TAG_FILTERS} etiquetas.
          </Typography>
        )}
        {isSearching && visibleTags.length === 0 && (
          <Typography color="text.secondary">
            Ninguna etiqueta coincide.
          </Typography>
        )}
      </Box>
    );
  };

  return (
    <OptionsPanel
      open={open}
      title="Filtros"
      anchorEl={anchorEl}
      onClose={close}
      showCloseButton
    >
      <Box
        sx={{
          mt: 4,
          display: "flex",
          flexDirection: "column",
          gap: 5,
          overflowY: "auto",
          minHeight: 0,
          // Sitio para el contorno de enfoque de los chips de los bordes.
          mx: -1,
          px: 1,
          py: 1,
        }}
      >
        <FormControlLabel
          label="Favoritos"
          labelPlacement="start"
          checked={selection.favorite}
          onChange={(_event, checked) =>
            onChange({ ...selection, favorite: checked })
          }
          control={<Switch />}
          sx={{ m: 0, px: 2, minHeight: 48, justifyContent: "space-between" }}
        />
        <FormControlLabel
          label="Prestados"
          labelPlacement="start"
          checked={selection.lent}
          onChange={(_event, checked) =>
            onChange({ ...selection, lent: checked })
          }
          control={<Switch />}
          sx={{ m: 0, px: 2, minHeight: 48, justifyContent: "space-between" }}
        />
        <CollapsibleFilterSection
          title="Géneros"
          summary={genresSummary}
          isOpen={isGenresOpen}
          onToggle={() => setIsGenresOpen(!isGenresOpen)}
        >
          {renderGenres()}
        </CollapsibleFilterSection>
        <CollapsibleFilterSection
          title="Etiquetas"
          summary={tagsSummary}
          isOpen={isTagsOpen}
          onToggle={() => setIsTagsOpen(!isTagsOpen)}
        >
          {renderTags()}
        </CollapsibleFilterSection>
      </Box>
      <Box sx={{ display: "grid", gap: 1, pt: 4 }}>
        <Button onClick={close} sx={{ minHeight: 48 }}>
          {getShowLabel(total)}
        </Button>
        <Button
          variant="text"
          disabled={!hasActiveFilters(selection)}
          onClick={() => onChange({ ...NO_FILTERS })}
        >
          Limpiar
        </Button>
      </Box>
    </OptionsPanel>
  );
};

export default FiltersSheet;
