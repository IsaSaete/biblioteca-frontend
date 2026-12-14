import { formatLanguage } from "./formatLanguage";

interface ColophonBook {
  publisher?: string;
  publishedYear?: number;
  pageCount?: number;
  language?: string;
}

// Los datos de la contraportada, sin etiquetas, como el pie de un libro real:
// editorial, año, páginas y, solo si no es español, el idioma (D-082). Lo que no
// existe se omite.
export const buildColophon = ({
  publisher,
  publishedYear,
  pageCount,
  language,
}: ColophonBook): string[] => {
  const languageName = language ? formatLanguage(language) : "";

  return [
    publisher,
    publishedYear === undefined ? undefined : String(publishedYear),
    pageCount === undefined ? undefined : `${pageCount} págs.`,
    languageName && languageName !== "Español" ? languageName : undefined,
  ].filter((part): part is string => Boolean(part));
};
