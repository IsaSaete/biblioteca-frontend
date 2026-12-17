import type { Quote } from "../dto/Quote";
import { buildQuoteShareText, fitText, wrapText } from "./quoteShare";

const quote: Quote = {
  id: "q1",
  text: "Muchos años después.",
  page: 9,
  createdAt: "2026-11-21T10:00:00.000Z",
  book: {
    id: "b1",
    title: "Cien años de soledad",
    authors: ["Gabriel García Márquez"],
  },
};

// Cada carácter mide lo que el tamaño de letra: así los cálculos son exactos.
const measure = (text: string, fontSize: number) => text.length * fontSize;

describe("Given the text to share a quote", () => {
  describe("When the quote has a book and a page", () => {
    it("Then it is quoted with author, title and page", () => {
      expect(buildQuoteShareText(quote)).toBe(
        "«Muchos años después.»\n\n— Gabriel García Márquez, Cien años de soledad · Pág. 9",
      );
    });
  });

  describe("When the quote has only a source", () => {
    it("Then the source is used", () => {
      expect(
        buildQuoteShareText({
          ...quote,
          book: undefined,
          page: undefined,
          source: "Una carta",
        }),
      ).toBe("«Muchos años después.»\n\n— Una carta");
    });
  });

  describe("When the quote has no origin at all", () => {
    it("Then only the quoted text is returned", () => {
      expect(
        buildQuoteShareText({ ...quote, book: undefined, page: undefined }),
      ).toBe("«Muchos años después.»");
    });
  });
});

describe("Given the line wrapping of the share image", () => {
  describe("When the text is longer than a line", () => {
    it("Then it breaks between words", () => {
      expect(wrapText("uno dos tres cuatro", 10, 1, measure)).toEqual([
        "uno dos",
        "tres",
        "cuatro",
      ]);
    });
  });

  describe("When the text has line breaks", () => {
    it("Then each paragraph starts on its own line", () => {
      expect(wrapText("uno\n\ndos", 100, 1, measure)).toEqual([
        "uno",
        "",
        "dos",
      ]);
    });
  });

  describe("When a word is longer than the line", () => {
    it("Then it stays whole on its own line", () => {
      expect(wrapText("a extraordinario b", 5, 1, measure)).toEqual([
        "a",
        "extraordinario",
        "b",
      ]);
    });
  });
});

describe("Given the font size of the share image", () => {
  const options = {
    text: "uno dos tres cuatro cinco",
    maxWidth: 100,
    lineHeight: 1,
    measure,
  };

  describe("When the text fits with the biggest size", () => {
    it("Then the biggest size is used", () => {
      const result = fitText({ ...options, maxHeight: 1000, sizes: [4, 2] });

      expect(result.fontSize).toBe(4);
    });
  });

  describe("When only a smaller size fits in the height", () => {
    it("Then it goes down until it fits", () => {
      const result = fitText({ ...options, maxHeight: 12, sizes: [8, 4, 2] });

      expect(result.fontSize).toBe(4);
    });
  });

  describe("When not even the smallest size fits", () => {
    it("Then the smallest one is used anyway", () => {
      const result = fitText({ ...options, maxHeight: 1, sizes: [8, 4, 2] });

      expect(result.fontSize).toBe(2);
    });
  });
});
