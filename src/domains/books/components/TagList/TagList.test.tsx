import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TagList from "./TagList";

describe("Given the tag list", () => {
  describe("When a book has three tags or fewer", () => {
    it("Then all of them are listed and there is nothing to expand", () => {
      render(<TagList tags={["clásicos", "regalos", "viajes"]} />);

      const list = screen.getByRole("list", { name: "Etiquetas" });

      expect(within(list).getAllByRole("listitem")).toHaveLength(3);
      expect(screen.getByText("Clásicos")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("When a book has more than three tags", () => {
    it("Then three are shown and the button shows the rest", async () => {
      const user = userEvent.setup();
      render(<TagList tags={["a", "b", "c", "d", "e"]} />);

      expect(screen.queryByText("D")).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "+2 más" }));

      expect(screen.getByText("D")).toBeInTheDocument();
      expect(screen.getByText("E")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Ver menos" })).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    });
  });
});
