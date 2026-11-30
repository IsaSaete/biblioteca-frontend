import { quoteSchema } from "./quoteSchema";

const values = { text: "Hola", page: "", pageEnd: "", source: "" };

const errorOn = (overrides: Partial<typeof values>, field: string) => {
  const result = quoteSchema.safeParse({ ...values, ...overrides });

  return result.success
    ? undefined
    : result.error.issues.find((issue) => issue.path.join(".") === field)
        ?.message;
};

describe("Given the quote form values", () => {
  describe("When there are two pages and the last is greater", () => {
    it("Then they are valid", () => {
      expect(
        quoteSchema.safeParse({ ...values, page: "35", pageEnd: "36" }).success,
      ).toBe(true);
    });
  });

  describe("When the last page comes without the first", () => {
    it("Then it asks for the page where the quote starts", () => {
      expect(errorOn({ pageEnd: "36" }, "pageEnd")).toBe(
        "Escribe también la página en la que empieza",
      );
    });
  });

  describe("When the last page is not greater than the first", () => {
    it.each(["35", "34"])("Then it is rejected with %s", (pageEnd) => {
      expect(errorOn({ page: "35", pageEnd }, "pageEnd")).toBe(
        "Tiene que ser mayor que la página de inicio",
      );
    });
  });

  describe("When the last page is not a number", () => {
    it("Then it is rejected", () => {
      expect(errorOn({ page: "35", pageEnd: "36-37" }, "pageEnd")).toBe(
        "Escribe un número de página válido",
      );
    });
  });
});
