import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import EditProfilePage from "../../pages/EditProfilePage/EditProfilePage";

const loadAvatarSource = vi.fn();
const cropToAvatarJpeg = vi.fn();
const close = vi.fn();

vi.mock("../../utils/avatarImage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../utils/avatarImage")>()),
  loadAvatarSource: (...args: unknown[]) => loadAvatarSource(...args),
  cropToAvatarJpeg: (...args: unknown[]) => cropToAvatarJpeg(...args),
}));

// Una imagen de 400×200: no hace falta que sea de verdad, solo sus medidas.
const mockSource = () =>
  loadAvatarSource.mockResolvedValue({
    image: { close },
    width: 400,
    height: 200,
  });

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [{ path: "/profile/edit", element: <EditProfilePage /> }];

const user = {
  id: "user-1",
  name: "Isa",
  email: "isa@example.com",
  onboardingCompleted: true,
};

const mockSession = (avatarUrl: string | null = null) =>
  server.use(
    http.get(`${baseUrl}/auth/me`, () =>
      HttpResponse.json({ user: { ...user, avatarUrl } }),
    ),
  );

const choosePhoto = async () => {
  const rendered = renderRoutes(routes, ["/profile/edit"]);
  await screen.findByRole("button", { name: "Cambiar foto" });
  // Un selector de archivos no tiene rol ni etiqueta: lo abre el botón.
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("File input not found");
  await rendered.user.upload(
    input,
    new File(["foto"], "yo.png", { type: "image/png" }),
  );

  return rendered.user;
};

const savePhoto = async (typist: Awaited<ReturnType<typeof choosePhoto>>) =>
  typist.click(await screen.findByRole("button", { name: "Guardar foto" }));

