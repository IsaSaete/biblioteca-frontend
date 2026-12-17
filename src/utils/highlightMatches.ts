import { normalizeText } from "./normalizeText";

export interface TextSegment {
  text: string;
  match: boolean;
}

const isWordChar = (char: string): boolean => /[\p{L}\p{N}]/u.test(char);

// Parte un texto en trozos, marcando los que coinciden con lo buscado igual que
// lo hace el servidor (D-088): cada palabra buscada coincide con el comienzo de
// una palabra del texto, sin distinguir mayúsculas ni tildes. Los trozos
// conservan el texto original (con sus tildes y mayúsculas).
export const highlightMatches = (
  text: string,
  query: string,
): TextSegment[] => {
  const words = normalizeText(query)
    .split(/\s+/)
    .filter((word) => word !== "");

  if (words.length === 0 || text === "") {
    return [{ text, match: false }];
  }

  // El texto sin tildes ni mayúsculas, y de qué carácter del original sale cada
  // uno de los suyos (quitar tildes o pasar a minúsculas puede cambiar su largo).
  let folded = "";
  const origin: number[] = [];

  for (let index = 0; index < text.length; index += 1) {
    const piece = normalizeText(text[index]);

    folded += piece;
    for (let offset = 0; offset < piece.length; offset += 1) {
      origin.push(index);
    }
  }

  const marked = new Array<boolean>(text.length).fill(false);

  for (const word of words) {
    let position = folded.indexOf(word);

    while (position !== -1) {
      if (position === 0 || !isWordChar(folded[position - 1])) {
        for (let index = position; index < position + word.length; index += 1) {
          marked[origin[index]] = true;
        }
      }

      position = folded.indexOf(word, position + 1);
    }
  }

  const segments: TextSegment[] = [];

  for (let index = 0; index < text.length; index += 1) {
    const last = segments[segments.length - 1];

    if (last && last.match === marked[index]) {
      last.text += text[index];
    } else {
      segments.push({ text: text[index], match: marked[index] });
    }
  }

  return segments;
};
