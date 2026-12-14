import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthorsLine from "./AuthorsLine";

describe("Given the authors line", () => {
  describe("When a book has three authors or fewer", () => {
    it("Then all of them are shown and there is nothing to expand", () => {
      render(<AuthorsLine authors={["Ana", "Luis", "Eva"]} />);

      expect(screen.getByText("Ana, Luis, Eva")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("When a book has four authors or more", () => {
    it("Then the first two are shown with the number of the rest", () => {
      render(<AuthorsLine authors={["Ana", "Luis", "Eva", "Pau"]} />);

      expect(screen.getByText(/Ana, Luis/)).toBeInTheDocument();
      expect(screen.queryByText(/Eva/)).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "y 2 más" })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    });

    it("Then the button shows them all and can collapse them again", async () => {
      const user = userEvent.setup();
      render(<AuthorsLine authors={["Ana", "Luis", "Eva", "Pau"]} />);

      await user.click(screen.getByRole("button", { name: "y 2 más" }));

      expect(screen.getByText(/Ana, Luis, Eva, Pau/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "ver menos" })).toHaveAttribute(
        "aria-expanded",
        "true",
      );

      await user.click(screen.getByRole("button", { name: "ver menos" }));

      expect(screen.queryByText(/Pau/)).not.toBeInTheDocument();
    });
  });
});
