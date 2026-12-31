import { bookCoverFallback } from "./bookCoverFallback";

describe("Given the colours of a drawn cover to share", () => {
  describe("When the book has its own colour", () => {
    it("Then the cover uses it", () => {
      expect(bookCoverFallback("#123456", "Solaris").background).toBe(
        "#123456",
      );
    });
  });

  describe("When the book has no colour", () => {
    it("Then the same title always gets the same real colour", () => {
      const colors = bookCoverFallback(undefined, "Solaris");

      expect(colors.background).toMatch(/^#/);
      expect(colors).toEqual(bookCoverFallback(undefined, "Solaris"));
    });
  });
});
