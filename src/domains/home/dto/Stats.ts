// Cifras de Perfil (GET /stats, api-contract.md): enteros ≥ 0 del usuario.
// `addedLast30Days`: ejemplares añadidos en los últimos 30 días (D-092).
export interface Stats {
  books: number;
  quotes: number;
  favorites: number;
  addedLast30Days: number;
}
