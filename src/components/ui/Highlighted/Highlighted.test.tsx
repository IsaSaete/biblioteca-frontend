import { render, screen } from "@testing-library/react";
import Highlighted from "./Highlighted";

describe("Given a text with the searched words marked", () => {
  describe("When there is a search", () => {
    it("Then the matches are in a mark element and the rest is plain text", () => {
      const { container } = render(
        <p>
          <Highlighted text="Qué Corazón tan grande" query="corazon" />
        </p>,
      );

      expect(screen.getByText("Corazón").tagName).toBe("MARK");
      expect(container).toHaveTextContent("Qué Corazón tan grande");
    });
  });

  describe("When there is no search", () => {
    it("Then the text is shown as it is, without marks", () => {
      const { container } = render(
        <p>
          <Highlighted text="Qué Corazón" />
        </p>,
      );

      expect(container.querySelector("mark")).not.toBeInTheDocument();
      expect(container).toHaveTextContent("Qué Corazón");
    });
  });
});
