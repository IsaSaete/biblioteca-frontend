import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import CollectionsLink from "./CollectionsLink";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [
  { path: "/library", element: <CollectionsLink /> },
  { path: "/collections", element: <p>Pantalla de colecciones</p> },
];

const mockCollections = (count: number) =>
  server.use(
    http.get(`${baseUrl}/collections`, () =>
      HttpResponse.json({
        items: Array.from({ length: count }, (_, index) => ({
          id: `col-${index}`,
          name: `Colección ${index}`,
          count: 1,
          coverUrls: [],
        })),
        uncollectedCount: 0,
      }),
    ),
  );

describe("Given the collections link of the library", () => {
  describe("When the user has collections", () => {
    it("Then it says how many there are and leads to the collections", async () => {
      mockCollections(3);

      const { user } = renderRoutes(routes, ["/library"]);
      const link = await screen.findByRole("link", { name: /Colecciones/ });

      expect(await screen.findByText("3 colecciones")).toBeInTheDocument();
      await user.click(link);

      expect(
        await screen.findByText("Pantalla de colecciones"),
      ).toBeInTheDocument();
    });
  });

  describe("When the user has no collections yet", () => {
    it("Then it invites them to create the first one", async () => {
      mockCollections(0);

      renderRoutes(routes, ["/library"]);

      expect(
        await screen.findByText("Crea tu primera colección"),
      ).toBeInTheDocument();
    });
  });
});
