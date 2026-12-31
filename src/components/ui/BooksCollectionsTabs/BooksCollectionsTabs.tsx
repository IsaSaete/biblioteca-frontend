import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { segmentedGroupSx } from "../segmentedControl";

export type BooksCollectionsTab = "books" | "collections";

interface BooksCollectionsTabsProps {
  value: BooksCollectionsTab;
  onChange: (tab: BooksCollectionsTab) => void;
  ariaLabel: string;
}

// «Libros / Colecciones»: las dos formas de mirar la Biblioteca y la lista de
// deseos.
const BooksCollectionsTabs = ({
  value,
  onChange,
  ariaLabel,
}: BooksCollectionsTabsProps) => (
  <ToggleButtonGroup
    exclusive
    fullWidth
    size="small"
    aria-label={ariaLabel}
    value={value}
    // MUI manda `null` al tocar la ya elegida: se queda como está.
    onChange={(_event, next: BooksCollectionsTab | null) =>
      next && onChange(next)
    }
    sx={{ ...segmentedGroupSx, my: 4 }}
  >
    <ToggleButton value="books">Libros</ToggleButton>
    <ToggleButton value="collections">Colecciones</ToggleButton>
  </ToggleButtonGroup>
);

export default BooksCollectionsTabs;
