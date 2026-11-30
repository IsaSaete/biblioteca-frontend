// Une el texto de una cita que continúa en otra foto. Si la primera acaba con
// una palabra cortada con guion y la segunda sigue en minúscula, se rehace la
// palabra («conti-» + «nuación» = «continuación»); si no, se separan con un
// espacio.
export const joinQuoteText = (previous: string, next: string): string => {
  const start = previous.trim();
  const rest = next.trim();

  if (start === "") {
    return rest;
  }
  if (rest === "") {
    return start;
  }

  const isSplitWord = /\p{L}-$/u.test(start) && /^\p{Ll}/u.test(rest);

  return isSplitWord ? `${start.slice(0, -1)}${rest}` : `${start} ${rest}`;
};
