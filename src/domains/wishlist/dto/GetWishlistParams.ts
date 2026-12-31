import type { BooksSort } from "../../books/dto/GetBooksParams";

export interface GetWishlistParams {
  sort?: BooksSort;
  collection?: string;
  uncollected?: boolean;
  cursor?: string;
}
