import { formatCount } from "../../../utils/formatCount";

// La línea «Últimos 30 días · +8 libros · +12 citas» de Perfil (D-098): solo
// lleva la parte que no es cero y, si las dos lo son, no hay línea.
export const formatRecentActivity = (
  booksAdded: number,
  quotesAdded: number,
): string | undefined => {
  const parts = [
    booksAdded > 0 ? `+${formatCount(booksAdded, "libro", "libros")}` : "",
    quotesAdded > 0 ? `+${formatCount(quotesAdded, "cita", "citas")}` : "",
  ].filter(Boolean);

  return parts.length > 0
    ? ["Últimos 30 días", ...parts].join(" · ")
    : undefined;
};
