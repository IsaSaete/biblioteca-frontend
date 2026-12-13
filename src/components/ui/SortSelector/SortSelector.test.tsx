import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import theme from "../../../theme/theme";
import SortSelector from "./SortSelector";

const options = [
  { value: "recent", label: "Fecha: más recientes primero" },
  { value: "alpha", label: "Título: de la A a la Z" },
] as const;

const renderSelector = (value: "recent" | "alpha", onChange = vi.fn()) => {
  render(
    <ThemeProvider theme={theme}>
      <SortSelector
        options={[...options]}
        value={value}
        defaultValue="recent"
        onChange={onChange}
      />
    </ThemeProvider>,
  );

  return { onChange, user: userEvent.setup() };
};

describe("Given the sort button of a list", () => {
  describe("When the list has its default order", () => {
    it("Then it is only an icon, named after the current order, with no dot", () => {
      renderSelector("recent");

      const button = screen.getByRole("button", {
        name: "Ordenar por: Fecha: más recientes primero",
      });
      expect(button).toHaveTextContent("");
      expect(button).toHaveAttribute(
        "title",
        "Ordenar por: Fecha: más recientes primero",
      );
      expect(screen.queryByTestId("toolbar-dot")).not.toBeInTheDocument();
    });
  });

  describe("When the list has another order", () => {
    it("Then a dot warns that it is changed and the name says which order", () => {
      renderSelector("alpha");

      expect(
        screen.getByRole("button", {
          name: "Ordenar por: Título: de la A a la Z",
        }),
      ).toBeInTheDocument();
      expect(screen.getByTestId("toolbar-dot")).toBeInTheDocument();
    });
  });

  describe("When the user opens it and chooses an order", () => {
    it("Then the new order is reported and the options close", async () => {
      const { user, onChange } = renderSelector("recent");

      await user.click(screen.getByRole("button", { name: /^Ordenar por/ }));
      await user.click(
        await screen.findByRole("radio", { name: "Título: de la A a la Z" }),
      );

      expect(onChange).toHaveBeenCalledWith("alpha");
    });
  });
});
