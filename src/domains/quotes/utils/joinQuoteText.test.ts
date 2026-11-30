import { joinQuoteText } from "./joinQuoteText";

describe("Given the text of a quote that continues in another photo", () => {
  describe("When the first part ends in a complete sentence", () => {
    it("Then both parts are joined with a space", () => {
      expect(joinQuoteText("Muchos años después.", "Frente al pelotón")).toBe(
        "Muchos años después. Frente al pelotón",
      );
    });
  });

  describe("When the first part ends in a word cut with a hyphen", () => {
    it("Then the word is rebuilt without the hyphen", () => {
      expect(joinQuoteText("la conti-", "nuación del texto")).toBe(
        "la continuación del texto",
      );
    });
  });

  describe("When the first part ends in a hyphen but the next one starts with a capital", () => {
    it("Then the hyphen is kept and a space is added", () => {
      expect(joinQuoteText("Ni más ni menos -", "Dijo")).toBe(
        "Ni más ni menos - Dijo",
      );
      expect(joinQuoteText("Madrid-", "Barcelona")).toBe("Madrid- Barcelona");
    });
  });

  describe("When one of the parts is empty", () => {
    it("Then the other is returned trimmed", () => {
      expect(joinQuoteText("", " Hola ")).toBe("Hola");
      expect(joinQuoteText(" Hola ", "")).toBe("Hola");
    });
  });
});
