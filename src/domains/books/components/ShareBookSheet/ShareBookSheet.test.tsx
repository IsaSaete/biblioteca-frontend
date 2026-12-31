import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ShareBookSheet from "./ShareBookSheet";

const renderBookImage = vi.fn();

vi.mock("../../utils/renderBookImage", () => ({
  renderBookImage: (...args: unknown[]) => renderBookImage(...args),
}));

const renderSheet = () =>
  render(
    <ShareBookSheet
      title="Solaris"
      authors={["Stanisław Lem"]}
      open
      onClose={() => undefined}
    />,
  );

describe("Given the sheet to share a book", () => {
  beforeEach(() => {
    renderBookImage.mockReset();
    renderBookImage.mockResolvedValue(new Blob(["png"], { type: "image/png" }));
  });

  describe("When it opens", () => {
    it("Then it shows the preview of the book image", async () => {
      renderSheet();

      expect(
        await screen.findByRole("img", {
          name: "Vista previa de la imagen del libro",
        }),
      ).toBeInTheDocument();
      expect(renderBookImage).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Solaris",
          authors: ["Stanisław Lem"],
        }),
        expect.anything(),
        "square",
      );
    });
  });

  describe("When the user shares the text and there is no share menu", () => {
    it("Then the title and the author are copied", async () => {
      const user = userEvent.setup();
      renderSheet();
      await screen.findByRole("img");
      const writeText = vi
        .spyOn(navigator.clipboard, "writeText")
        .mockResolvedValue();

      await user.click(screen.getByRole("button", { name: "Compartir texto" }));

      expect(writeText).toHaveBeenCalledWith("«Solaris», de Stanisław Lem");
      expect(await screen.findByText("Libro copiado.")).toBeInTheDocument();
    });
  });
});
