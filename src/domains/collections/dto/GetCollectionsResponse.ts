import type { Collection } from "./Collection";

export interface GetCollectionsResponse {
  items: Collection[];
  // Libros que no están en ninguna colección.
  uncollectedCount: number;
}
