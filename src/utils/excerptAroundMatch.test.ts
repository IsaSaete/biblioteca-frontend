import { excerptAroundMatch } from "./excerptAroundMatch";

const filler = "palabra ".repeat(30);

describe("Given the excerpt of a quote around what was searched", () => {
  describe("When the match is already in the visible part", () => {
    it("Then the text is returned as it is", () => {
      const text = `El amor llegó. ${filler}`;

      expect(excerptAroundMatch(text, "amor", 120)).toBe(text);
    });
  });

  describe("When nothing is searched or nothing matches", () => {
    it("Then the text is returned as it is", () => {
      const text = `${filler}fin`;

      expect(excerptAroundMatch(text, "", 120)).toBe(text);
      expect(excerptAroundMatch(text, "zzz", 120)).toBe(text);
    });
  });

  describe("When the match is beyond the visible part", () => {
    it("Then it starts a few words before it, with an ellipsis, cutting between words", () => {
      const text = `${filler}y entonces el amor llegó sin avisar.`;

      const excerpt = excerptAroundMatch(text, "amor", 120);

      expect(excerpt.startsWith("… ")).toBe(true);
      expect(excerpt).toContain("el amor llegó sin avisar.");
      expect(excerpt.length).toBeLessThan(text.length);
      // Corta entre palabras: la primera es entera.
      expect(
        excerpt.slice(2).startsWith("palabra") ||
          excerpt.slice(2).startsWith("y "),
      ).toBe(true);
    });
  });

  describe("When the match is beyond the visible part but there are no spaces to cut at", () => {
    it("Then it still shows the match", () => {
      const text = `${"a".repeat(200)} amor`;

      expect(excerptAroundMatch(text, "amor", 120)).toContain("amor");
    });
  });
});
