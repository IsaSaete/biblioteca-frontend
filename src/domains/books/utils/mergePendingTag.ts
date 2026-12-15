import { MAX_TAGS } from "../components/TagsEditor/TagsEditor";

const sameTag = (a: string, b: string): boolean =>
  a.toLocaleLowerCase("es") === b.toLocaleLowerCase("es");

// Al guardar el formulario, el texto que se escribió en «Añadir etiqueta» y no
// se llegó a añadir cuenta como una etiqueta más: es lo que la persona quería, y
// así no se pierde por tocar «Guardar» en vez de «Añadir». Si el texto está
// vacío, ya está repetido (ignorando mayúsculas) o ya hay el máximo, las
// etiquetas quedan como estaban.
export const mergePendingTag = (tags: string[], pending: string): string[] => {
  const clean = pending.trim();

  if (
    clean === "" ||
    tags.length >= MAX_TAGS ||
    tags.some((tag) => sameTag(tag, clean))
  ) {
    return tags;
  }

  return [...tags, clean];
};
