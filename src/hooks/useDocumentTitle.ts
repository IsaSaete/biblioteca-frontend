import { useEffect } from "react";
import { HOME_TITLE, SITE_NAME } from "../seo/homeMeta";

export const formatPageTitle = (title: string) => `${title} | ${SITE_NAME}`;

// Pone el título de la pestaña («Biblioteca | Glosa») mientras la pantalla está
// montada y devuelve el anterior al salir. Sin título (p. ej. mientras carga el
// libro) no cambia nada. Cada pantalla debe tener el suyo: es lo primero que
// anuncia un lector de pantalla al cambiar de página (WCAG 2.4.2).
export const useDocumentTitle = (title: string | undefined) => {
  useEffect(() => {
    if (!title) {
      return;
    }

    const previousTitle = document.title;
    const pageTitle = formatPageTitle(title);
    document.title = pageTitle;

    return () => {
      // Una página prerenderizada ya llega con su título: «el anterior» sería
      // el suyo, y al ir a la portada se quedaría el de la página que se deja.
      document.title = previousTitle === pageTitle ? HOME_TITLE : previousTitle;
    };
  }, [title]);
};
