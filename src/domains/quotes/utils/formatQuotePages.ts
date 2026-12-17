import type { Quote } from "../dto/Quote";

// «p. 35» o, si la cita continúa en la siguiente, «pp. 35-36» (D-078).
// `undefined` si la cita no lleva página.
export const formatQuotePages = ({
  page,
  pageEnd,
}: Pick<Quote, "page" | "pageEnd">): string | undefined => {
  if (!page) {
    return undefined;
  }

  return pageEnd ? `pp. ${page}-${pageEnd}` : `p. ${page}`;
};
