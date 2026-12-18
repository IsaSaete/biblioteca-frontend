// Cifras de Perfil (GET /stats, api-contract.md): enteros ≥ 0 del usuario.
// `addedLast30Days` y `quotesAddedLast30Days`: ejemplares y citas añadidos en
// los últimos 30 días (D-092, D-098).
export interface Stats {
  books: number;
  quotes: number;
  favorites: number;
  addedLast30Days: number;
  quotesAddedLast30Days: number;
}
