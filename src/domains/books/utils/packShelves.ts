// Reparte los libros en baldas: se llena cada una hasta que el siguiente no
// cabe (D-082). Devuelve, por balda, la posición de cada libro. Una balda
// siempre lleva al menos un libro, aunque este sea más ancho que ella.
export const SPINE_GAP = 3;

export const packShelves = (
  widths: number[],
  shelfWidth: number,
  gap: number = SPINE_GAP,
): number[][] => {
  const shelves: number[][] = [];
  let used = 0;

  widths.forEach((width, index) => {
    const current = shelves[shelves.length - 1];
    const needed = current === undefined ? width : used + gap + width;

    if (current === undefined || needed > shelfWidth) {
      shelves.push([index]);
      used = width;
      return;
    }

    current.push(index);
    used = needed;
  });

  return shelves;
};
