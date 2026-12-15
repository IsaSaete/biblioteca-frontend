import { mergePendingTag } from "./mergePendingTag";

describe("Given the text left in the tag input when saving", () => {
  describe("When there is text that was not added", () => {
    it("Then it is added as one more tag, trimmed", () => {
      expect(mergePendingTag(["poesía"], "  ensayo ")).toEqual([
        "poesía",
        "ensayo",
      ]);
    });
  });

  describe("When the input is empty or only spaces", () => {
    it("Then the tags stay as they were", () => {
      expect(mergePendingTag(["poesía"], "")).toEqual(["poesía"]);
      expect(mergePendingTag(["poesía"], "   ")).toEqual(["poesía"]);
    });
  });

  describe("When the tag is already there, ignoring case", () => {
    it("Then it is not repeated", () => {
      expect(mergePendingTag(["Poesía"], "poesía")).toEqual(["Poesía"]);
    });
  });

  describe("When the book already has the maximum number of tags", () => {
    it("Then the tags stay as they were", () => {
      const full = ["a", "b", "c", "d", "e"];

      expect(mergePendingTag(full, "f")).toBe(full);
    });
  });
});