describe("Given the photo of the edit profile screen", () => {
  beforeEach(() => {
    loadAvatarSource.mockReset();
    cropToAvatarJpeg.mockReset();
    close.mockReset();
    document.cookie = "csrfToken=csrf-123";
  });

  describe("When the user presses Change photo", () => {
    it("Then the file picker opens and the button is a real button", async () => {
      mockSession();
      const openPicker = vi.spyOn(HTMLInputElement.prototype, "click");
      const { user: typist } = renderRoutes(routes, ["/profile/edit"]);
      const button = await screen.findByRole("button", {
        name: "Cambiar foto",
      });

      await typist.click(button);

      expect(button.tagName).toBe("BUTTON");
      expect(openPicker).toHaveBeenCalledTimes(1);
      openPicker.mockRestore();
    });
  });

  describe("When the account has no photo", () => {
    it("Then it offers to change it but not to remove it", async () => {
      mockSession();

      renderRoutes(routes, ["/profile/edit"]);

      expect(
        await screen.findByRole("button", { name: "Cambiar foto" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Quitar foto" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user chooses a photo", () => {
    it("Then the framing dialog opens and nothing is sent until they save", async () => {
      mockSession();
      mockSource();
      let requests = 0;
      server.use(
        http.put(`${baseUrl}/auth/me/avatar`, () => {
          requests += 1;
          return HttpResponse.json({ user });
        }),
      );

      await choosePhoto();

      expect(
        await screen.findByRole("heading", { name: "Encuadra tu foto" }),
      ).toBeInTheDocument();
      expect(requests).toBe(0);
    });
  });

  describe("When the user cancels the framing", () => {
    it("Then the dialog closes, the image is released and nothing is sent", async () => {
      mockSession();
      mockSource();
      const typist = await choosePhoto();

      await typist.click(
        await screen.findByRole("button", { name: "Cancelar" }),
      );

      expect(
        screen.queryByRole("heading", { name: "Encuadra tu foto" }),
      ).not.toBeInTheDocument();
      expect(close).toHaveBeenCalledTimes(1);
      expect(cropToAvatarJpeg).not.toHaveBeenCalled();
    });
  });

  describe("When the user frames and saves the photo", () => {
    it("Then the chosen crop is cut, the JPEG is sent with the CSRF token and removing it is offered", async () => {
      mockSession();
      mockSource();
      cropToAvatarJpeg.mockResolvedValue(
        new Blob(["jpeg"], { type: "image/jpeg" }),
      );
      let contentType: string | null = null;
      let header: string | null = null;
      let size = 0;
      server.use(
        http.put(`${baseUrl}/auth/me/avatar`, async ({ request }) => {
          contentType = request.headers.get("Content-Type");
          header = request.headers.get("X-CSRF-Token");
          size = (await request.arrayBuffer()).byteLength;
          return HttpResponse.json({
            user: { ...user, avatarUrl: "/api/auth/me/avatar?v=1" },
          });
        }),
      );

      const typist = await choosePhoto();
      const framing = await screen.findByRole("group", {
        name: "Encuadre de la foto",
      });
      framing.focus();
      await typist.keyboard("{ArrowRight}");
      await savePhoto(typist);

      expect(
        await screen.findByRole("button", { name: "Quitar foto" }),
      ).toBeInTheDocument();
      expect(cropToAvatarJpeg).toHaveBeenCalledWith(
        expect.objectContaining({ width: 400, height: 200 }),
        {
          crop: { x: 110, y: 0, size: 200 },
          turns: 0,
          background: expect.any(String),
        },
      );
      expect(close).toHaveBeenCalledTimes(1);
      expect(contentType).toBe("image/jpeg");
      expect(header).toBe("csrf-123");
      expect(size).toBe(4);
    });
  });

  describe("When the chosen file cannot be read", () => {
    it("Then an error is shown and nothing is sent", async () => {
      mockSession();
      loadAvatarSource.mockRejectedValue(new Error("no se puede leer"));
      let requests = 0;
      server.use(
        http.put(`${baseUrl}/auth/me/avatar`, () => {
          requests += 1;
          return HttpResponse.json({ user });
        }),
      );

      await choosePhoto();

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "No se pudo leer la foto",
      );
      expect(requests).toBe(0);
    });
  });

  describe("When the server rejects the photo", () => {
    it("Then its message is shown", async () => {
      mockSession();
      mockSource();
      cropToAvatarJpeg.mockResolvedValue(
        new Blob(["jpeg"], { type: "image/jpeg" }),
      );
      server.use(
        http.put(`${baseUrl}/auth/me/avatar`, () =>
          HttpResponse.json(
            {
              error: {
                code: "VALIDATION_ERROR",
                message: "La foto supera los 200 KB",
                field: "avatar",
              },
            },
            { status: 413 },
          ),
        ),
      );

      await savePhoto(await choosePhoto());

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "La foto supera los 200 KB",
      );
    });
  });

  describe("When the user removes the photo", () => {
    it("Then it is deleted with the CSRF token and the option disappears", async () => {
      mockSession("/api/auth/me/avatar?v=1");
      let header: string | null = null;
      server.use(
        http.delete(`${baseUrl}/auth/me/avatar`, ({ request }) => {
          header = request.headers.get("X-CSRF-Token");
          return new HttpResponse(null, { status: 204 });
        }),
      );
      const { user: typist } = renderRoutes(routes, ["/profile/edit"]);

      await typist.click(
        await screen.findByRole("button", { name: "Quitar foto" }),
      );

      await screen.findByRole("button", { name: "Cambiar foto" });
      expect(
        screen.queryByRole("button", { name: "Quitar foto" }),
      ).not.toBeInTheDocument();
      expect(header).toBe("csrf-123");
    });
  });

  describe("When removing the photo fails", () => {
    it("Then an error is shown and the photo stays", async () => {
      mockSession("/api/auth/me/avatar?v=1");
      server.use(
        http.delete(`${baseUrl}/auth/me/avatar`, () =>
          HttpResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Algo falló" } },
            { status: 500 },
          ),
        ),
      );
      const { user: typist } = renderRoutes(routes, ["/profile/edit"]);

      await typist.click(
        await screen.findByRole("button", { name: "Quitar foto" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent("Algo falló");
      expect(
        screen.getByRole("button", { name: "Quitar foto" }),
      ).toBeInTheDocument();
    });
  });
});
