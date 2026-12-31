import { useRef, useState } from "react";
import { useUpdateEjemplarMutation } from "../booksApi";
import type { BookStatus } from "../dto/BookStatus";

interface Choice {
  bookId: string;
  status: BookStatus;
}

// El estado de lectura de la ficha con una conexión lenta:
// - Cada toque se atiende, aunque haya otro guardándose, y los cambios se envían
//   de uno en uno para que el último sea el que quede.
// - Mientras se guarda o se vuelve a leer el libro, se ve lo elegido: una
//   lectura pedida antes del cambio no puede devolver el selector atrás.
// - Si el servidor lo rechaza, vuelve el estado guardado.
export const useReadingStatus = (
  book: { id: string; status: BookStatus } | undefined,
  isFetching: boolean,
) => {
  const [updateEjemplar, { isError: hasFailed }] = useUpdateEjemplarMutation();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [pending, setPending] = useState(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const isSettled = pending === 0 && !isFetching;

  if (choice && isSettled) {
    setChoice(null);
  }

  const changeStatus = (status: BookStatus) => {
    if (!book) {
      return;
    }

    const bookId = book.id;
    setChoice({ bookId, status });
    setPending((count) => count + 1);
    queue.current = queue.current.then(async () => {
      await updateEjemplar({ bookId, changes: { status } });
      setPending((count) => count - 1);
    });
  };

  return {
    status:
      choice && choice.bookId === book?.id && !isSettled
        ? choice.status
        : book?.status,
    changeStatus,
    hasFailed,
  };
};
