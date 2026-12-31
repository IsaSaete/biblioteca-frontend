import { useState } from "react";
import type { LibraryView } from "../../books/dto/LibraryView";

const STORAGE_KEY = "glosa-wishlist-view";

// Cuadrícula o lista en la lista de deseos. Es una comodidad de este
// dispositivo: no se guarda en la cuenta, como sí la vista de Biblioteca.
export const useWishlistView = () => {
  const [view, setStoredView] = useState<LibraryView>(() =>
    window.localStorage.getItem(STORAGE_KEY) === "list" ? "list" : "grid",
  );

  const setView = (next: LibraryView) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    setStoredView(next);
  };

  return { view, setView };
};
