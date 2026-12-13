import { buildColophon } from "./colophon";

describe("Given the data printed at the foot of a back cover", () => {
  describe("When the book has all its data in Spanish", () => {
    it("Then it lists publisher, year and pages, without the language", () => {
      expect(
        buildColophon({
          publisher: "Arete",
          publishedYear: 2005,
          pageCount: 264,
          language: "es",
        }),
      ).toEqual(["Arete", "2005", "264 págs."]);
    });
  });

  describe("When the book is in another language", () => {
    it("Then the language is added with its name", () => {
      expect(buildColophon({ publisher: "Verbum", language: "en" })).toEqual([
        "Verbum",
        "Inglés",
      ]);
    });
  });

  describe("When some data is missing", () => {
    it("Then it is left out, never shown empty", () => {
      expect(buildColophon({ pageCount: 120 })).toEqual(["120 págs."]);
      expect(buildColophon({})).toEqual([]);
    });
  });
});
