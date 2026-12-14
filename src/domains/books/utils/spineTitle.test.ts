import { layoutSpineTitle, shortTitle } from "./spineTitle";

// Cada carácter mide lo mismo: lo bastante real para decidir qué cabe.
const measure = (text: string, fontSize: number) =>
  text.length * fontSize * 0.6;

describe("Given the title written on a spine", () => {
  describe("When the title has a subtitle", () => {
    it("Then only the main title is used", () => {
      expect(shortTitle("Electroshock: Edición integral")).toBe("Electroshock");
      expect(shortTitle("Loops. Una historia de la música electrónica")).toBe(
        "Loops",
      );
      expect(shortTitle("Federico García Lorca - Poema del Cante Jondo")).toBe(
        "Federico García Lorca",
      );
    });
  });

  describe("When the title has a parenthesis", () => {
    it("Then it is left out", () => {
      expect(shortTitle("Don Quijote (Edición escolar)")).toBe("Don Quijote");
    });
  });

  describe("When the part before the separator is too short to be a title", () => {
    it("Then the whole title is kept", () => {
      expect(shortTitle("It: una novela")).toBe("It: una novela");
    });
  });
});

describe("Given the layout of a title on a spine", () => {
  describe("When the title fits in the usual height", () => {
    it("Then it is one line at the normal size and the book does not grow", () => {
      const layout = layoutSpineTitle({
        title: "Mamotreto",
        width: 40,
        height: 212,
        measure,
      });

      expect(layout).toEqual({
        lines: ["Mamotreto"],
        fontSize: 12.5,
        height: 212,
        isTruncated: false,
      });
    });
  });

  describe("When the title is long", () => {
    it("Then the book grows before the letters shrink", () => {
      const layout = layoutSpineTitle({
        title: "El pensamiento musical",
        width: 28,
        height: 150,
        measure,
      });

      expect(layout.height).toBeGreaterThan(150);
      expect(layout.fontSize).toBe(12.5);
      expect(layout.isTruncated).toBe(false);
    });
  });

  describe("When even the tallest book is not enough", () => {
    it("Then the letters shrink, and never below the readable minimum", () => {
      const layout = layoutSpineTitle({
        title: "Una historia larguísima de las cosas",
        width: 30,
        height: 212,
        measure,
      });

      expect(layout.height).toBe(248);
      expect(layout.fontSize).toBeLessThan(12.5);
      expect(layout.fontSize).toBeGreaterThanOrEqual(10);
    });
  });

  describe("When shrinking is not enough and the spine is wide", () => {
    it("Then it is split into two balanced lines", () => {
      const layout = layoutSpineTitle({
        title: "Crónica de una muerte anunciada por el pueblo",
        width: 50,
        height: 212,
        measure,
      });

      expect(layout.lines).toHaveLength(2);
      expect(layout.isTruncated).toBe(false);
    });
  });

  describe("When nothing fits and the spine is thin", () => {
    it("Then it is cut, as a last resort", () => {
      const layout = layoutSpineTitle({
        title:
          "Crónica de una muerte anunciada por todos los vecinos del pueblo",
        width: 28,
        height: 212,
        measure,
      });

      expect(layout).toMatchObject({
        lines: [expect.any(String)],
        fontSize: 10,
        isTruncated: true,
      });
    });
  });
});
