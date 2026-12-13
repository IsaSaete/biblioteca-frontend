import {
  SPINE_MAX_WIDTH,
  SPINE_MIN_WIDTH,
  spineHeight,
  spineWidth,
} from "./spineGeometry";

describe("Given the width of a spine", () => {
  describe("When the book has few pages", () => {
    it("Then it is never thinner than the minimum", () => {
      expect(spineWidth(20)).toBe(SPINE_MIN_WIDTH);
    });
  });

  describe("When the book has many pages", () => {
    it("Then it is never thicker than the maximum", () => {
      expect(spineWidth(2000)).toBe(SPINE_MAX_WIDTH);
    });
  });

  describe("When the book has a normal number of pages", () => {
    it("Then it grows with them", () => {
      expect(spineWidth(320)).toBe(40);
      expect(spineWidth(400)).toBeGreaterThan(spineWidth(320));
    });
  });

  describe("When the page count is unknown", () => {
    it("Then it uses an average book", () => {
      expect(spineWidth(undefined)).toBe(spineWidth(300));
    });
  });
});

describe("Given the height of a spine", () => {
  const seed = "Dune";

  describe("When the format changes", () => {
    it("Then a pocket book is shorter and a hardcover taller than a paperback", () => {
      const paperback = spineHeight({
        pageCount: 300,
        format: "paperback",
        seed,
      });

      expect(spineHeight({ pageCount: 300, format: "pocket", seed })).toBe(
        paperback - 22,
      );
      expect(spineHeight({ pageCount: 300, format: "hardcover", seed })).toBe(
        paperback + 14,
      );
    });
  });

  describe("When the same book is measured twice", () => {
    it("Then it is always the same height", () => {
      expect(spineHeight({ pageCount: 410, seed })).toBe(
        spineHeight({ pageCount: 410, seed }),
      );
    });
  });

  describe("When there are many different books", () => {
    it("Then they do not all have the same height, and none exceeds the shelf", () => {
      const heights = Array.from({ length: 40 }, (_, index) =>
        spineHeight({
          pageCount: 100 + index * 40,
          format: "hardcover",
          seed: `Libro ${index}`,
        }),
      );

      expect(new Set(heights).size).toBeGreaterThan(5);
      expect(Math.max(...heights)).toBeLessThanOrEqual(248);
    });
  });
});
