import { highlightMatches } from "./highlightMatches";

// Cuántos caracteres de contexto se dejan antes de la primera coincidencia.
const CONTEXT_CHARS = 40;

// Si la primera coincidencia queda más allá de lo que se ve (`visibleChars`, unos
// 120 en una tarjeta de tres líneas), el texto empieza unas palabras antes de
// ella, con «…» delante, para que lo encontrado se vea (D-095). Si ya se ve, o
// no hay coincidencia, el texto no cambia. El corte se hace entre palabras.
export const excerptAroundMatch = (
  text: string,
  query: string,
  visibleChars: number,
): string => {
  let offset = 0;
  let matchStart = -1;

  for (const segment of highlightMatches(text, query)) {
    if (segment.match) {
      matchStart = offset;
      break;
    }

    offset += segment.text.length;
  }

  if (matchStart === -1 || matchStart <= visibleChars) {
    return text;
  }

  const rough = Math.max(0, matchStart - CONTEXT_CHARS);
  const space = text.indexOf(" ", rough);
  const start = space !== -1 && space < matchStart ? space + 1 : rough;

  return `… ${text.slice(start)}`;
};
