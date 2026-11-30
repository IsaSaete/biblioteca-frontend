import type { Quote } from "../dto/Quote";
import { buildUpdateQuoteRequest } from "./buildUpdateQuoteRequest";

const quote: Quote = {
  id: "q1",
  ejemplarId: "ejemplar-1",
  text: "La guerra es la paz.",
  page: 9,
  createdAt: "2026-10-22T10:00:00.000Z",
  book: { id: "book-1", title: "1984", authors: ["George Orwell"] },
};

describe("Given the edit quote form values", () => {
  describe("When nothing changed", () => {
    it("Then there is nothing to send", () => {
      expect(
        buildUpdateQuoteRequest(quote, {
          text: " La guerra es la paz. ",
          page: "9",
          pageEnd: "",
          source: "",
        }),
      ).toBeUndefined();
    });
  });

  describe("When only the text changed", () => {
    it("Then only the trimmed text is sent", () => {
      expect(
        buildUpdateQuoteRequest(quote, {
          text: " Otra ",
          page: "9",
          pageEnd: "",
          source: "",
        }),
      ).toEqual({ text: "Otra" });
    });
  });

  describe("When the page is emptied", () => {
    it("Then the page is sent as null", () => {
      expect(
        buildUpdateQuoteRequest(quote, {
          text: "La guerra es la paz.",
          page: "",
          pageEnd: "",
          source: "",
        }),
      ).toEqual({ page: null });
    });
  });

  describe("When the quote had no page and none is written", () => {
    it("Then there is nothing to send", () => {
      expect(
        buildUpdateQuoteRequest(
          { ...quote, page: undefined },
          { text: "La guerra es la paz.", page: "", pageEnd: "", source: "" },
        ),
      ).toBeUndefined();
    });
  });

  describe("When a quote without a book changes its source", () => {
    const loose: Quote = {
      id: "q2",
      text: "Hola",
      source: "Paper",
      createdAt: "2026-10-22T10:00:00.000Z",
    };

    it("Then the new source is sent", () => {
      expect(
        buildUpdateQuoteRequest(loose, {
          text: "Hola",
          page: "",
          pageEnd: "",
          source: " Biblioteca ",
        }),
      ).toEqual({ source: "Biblioteca" });
    });

    it("Then emptying it sends null", () => {
      expect(
        buildUpdateQuoteRequest(loose, {
          text: "Hola",
          page: "",
          pageEnd: "",
          source: "",
        }),
      ).toEqual({ source: null });
    });
  });

  describe("When a quote with a book is edited", () => {
    it("Then the source is never sent", () => {
      expect(
        buildUpdateQuoteRequest(quote, {
          text: "La guerra es la paz.",
          page: "9",
          pageEnd: "",
          source: "Paper",
        }),
      ).toBeUndefined();
    });
  });
});

describe("Given the last page of an edited quote", () => {
  const values = {
    text: "La guerra es la paz.",
    page: "9",
    pageEnd: "",
    source: "",
  };

  describe("When it is added", () => {
    it("Then only the last page is sent", () => {
      expect(
        buildUpdateQuoteRequest(quote, { ...values, pageEnd: "10" }),
      ).toEqual({ pageEnd: 10 });
    });
  });

  describe("When it is emptied", () => {
    it("Then it is sent as null", () => {
      expect(
        buildUpdateQuoteRequest({ ...quote, pageEnd: 10 }, values),
      ).toEqual({ pageEnd: null });
    });
  });

  describe("When the page is emptied too", () => {
    it("Then only the page is sent, because the server removes both", () => {
      expect(
        buildUpdateQuoteRequest(
          { ...quote, pageEnd: 10 },
          { ...values, page: "", pageEnd: "" },
        ),
      ).toEqual({ page: null });
    });
  });
});
