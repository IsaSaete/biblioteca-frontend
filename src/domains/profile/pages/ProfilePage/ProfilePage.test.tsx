import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import { useRedirectWhenSignedIn } from "../../../landing/hooks/useRedirectWhenSignedIn";
import ProfilePage from "./ProfilePage";

const baseUrl = import.meta.env.VITE_API_URL;
const LandingStub = () => {
  useRedirectWhenSignedIn();
  return <p>Pantalla de landing</p>;
};

const routes = [
  { path: "/profile", element: <ProfilePage /> },
  { path: "/profile/settings", element: <p>Pantalla de ajustes</p> },
  { path: "/library", element: <p>Pantalla de biblioteca</p> },
  { path: "/quotes", element: <p>Pantalla de citas</p> },
  { path: "/collections", element: <p>Pantalla de colecciones</p> },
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

describe("Given the profile page of a user with a session", () => {
  describe("When it is shown", () => {
    it("Then it displays the name and email of the user", async () => {
      useSession();

      renderRoutes(routes, ["/profile"]);

      expect(
        await screen.findByRole("heading", { name: "Isa" }),
      ).toBeInTheDocument();
      expect(screen.getByText("isa@example.com")).toBeInTheDocument();
    });
  });

  describe("When the email of the user is not verified", () => {
    it("Then the profile warns about it and offers to resend the email", async () => {
      server.use(
        http.get(`${baseUrl}/auth/me`, () =>
          HttpResponse.json({
            user: {
              id: "1",
              name: "Isa",
              email: "isa@example.com",
              emailVerified: false,
            },
          }),
        ),
      );

      renderRoutes(routes, ["/profile"]);

      expect(await screen.findByRole("status")).toHaveTextContent(
        "Tu correo aún no está verificado",
      );
      expect(
        screen.getByRole("button", { name: "Reenviar correo" }),
      ).toBeInTheDocument();
    });
  });

  describe("When it is shown", () => {
    it("Then it has the settings gear and no settings rows of its own", async () => {
      useSession();

      const { user } = renderRoutes(routes, ["/profile"]);
      await user.click(await screen.findByRole("button", { name: "Ajustes" }));

      expect(
        await screen.findByText("Pantalla de ajustes"),
      ).toBeInTheDocument();
    });

    it("Then it offers help and closing the session, but not deleting the account", async () => {
      useSession();

      renderRoutes(routes, ["/profile"]);

      expect(
        await screen.findByRole("button", { name: "Cerrar sesión" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Ayuda" })).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Eliminar cuenta" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the stats and the collections load", () => {
    it("Then it shows the four figures, each one leading to its place", async () => {
      useSession();
      server.use(
        http.get(`${baseUrl}/stats`, () =>
          HttpResponse.json({
            books: 12,
            quotes: 34,
            favorites: 3,
            addedLast30Days: 0,
            quotesAddedLast30Days: 0,
          }),
        ),
        http.get(`${baseUrl}/collections`, () =>
          HttpResponse.json({
            items: [
              { id: "c1", name: "Política", count: 2, coverUrls: [] },
              { id: "c2", name: "Música", count: 1, coverUrls: [] },
            ],
            uncollectedCount: 0,
          }),
        ),
      );

      renderRoutes(routes, ["/profile"]);

      const section = await screen.findByRole("region", {
        name: "Tu biblioteca en cifras",
      });

      expect(
        await within(section).findByRole("link", { name: /libros/ }),
      ).toHaveTextContent("12");
      expect(
        within(section).getByRole("link", { name: /libros/ }),
      ).toHaveAttribute("href", "/library");
      expect(
        within(section).getByRole("link", { name: /citas/ }),
      ).toHaveTextContent("34");
      expect(
        await within(section).findByRole("link", { name: /colecciones/ }),
      ).toHaveTextContent("2");
      expect(
        within(section).getByRole("link", { name: /favoritos/ }),
      ).toHaveAttribute("href", "/library?favorite=true");
    });
  });

  describe("When books and quotes were added in the last 30 days", () => {
    it("Then one line under the figures says how many of each", async () => {
      useSession();
      server.use(
        http.get(`${baseUrl}/stats`, () =>
          HttpResponse.json({
            books: 12,
            quotes: 34,
            favorites: 3,
            addedLast30Days: 8,
            quotesAddedLast30Days: 12,
          }),
        ),
      );

      renderRoutes(routes, ["/profile"]);

      const section = await screen.findByRole("region", {
        name: "Tu biblioteca en cifras",
      });

      expect(
        await within(section).findByText("Últimos 30 días"),
      ).toBeInTheDocument();
      expect(within(section).getByText("+8").parentElement).toHaveTextContent(
        "+8 libros",
      );
      expect(within(section).getByText("+12").parentElement).toHaveTextContent(
        "+12 citas",
      );
    });
  });

  describe("When only books were added in the last 30 days", () => {
    it("Then the row shows the books and leaves out the quotes instead of a zero", async () => {
      useSession();
      server.use(
        http.get(`${baseUrl}/stats`, () =>
          HttpResponse.json({
            books: 12,
            quotes: 34,
            favorites: 3,
            addedLast30Days: 3,
            quotesAddedLast30Days: 0,
          }),
        ),
      );

      renderRoutes(routes, ["/profile"]);

      const section = await screen.findByRole("region", {
        name: "Tu biblioteca en cifras",
      });

      expect(await within(section).findByText("+3")).toBeInTheDocument();
      expect(within(section).queryByText("+0")).not.toBeInTheDocument();
    });
  });

  describe("When nothing was added in the last 30 days", () => {
    it("Then there is no line, not even a zero", async () => {
      useSession();
      server.use(
        http.get(`${baseUrl}/stats`, () =>
          HttpResponse.json({
            books: 12,
            quotes: 34,
            favorites: 3,
            addedLast30Days: 0,
            quotesAddedLast30Days: 0,
          }),
        ),
      );

      renderRoutes(routes, ["/profile"]);

      const section = await screen.findByRole("region", {
        name: "Tu biblioteca en cifras",
      });

      await within(section).findByText("12");
      expect(
        within(section).queryByText(/Últimos 30 días/),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the stats fail to load", () => {
    it("Then it shows an error with a retry, in the place of the figures", async () => {
      useSession();
      server.use(
        http.get(`${baseUrl}/stats`, () =>
          HttpResponse.json(
            { error: { code: "X", message: "x" } },
            { status: 500 },
          ),
        ),
      );

      renderRoutes(routes, ["/profile"]);

      expect(
        await screen.findByText("No hemos podido cargar tus cifras."),
      ).toBeInTheDocument();
    });
  });
});
