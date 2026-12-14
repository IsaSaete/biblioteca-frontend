import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StatusSelector from "./StatusSelector";

describe("Given the status selector", () => {
  describe("When the book has an offered status", () => {
    it("Then the three statuses are on view and the current one is checked", () => {
      render(<StatusSelector status="reading" onChange={() => undefined} />);

      expect(screen.getAllByRole("radio")).toHaveLength(3);
      expect(screen.getByRole("radio", { name: "Leyendo" })).toBeChecked();
    });

    it("Then choosing another one reports it", async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<StatusSelector status="reading" onChange={onChange} />);

      await user.click(screen.getByRole("radio", { name: "Leído" }));

      expect(onChange).toHaveBeenCalledWith("read");
    });
  });

  describe("When the book has a status that is not offered", () => {
    it("Then it is shown as one more option so the data is not hidden", () => {
      render(<StatusSelector status="abandoned" onChange={() => undefined} />);

      expect(screen.getAllByRole("radio")).toHaveLength(4);
      expect(screen.getByRole("radio", { name: "Abandonado" })).toBeChecked();
    });
  });
});
