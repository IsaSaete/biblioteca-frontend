// Solo para cookies legibles desde JavaScript (csrfToken). Las de sesión son
// httpOnly y el frontend nunca las toca.
export const readCookie = (name: string): string | undefined => {
  // Al prerenderizar las páginas públicas en el build (Node) no hay `document`.
  if (typeof document === "undefined") {
    return undefined;
  }

  const prefix = `${name}=`;
  const entry = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(prefix));

  return entry ? decodeURIComponent(entry.slice(prefix.length)) : undefined;
};
