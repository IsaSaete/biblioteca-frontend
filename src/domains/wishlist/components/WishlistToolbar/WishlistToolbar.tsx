import Box from "@mui/material/Box";
import SortSelector from "../../../../components/ui/SortSelector/SortSelector";
import ViewSelector from "../../../books/components/ViewSelector/ViewSelector";
import type { BooksSort } from "../../../books/dto/GetBooksParams";
import type { LibraryView } from "../../../books/dto/LibraryView";
import { DEFAULT_SORT, sortOptions } from "../../../books/utils/libraryFilters";

interface WishlistToolbarProps {
  sort: BooksSort;
  onSortChange: (sort: BooksSort) => void;
  view: LibraryView;
  onViewChange: (view: LibraryView) => void;
}

// Orden y vista de una lista de deseados, con los mismos botones que Biblioteca.
const WishlistToolbar = ({
  sort,
  onSortChange,
  view,
  onViewChange,
}: WishlistToolbarProps) => (
  <Box sx={{ display: "flex", justifyContent: "flex-end", mr: -2 }}>
    <SortSelector
      options={sortOptions}
      value={sort}
      defaultValue={DEFAULT_SORT}
      onChange={onSortChange}
    />
    <ViewSelector
      view={view}
      onChange={onViewChange}
      views={["grid", "list"]}
      title="Vista de la lista"
    />
  </Box>
);

export default WishlistToolbar;
