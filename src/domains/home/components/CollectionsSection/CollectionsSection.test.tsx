import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import CollectionsSection from "./CollectionsSection";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [
  { path: "/home", element: <CollectionsSection /> },
  { path: "/collections", element: <p>Pantalla de colecciones</p> },
  {
    path: "/collections/:collectionId",
    element: <p>Libros de la colección</p>,
  },
];

const mockCollections = (items: object[]) =>
  server.use(
    http.get(`${baseUrl}/collections`, () =>
      HttpResponse.json({ items, uncollectedCount: 0 }),
    ),
  );

describe("Given the collections section of Home", () => {
  describe("When the user has collections", () => {
    it("Then each one is a folder with its name and number of books, and the one to create goes last", async () => {
      mockCollections([
        {
          id: "col-1",
          name: "Política",
          count: 2,
          coverUrls: ["https://covers.openlibrary.org/b/id/1-M.jpg"],
        },
        { id: "col-2", name: "Música", count: 1, coverUrls: [] },
      ]);

      renderRoutes(routes, ["/home"]);

      const region = await screen.findByRole("region", { name: "Colecciones" });
      const items = within(region).getAllByRole("listitem");
      const last = items[items.length - 1];

      expect(
        within(last as HTMLElement).getByRole("button", {
          name: /Nueva colección/,
        }),
      ).toBeInTheDocument();
      expect(
        within(region).getByRole("link", { name: /Política\s+2 libros/ }),
      ).toHaveAttribute("href", "/collections/col-1");
      expect(
        within(region).getByRole("link", { name: /Música\s+1 libro/ }),
      ).toBeInTheDocument();
    });

    it("Then «Ver todas» leads to the collections screen", async () => {
      mockCollections([
        { id: "col-1", name: "Política", count: 1, coverUrls: [] },
      ]);

      const { user } = renderRoutes(routes, ["/home"]);
      await user.click(await screen.findByRole("link", { name: /Ver todas/ }));

      expect(
        await screen.findByText("Pantalla de colecciones"),
      ).toBeInTheDocument();
    });

    it("Then tapping a folder opens that collection", async () => {
      mockCollections([
        { id: "col-1", name: "Política", count: 1, coverUrls: [] },
      ]);

      const { user } = renderRoutes(routes, ["/home"]);
      await user.click(await screen.findByRole("link", { name: /Política/ }));

      expect(
        await screen.findByText("Libros de la colección"),
      ).toBeInTheDocument();
    });
  });

  describe("When the user has no collections yet", () => {
    it("Then the section still shows, inviting to create the first one", async () => {
      mockCollections([]);

      renderRoutes(routes, ["/home"]);

      expect(
        await screen.findByRole("heading", { name: "Colecciones" }),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("button", {
          name: /Crea tu primera colección/,
        }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user creates a collection from Home", () => {
    it("Then it sends the name, and the new folder appears in the row", async () => {
      let body: unknown;
      let created = false;
      server.use(
        http.get(`${baseUrl}/collections`, () =>
          HttpResponse.json({
            items: created
              ? [{ id: "col-9", name: "Novela", count: 0, coverUrls: [] }]
              : [],
            uncollectedCount: 0,
          }),
        ),
        http.post(`${baseUrl}/collections`, async ({ request }) => {
          body = await request.json();
          created = true;
          return HttpResponse.json(
            {
              collection: {
                id: "col-9",
                name: "Novela",
                count: 0,
                coverUrls: [],
              },
            },
            { status: 201 },
          );
        }),
      );

      const { user } = renderRoutes(routes, ["/home"]);
      await user.click(
        await screen.findByRole("button", {
          name: /Crea tu primera colección/,
        }),
      );
      await user.type(await screen.findByLabelText("Nombre"), "novela");
      await user.click(screen.getByRole("button", { name: "Crear" }));

      await waitFor(() => expect(body).toEqual({ name: "Novela" }));
      expect(
        await screen.findByRole("link", { name: /Novela\s+0 libros/ }),
      ).toBeInTheDocument();
    });
  });

  describe("When the collections cannot be loaded", () => {
    it("Then it shows an error with a retry", async () => {
      server.use(
        http.get(`${baseUrl}/collections`, () =>
          HttpResponse.json(
            { error: { code: "X", message: "x" } },
            { status: 500 },
          ),
        ),
      );

      renderRoutes(routes, ["/home"]);

      expect(
        await screen.findByText("No hemos podido cargar tus colecciones."),
      ).toBeInTheDocument();
    });
  });
});
