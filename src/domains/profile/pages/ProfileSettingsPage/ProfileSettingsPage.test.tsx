import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import ProfileSettingsPage from "./ProfileSettingsPage";

const baseUrl = import.meta.env.VITE_API_URL;
const routes = [
  { path: "/profile/settings", element: <ProfileSettingsPage /> },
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
});
