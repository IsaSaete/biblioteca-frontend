import type { BookFormat } from "./BookFormat";
import type { BookOverrides } from "./Ejemplar";
import type { BookProvenance } from "./BookProvenance";
import type { BookStatus } from "./BookStatus";

// Body de PATCH /books/:id/ejemplar: solo cambia lo que se envía, y `null`
// borra el campo (api-contract.md, `books`).
export interface UpdateEjemplarRequest {
  status?: BookStatus;
  favorite?: boolean;
  location?: string | null;
  format?: BookFormat | null;
  provenance?: BookProvenance | null;
  acquisitionDate?: string | null;
  notes?: string | null;
  tags?: string[];
  // El id de una colección del usuario, o `null` para sacarlo de ella.
  collectionId?: string | null;
  // `{ borrowerName }` presta o cambia el nombre; `null` lo marca devuelto.
  loan?: { borrowerName: string } | null;
  overrides?: {
    [Key in keyof BookOverrides]: BookOverrides[Key] | null;
  };
}
