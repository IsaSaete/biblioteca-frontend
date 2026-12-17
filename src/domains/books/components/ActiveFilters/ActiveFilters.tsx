import Box from "@mui/material/Box";
import FilterChip from "../../../../components/ui/FilterChip/FilterChip";
import { capitalizeWords } from "../../utils/capitalizeFirst";
import type { LibraryFilterSelection } from "../../utils/libraryFilters";

interface ActiveFiltersProps {
  selection: LibraryFilterSelection;
  onChange: (selection: LibraryFilterSelection) => void;
}

// Los filtros en uso, a la vista bajo la barra y quitables de un toque.
const ActiveFilters = ({ selection, onChange }: ActiveFiltersProps) => (
  <Box sx={{ mb: 4 }}>
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
      {selection.favorite && (
        <FilterChip
          label="Favoritos"
          selected
          removable
          onClick={() => onChange({ ...selection, favorite: false })}
        />
      )}
      {selection.lent && (
        <FilterChip
          label="Prestados"
          selected
          removable
          onClick={() => onChange({ ...selection, lent: false })}
        />
      )}
      {selection.genres.map((genre) => (
        <FilterChip
          key={genre}
          label={genre}
          selected
          removable
          onClick={() =>
            onChange({
              ...selection,
              genres: selection.genres.filter((other) => other !== genre),
            })
          }
        />
      ))}
      {selection.untagged && (
        <FilterChip
          label="Sin catalogar"
          selected
          removable
          onClick={() => onChange({ ...selection, untagged: false })}
        />
      )}
      {selection.tags.map((tag) => (
        <FilterChip
          key={tag}
          label={capitalizeWords(tag)}
          selected
          removable
          onClick={() =>
            onChange({
              ...selection,
              tags: selection.tags.filter((other) => other !== tag),
            })
          }
        />
      ))}
    </Box>
  </Box>
);

export default ActiveFilters;
