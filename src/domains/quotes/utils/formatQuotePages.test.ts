import { formatQuotePages } from "./formatQuotePages";

describe("Given the pages of a quote", () => {
  describe("When it has no page", () => {
    it("Then there is nothing to show", () => {
      expect(formatQuotePages({})).toBeUndefined();
    });
  });

  describe("When it has only one page", () => {
    it("Then it shows p. followed by the page", () => {
      expect(formatQuotePages({ page: 35 })).toBe("p. 35");
    });
  });

  describe("When it continues on the next page", () => {
    it("Then it shows pp. with both pages separated by a hyphen", () => {
      expect(formatQuotePages({ page: 35, pageEnd: 36 })).toBe("pp. 35-36");
    });
  });
});
