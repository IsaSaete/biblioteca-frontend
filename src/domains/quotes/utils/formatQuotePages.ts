import type { Quote } from "../dto/Quote";

// «Pág. 35» o, si la cita continúa en la siguiente, «Págs. 35-36» (D-078).
// `undefined` si la cita no lleva página.
export const formatQuotePages = ({
  page,
  pageEnd,
}: Pick<Quote, "page" | "pageEnd">): string | undefined => {
  if (!page) {
    return undefined;
  }

  return pageEnd ? `Págs. ${page}-${pageEnd}` : `Pág. ${page}`;
};
