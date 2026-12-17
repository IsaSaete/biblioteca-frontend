export interface BookGenre {
  genre: string;
  count: number;
}

// Géneros en uso (los que se ven en la ficha), por `count` descendente (D-097).
export interface GetBookGenresResponse {
  items: BookGenre[];
}
