import { formatRecentActivity } from "./formatRecentActivity";

describe("Given the recent activity line of Profile", () => {
  describe("When books and quotes were added", () => {
    it("Then it lists both after «Últimos 30 días»", () => {
      expect(formatRecentActivity(8, 12)).toBe(
        "Últimos 30 días · +8 libros · +12 citas",
      );
    });
  });

  describe("When only one book and one quote were added", () => {
    it("Then it uses the singular", () => {
      expect(formatRecentActivity(1, 1)).toBe(
        "Últimos 30 días · +1 libro · +1 cita",
      );
    });
  });

  describe("When only one of them was added", () => {
    it("Then it leaves the other out instead of showing a zero", () => {
      expect(formatRecentActivity(3, 0)).toBe("Últimos 30 días · +3 libros");
      expect(formatRecentActivity(0, 2)).toBe("Últimos 30 días · +2 citas");
    });
  });

  describe("When nothing was added", () => {
    it("Then there is no line", () => {
      expect(formatRecentActivity(0, 0)).toBeUndefined();
    });
  });
});
