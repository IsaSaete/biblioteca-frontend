import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import ChangeableAvatar from "./ChangeableAvatar";

const loadAvatarSource = vi.fn();
const close = vi.fn();

vi.mock("../../utils/avatarImage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../utils/avatarImage")>()),
  loadAvatarSource: (...args: unknown[]) => loadAvatarSource(...args),
}));

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [
  {
    path: "/profile",
    element: <ChangeableAvatar name="Isa García" avatarUrl={null} size={104} />,
  },
];

describe("Given the photo with a camera button in Profile", () => {
  beforeEach(() => {
    loadAvatarSource.mockReset();
    close.mockReset();
    document.cookie = "csrfToken=csrf-123";
    server.use(
      http.get(`${baseUrl}/auth/me`, () =>
        HttpResponse.json({
          user: { id: "1", name: "Isa García", email: "i@e.com" },
        }),
      ),
    );
  });

  describe("When the user presses the camera button", () => {
    it("Then the file picker opens, without leaving the screen", async () => {
      const openPicker = vi.spyOn(HTMLInputElement.prototype, "click");
      const { user } = renderRoutes(routes, ["/profile"]);

      await user.click(screen.getByRole("button", { name: "Cambiar foto" }));

      expect(openPicker).toHaveBeenCalledTimes(1);
      openPicker.mockRestore();
    });
  });

  describe("When the user chooses a photo", () => {
    it("Then the framing dialog opens, and cancelling releases the image", async () => {
      loadAvatarSource.mockResolvedValue({
        image: { close },
        width: 400,
        height: 200,
      });
      const { user } = renderRoutes(routes, ["/profile"]);
      const input =
        document.querySelector<HTMLInputElement>('input[type="file"]');
      if (!input) throw new Error("File input not found");

      await user.upload(
        input,
        new File(["foto"], "yo.png", { type: "image/png" }),
      );

      expect(
        await screen.findByRole("heading", { name: "Encuadra tu foto" }),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(close).toHaveBeenCalledTimes(1);
    });
  });

  describe("When the chosen file cannot be read", () => {
    it("Then an error is shown under the photo", async () => {
      loadAvatarSource.mockRejectedValue(new Error("no"));
      const { user } = renderRoutes(routes, ["/profile"]);
      const input =
        document.querySelector<HTMLInputElement>('input[type="file"]');
      if (!input) throw new Error("File input not found");

      await user.upload(
        input,
        new File(["x"], "roto.png", { type: "image/png" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "No se pudo leer la foto",
      );
    });
  });
});
