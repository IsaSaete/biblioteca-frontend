import { packShelves } from "./packShelves";

describe("Given the books to place on shelves", () => {
  describe("When there are no books", () => {
    it("Then there are no shelves", () => {
      expect(packShelves([], 300)).toEqual([]);
    });
  });

  describe("When all the books fit in one shelf", () => {
    it("Then there is a single shelf", () => {
      expect(packShelves([40, 40, 40], 300)).toEqual([[0, 1, 2]]);
    });
  });

  describe("When the next book does not fit", () => {
    it("Then a new shelf starts, counting the gap between books", () => {
      // 100 + 3 + 100 = 203 cabe en 203; con 202 no.
      expect(packShelves([100, 100], 203)).toEqual([[0, 1]]);
      expect(packShelves([100, 100], 202)).toEqual([[0], [1]]);
    });
  });

  describe("When a book is wider than the shelf", () => {
    it("Then it still gets a shelf for itself", () => {
      expect(packShelves([500, 40], 300)).toEqual([[0], [1]]);
    });
  });

  describe("When there are many books", () => {
    it("Then every book is placed once and in order", () => {
      const widths = Array.from(
        { length: 25 },
        (_, index) => 26 + (index % 5) * 8,
      );

      const placed = packShelves(widths, 320).flat();

      expect(placed).toEqual(widths.map((_, index) => index));
    });
  });
});
