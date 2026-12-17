import { highlightMatches } from "./highlightMatches";

describe("Given the segments of a text for a search", () => {
  describe("When nothing is searched", () => {
    it("Then the text comes whole and unmarked", () => {
      expect(highlightMatches("El amor", "")).toEqual([
        { text: "El amor", match: false },
      ]);
    });
  });

  describe("When a word is searched ignoring case and accents", () => {
    it("Then it is marked keeping the original text", () => {
      expect(highlightMatches("Qué Corazón tan grande", "corazon")).toEqual([
        { text: "Qué ", match: false },
        { text: "Corazón", match: true },
        { text: " tan grande", match: false },
      ]);
    });
  });

  describe("When the word is only the beginning of another", () => {
    it("Then the beginning is marked, as the server matches word prefixes", () => {
      expect(highlightMatches("los amores perdidos", "amor")).toEqual([
        { text: "los ", match: false },
        { text: "amor", match: true },
        { text: "es perdidos", match: false },
      ]);
    });
  });

  describe("When the word is in the middle of another", () => {
    it("Then it is not marked", () => {
      expect(highlightMatches("el glamour", "amor")).toEqual([
        { text: "el glamour", match: false },
      ]);
    });
  });

  describe("When several words are searched", () => {
    it("Then each one is marked wherever it appears", () => {
      expect(
        highlightMatches("amor y guerra, guerra y amor", "guerra amor"),
      ).toEqual([
        { text: "amor", match: true },
        { text: " y ", match: false },
        { text: "guerra", match: true },
        { text: ", ", match: false },
        { text: "guerra", match: true },
        { text: " y ", match: false },
        { text: "amor", match: true },
      ]);
    });
  });

  describe("When the word does not appear", () => {
    it("Then nothing is marked", () => {
      expect(highlightMatches("La paz", "guerra")).toEqual([
        { text: "La paz", match: false },
      ]);
    });
  });
});
