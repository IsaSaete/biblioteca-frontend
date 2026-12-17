import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import { useRedirectWhenSignedIn } from "../../../landing/hooks/useRedirectWhenSignedIn";
import ProfileSettingsPage from "./ProfileSettingsPage";

const baseUrl = import.meta.env.VITE_API_URL;
const LandingStub = () => {
  useRedirectWhenSignedIn();
  return <p>Pantalla de landing</p>;
};

const routes = [
  { path: "/profile/settings", element: <ProfileSettingsPage /> },
  { path: "/", element: <LandingStub /> },
  { path: "/login", element: <p>Pantalla de login</p> },
];

const useSession = () =>
  server.use(
    http.get(`${baseUrl}/auth/me`, () =>
      HttpResponse.json({
        user: { id: "1", name: "Isa", email: "isa@example.com" },
      }),
    ),
  );

describe("Given the settings screen of a user with a session", () => {
  describe("When it is shown", () => {
    it("Then it links to the privacy policy and the terms of use", async () => {
      useSession();

      renderRoutes(routes, ["/profile/settings"]);

      expect(
        await screen.findByRole("link", { name: "Política de privacidad" }),
      ).toHaveAttribute("href", "/privacy");
      expect(
        screen.getByRole("link", { name: "Términos de uso" }),
      ).toHaveAttribute("href", "/terms");
    });
  });

  describe("When the user logs out", () => {
    it("Then the logout request carries the CSRF token and the user goes to the landing", async () => {
      document.cookie = "csrfToken=csrf-123";
      let header: string | null = null;
      useSession();
      server.use(
        http.post(`${baseUrl}/auth/logout`, ({ request }) => {
          header = request.headers.get("X-CSRF-Token");
          return new HttpResponse(null, { status: 204 });
        }),
      );
      const { user } = renderRoutes(routes, ["/profile/settings"]);
      await screen.findByRole("heading", { name: "Ajustes" });

      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

      expect(
        await screen.findByText("Pantalla de landing"),
      ).toBeInTheDocument();
      expect(header).toBe("csrf-123");
    });
  });

  describe("When the logout request has not answered yet", () => {
    it("Then the row says it is closing the session and cannot be pressed again", async () => {
      useSession();
      server.use(
        http.post(`${baseUrl}/auth/logout`, async () => {
          await new Promise(() => undefined);
        }),
      );
      const { user } = renderRoutes(routes, ["/profile/settings"]);
      await screen.findByRole("heading", { name: "Ajustes" });

      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

      expect(
        await screen.findByRole("button", { name: "Cerrando sesión…" }),
      ).toBeDisabled();
    });
  });

  describe("When the logout request fails", () => {
    it("Then an error is shown and the user stays on the page", async () => {
      useSession();
      server.use(
        http.post(`${baseUrl}/auth/logout`, () =>
          HttpResponse.json(
            { error: { code: "X", message: "x" } },
            { status: 500 },
          ),
        ),
      );
      const { user } = renderRoutes(routes, ["/profile/settings"]);
      await screen.findByRole("heading", { name: "Ajustes" });

      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "No se pudo cerrar la sesión",
      );
    });
  });

  describe("When the user logs out", () => {
    it("Then the landing is not sent back to Home by the session still cached", async () => {
      document.cookie = "csrfToken=csrf-123";
      let meRequests = 0;
      server.use(
        http.get(`${baseUrl}/auth/me`, () => {
          meRequests += 1;
          return HttpResponse.json({
            user: { id: "1", name: "Isa", email: "isa@example.com" },
          });
        }),
        http.post(
          `${baseUrl}/auth/logout`,
          () => new HttpResponse(null, { status: 204 }),
        ),
      );
      const { user } = renderRoutes(
        [
          { path: "/profile/settings", element: <ProfileSettingsPage /> },
          { path: "/", element: <LandingStub /> },
        ],
        ["/profile/settings"],
      );
      await screen.findByRole("heading", { name: "Ajustes" });

      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
      await screen.findByText("Pantalla de landing");
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(screen.getByText("Pantalla de landing")).toBeInTheDocument();
      expect(meRequests).toBeLessThanOrEqual(2);
    });
  });
});
