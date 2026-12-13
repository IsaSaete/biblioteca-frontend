import {
  contrastRatio,
  fallbackSpineIndex,
  hashString,
  isHexColor,
  SPINE_TEXT_DARK,
  SPINE_TEXT_LIGHT,
  spineTextColor,
} from "./spineColors";

describe("Given the color of a spine", () => {
  describe("When the background is dark", () => {
    it("Then the text is light", () => {
      expect(spineTextColor("#1F2A44")).toBe(SPINE_TEXT_LIGHT);
    });
  });

  describe("When the background is light", () => {
    it("Then the text is dark", () => {
      expect(spineTextColor("#D8BB98")).toBe(SPINE_TEXT_DARK);
    });
  });

  describe("When the text is chosen for any mid-tone", () => {
    it("Then it always reaches at least the contrast of large text (3:1)", () => {
      const midTones = ["#C6886B", "#919F7A", "#8A4526", "#5B7F95", "#B5A442"];

      midTones.forEach((color) => {
        expect(contrastRatio(color, spineTextColor(color))).toBeGreaterThan(3);
      });
    });
  });
});

describe("Given a value that may be a color", () => {
  describe("When it is a six-digit hex color", () => {
    it("Then it is valid", () => {
      expect(isHexColor("#aa5936")).toBe(true);
    });
  });

  describe("When it is missing or malformed", () => {
    it("Then it is not valid", () => {
      expect(isHexColor(undefined)).toBe(false);
      expect(isHexColor("aa5936")).toBe(false);
      expect(isHexColor("#abc")).toBe(false);
      expect(isHexColor("red")).toBe(false);
    });
  });
});

describe("Given the fallback color of a book without spine color", () => {
  describe("When the same seed is asked twice", () => {
    it("Then it is always the same one", () => {
      expect(fallbackSpineIndex("book-1")).toBe(fallbackSpineIndex("book-1"));
      expect(hashString("book-1")).toBe(hashString("book-1"));
    });
  });

  describe("When many seeds are asked", () => {
    it("Then it is always a palette spine from 1 to 6, and they are spread", () => {
      const indexes = Array.from({ length: 60 }, (_, index) =>
        fallbackSpineIndex(`book-${index}`),
      );

      expect(indexes.every((index) => index >= 1 && index <= 6)).toBe(true);
      expect(new Set(indexes).size).toBeGreaterThan(3);
    });
  });
});
