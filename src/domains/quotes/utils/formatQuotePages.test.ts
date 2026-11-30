import { formatQuotePages } from "./formatQuotePages";

describe("Given the pages of a quote", () => {
  describe("When it has no page", () => {
    it("Then there is nothing to show", () => {
      expect(formatQuotePages({})).toBeUndefined();
    });
  });

  describe("When it has only one page", () => {
    it("Then it shows Pág. followed by the page", () => {
      expect(formatQuotePages({ page: 35 })).toBe("Pág. 35");
    });
  });

  describe("When it continues on the next page", () => {
    it("Then it shows Págs. with both pages separated by a hyphen", () => {
      expect(formatQuotePages({ page: 35, pageEnd: 36 })).toBe("Págs. 35-36");
    });
  });
});
