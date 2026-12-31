import { useSearchParams } from "react-router";
import type { BooksSort } from "../../books/dto/GetBooksParams";
import { DEFAULT_SORT, sortOptions } from "../../books/utils/libraryFilters";

// El orden vive en la URL, como en Biblioteca: volver atrás lo conserva.
export const useWishlistSort = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const sort: BooksSort =
    sortOptions.find((option) => option.value === searchParams.get("sort"))
      ?.value ?? DEFAULT_SORT;

  const setSort = (next: BooksSort) =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        params.set("sort", next);
        return params;
      },
      { replace: true },
    );

  return { sort, setSort };
};
