import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Quote } from "../../dto/Quote";
import ShareQuoteSheet from "./ShareQuoteSheet";

const renderQuoteImage = vi.fn();

vi.mock("../../utils/renderQuoteImage", () => ({
  renderQuoteImage: (...args: unknown[]) => renderQuoteImage(...args),
}));

const downloadBlob = vi.fn();

vi.mock("../../../profile/utils/downloadBlob", () => ({
  downloadBlob: (...args: unknown[]) => downloadBlob(...args),
}));

const quote: Quote = {
  id: "q1",
  text: "Muchos años después.",
  createdAt: "2026-11-21T10:00:00.000Z",
  source: "Una carta",
};

const renderSheet = () =>
  render(<ShareQuoteSheet quote={quote} open onClose={() => undefined} />);

describe("Given the sheet to share a quote", () => {
  beforeEach(() => {
    renderQuoteImage.mockReset();
    downloadBlob.mockReset();
    renderQuoteImage.mockResolvedValue(
      new Blob(["png"], { type: "image/png" }),
    );
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, "share");
    Reflect.deleteProperty(navigator, "canShare");
  });

  describe("When it opens", () => {
    it("Then it shows the preview of the image in the first style", async () => {
      renderSheet();

      expect(
        await screen.findByRole("img", {
          name: "Vista previa de la imagen de la cita",
        }),
      ).toBeInTheDocument();
      expect(renderQuoteImage).toHaveBeenCalledWith(
        quote,
        expect.objectContaining({ background: expect.any(String) }),
        "square",
      );
    });
  });

  describe("When the user changes the style and the format", () => {
    it("Then the image is drawn again with them", async () => {
      const user = userEvent.setup();
      renderSheet();
      await screen.findByRole("img");

      await user.click(screen.getByRole("button", { name: "Vertical" }));
      await user.click(screen.getByRole("button", { name: "Noche" }));

      await waitFor(() =>
        expect(renderQuoteImage).toHaveBeenLastCalledWith(
          quote,
          expect.anything(),
          "story",
        ),
      );
    });
  });

  describe("When the device cannot share files", () => {
    it("Then the image is saved on the device", async () => {
      const user = userEvent.setup();
      renderSheet();
      await screen.findByRole("img");

      await user.click(
        screen.getByRole("button", { name: "Compartir imagen" }),
      );

      expect(downloadBlob).toHaveBeenCalledWith(expect.any(Blob), "cita.png");
      expect(
        await screen.findByText("Imagen guardada en tu dispositivo."),
      ).toBeInTheDocument();
    });
  });

  describe("When the device can share files", () => {
    it("Then the system share menu is used with the image", async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, "canShare", {
        value: () => true,
        configurable: true,
      });
      Object.defineProperty(navigator, "share", {
        value: share,
        configurable: true,
      });
      const user = userEvent.setup();
      renderSheet();
      await screen.findByRole("img");

      await user.click(
        screen.getByRole("button", { name: "Compartir imagen" }),
      );

      expect(share).toHaveBeenCalledWith({ files: [expect.any(File)] });
      expect(downloadBlob).not.toHaveBeenCalled();
    });
  });

  describe("When the user shares the text and there is no share menu", () => {
    it("Then it is copied and a notice is shown", async () => {
      const user = userEvent.setup();
      renderSheet();
      await screen.findByRole("img");
      const writeText = vi
        .spyOn(navigator.clipboard, "writeText")
        .mockResolvedValue();

      await user.click(screen.getByRole("button", { name: "Compartir texto" }));

      expect(writeText).toHaveBeenCalledWith(
        "«Muchos años después.»\n\n— Una carta",
      );
      expect(await screen.findByText("Cita copiada.")).toBeInTheDocument();
    });
  });

  describe("When copying the text fails", () => {
    it("Then it says it could not be copied", async () => {
      const user = userEvent.setup();
      renderSheet();
      await screen.findByRole("img");
      vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
        new Error("denied"),
      );

      await user.click(screen.getByRole("button", { name: "Compartir texto" }));

      expect(
        await screen.findByText("No se pudo copiar la cita."),
      ).toBeInTheDocument();
    });
  });

  describe("When the image cannot be drawn", () => {
    it("Then it says so and the image cannot be shared", async () => {
      renderQuoteImage.mockRejectedValue(new Error("no canvas"));

      renderSheet();

      expect(
        await screen.findByText("No se pudo preparar la imagen."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Compartir imagen" }),
      ).toBeDisabled();
    });
  });
});
