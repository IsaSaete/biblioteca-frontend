import { getRecentActivity } from "./formatRecentActivity";

describe("Given the recent activity of Profile", () => {
  describe("When books and quotes were added", () => {
    it("Then it lists both, each with its amount and its noun", () => {
      expect(getRecentActivity(8, 12)).toEqual([
        { amount: "+8", noun: "libros" },
        { amount: "+12", noun: "citas" },
      ]);
    });
  });

  describe("When only one book and one quote were added", () => {
    it("Then it uses the singular", () => {
      expect(getRecentActivity(1, 1)).toEqual([
        { amount: "+1", noun: "libro" },
        { amount: "+1", noun: "cita" },
      ]);
    });
  });

  describe("When only one of them was added", () => {
    it("Then it leaves the other out instead of showing a zero", () => {
      expect(getRecentActivity(3, 0)).toEqual([
        { amount: "+3", noun: "libros" },
      ]);
      expect(getRecentActivity(0, 2)).toEqual([
        { amount: "+2", noun: "citas" },
      ]);
    });
  });

  describe("When nothing was added", () => {
    it("Then there is nothing to show", () => {
      expect(getRecentActivity(0, 0)).toEqual([]);
    });
  });
});
