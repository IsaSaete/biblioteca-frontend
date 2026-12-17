// `recent` y `oldest`: por fecha de alta; `alpha` y `alpha_desc`: por título.
export type BooksSort = "recent" | "oldest" | "alpha" | "alpha_desc";

// Los filtros se combinan entre sí, con `search` y con `sort` (api-contract.md).
// `status` no existe (D-026) y `untagged` no se combina con `tag`.
export interface GetBooksParams {
  sort?: BooksSort;
  // Título, autor o etiquetas de tu propia biblioteca.
  search?: string;
  // Solo `true` filtra: `false` o ausente es no filtrar.
  favorite?: boolean;
  // Solo los libros prestados; `false` o ausente es no filtrar.
  lent?: boolean;
  // Hasta 5 etiquetas, sin distinguir mayúsculas: el libro debe tener todas
  // (D-084). Se envían como `tag=a&tag=b`.
  tags?: string[];
  // Hasta 3 géneros, sin distinguir mayúsculas: el libro debe tener todos
  // (D-097). Se envían como `genre=a&genre=b`.
  genres?: string[];
  // Libros sin ninguna etiqueta («Sin catalogar»).
  untagged?: boolean;
  // Solo los libros de esa colección, o los que no están en ninguna (D-084);
  // no se combinan entre sí.
  collection?: string;
  uncollected?: boolean;
  cursor?: string;
}
