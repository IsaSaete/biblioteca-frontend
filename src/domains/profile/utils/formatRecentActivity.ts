// Lo que se añadió en los últimos 30 días, para la línea de Perfil (D-098):
// cada parte con su cantidad («+8») y su palabra («libros»). Solo lleva las que
// no son cero: si las dos lo son, no hay nada que mostrar.
export interface RecentActivityItem {
  amount: string;
  noun: string;
}

export const getRecentActivity = (
  booksAdded: number,
  quotesAdded: number,
): RecentActivityItem[] => {
  const items: RecentActivityItem[] = [];

  if (booksAdded > 0) {
    items.push({
      amount: `+${booksAdded}`,
      noun: booksAdded === 1 ? "libro" : "libros",
    });
  }

  if (quotesAdded > 0) {
    items.push({
      amount: `+${quotesAdded}`,
      noun: quotesAdded === 1 ? "cita" : "citas",
    });
  }

  return items;
};
