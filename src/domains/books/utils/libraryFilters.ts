import type { SortOption } from "../../../components/ui/SortSelector/SortSelector";
import type { BooksSort, GetBooksParams } from "../dto/GetBooksParams";

// Orden y filtros de Biblioteca. Viven en la URL
// (`?sort=&favorite=&lent=&tag=&untagged=`) para que volver desde una ficha, o llegar
// desde «Favoritos» de Inicio, los conserve.
export interface LibraryFilters {
  sort: BooksSort;
  favorite: boolean;
  lent: boolean;
  // Hasta `MAX_TAG_FILTERS`: el libro debe tener todas (D-084).
  tags: string[];
  untagged: boolean;
}

export const MAX_TAG_FILTERS = 5;

export const DEFAULT_SORT: BooksSort = "recent";

// Mismas opciones y nombres que el orden de Citas (donde A-Z es por libro).
export const sortOptions: SortOption<BooksSort>[] = [
  {
    value: "recent",
    label: "Fecha: más recientes primero",
  },
  {
    value: "oldest",
    label: "Fecha: más antiguas primero",
  },
  { value: "alpha", label: "Título: de la A a la Z" },
  { value: "alpha_desc", label: "Título: de la Z a la A" },
];

// Lo que se puede cambiar desde la pantalla Filtros (el orden va aparte).
export type LibraryFilterSelection = Pick<
  LibraryFilters,
  "favorite" | "lent" | "tags" | "untagged"
>;

// `tags` va explícito para que, al mezclarlo con los filtros actuales, también
// quite las etiquetas.
export const NO_FILTERS: LibraryFilterSelection = {
  favorite: false,
  lent: false,
  tags: [],
  untagged: false,
};

export const parseLibraryFilters = (
  params: URLSearchParams,
): LibraryFilters => {
  const untagged = params.get("untagged") === "true";
  // Repetidas en la URL (`?tag=a&tag=b`), sin vacías ni repetidas (ignorando
  // mayúsculas).
  const tags = params
    .getAll("tag")
    .map((tag) => tag.trim())
    .filter(
      (tag, index, all) =>
        tag !== "" &&
        all.findIndex(
          (other) =>
            other.toLocaleLowerCase("es") === tag.toLocaleLowerCase("es"),
        ) === index,
    )
    .slice(0, MAX_TAG_FILTERS);

  return {
    sort:
      sortOptions.find((option) => option.value === params.get("sort"))
        ?.value ?? DEFAULT_SORT,
    favorite: params.get("favorite") === "true",
    lent: params.get("lent") === "true",
    untagged,
    // El contrato no combina «Sin catalogar» con una etiqueta.
    tags: untagged ? [] : tags,
  };
};

export const toSearchParams = (filters: LibraryFilters): URLSearchParams => {
  const params = new URLSearchParams();

  if (filters.sort !== DEFAULT_SORT) {
    params.set("sort", filters.sort);
  }
  if (filters.favorite) {
    params.set("favorite", "true");
  }
  if (filters.lent) {
    params.set("lent", "true");
  }
  if (filters.untagged) {
    params.set("untagged", "true");
  } else {
    filters.tags.forEach((tag) => params.append("tag", tag));
  }

  return params;
};

export const hasActiveFilters = ({
  favorite,
  lent,
  tags,
  untagged,
}: LibraryFilterSelection): boolean =>
  favorite || lent || untagged || tags.length > 0;

// Sin nada que enviar devuelve `undefined`: así la consulta comparte caché con
// la de Inicio (`useGetBooksQuery()`).
export const toBooksParams = (
  filters: LibraryFilters,
): GetBooksParams | undefined => {
  const params: GetBooksParams = {};

  if (filters.sort !== DEFAULT_SORT) {
    params.sort = filters.sort;
  }
  if (filters.favorite) {
    params.favorite = true;
  }
  if (filters.lent) {
    params.lent = true;
  }
  if (filters.untagged) {
    params.untagged = true;
  } else if (filters.tags.length > 0) {
    params.tags = filters.tags;
  }

  return Object.keys(params).length > 0 ? params : undefined;
};
