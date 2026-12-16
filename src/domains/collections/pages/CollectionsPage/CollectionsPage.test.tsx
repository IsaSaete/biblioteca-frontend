import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import CollectionsPage from "./CollectionsPage";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [
  { path: "/collections", element: <CollectionsPage /> },
  {
    path: "/collections/:collectionId",
    element: <p>Libros de la colección</p>,
  },
  { path: "/library", element: <p>Biblioteca</p> },
];

const politics = {
  id: "col-1",
  name: "Política",
  count: 2,
  coverUrls: ["https://covers.openlibrary.org/b/id/1-M.jpg"],
};

const mockCollections = (items: object[] = [politics], uncollectedCount = 0) =>
  server.use(
    http.get(`${baseUrl}/collections`, () =>
      HttpResponse.json({ items, uncollectedCount }),
    ),
    http.get(`${baseUrl}/books`, () =>
      HttpResponse.json({ items: [], nextCursor: null, total: 0 }),
    ),
  );

describe("Given the collections page", () => {
  describe("When the user has collections", () => {
    it("Then each one is a card with its name and number of books", async () => {
      mockCollections(
        [politics, { id: "col-2", name: "Música", count: 1, coverUrls: [] }],
        3,
      );

      renderRoutes(routes, ["/collections"]);

      const list = await screen.findByRole("list", { name: "Tus colecciones" });
      const cards = within(list).getAllByRole("link");

      expect(cards).toHaveLength(3);
      expect(
        within(list).getByRole("link", { name: /Política\s+2 libros/ }),
      ).toHaveAttribute("href", "/collections/col-1");
      expect(
        within(list).getByRole("link", { name: /Música\s+1 libro/ }),
      ).toBeInTheDocument();
      expect(
        within(list).getByRole("link", { name: /Sin colección\s+3 libros/ }),
      ).toHaveAttribute("href", "/collections/none");
    });
  });

  describe("When every book is in a collection", () => {
    it("Then there is no «Sin colección» card", async () => {
      mockCollections([politics], 0);

      renderRoutes(routes, ["/collections"]);

      await screen.findByRole("link", { name: /Política/ });
      expect(
        screen.queryByRole("link", { name: /Sin colección/ }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user has no collections", () => {
    it("Then it explains what they are and offers to create the first one", async () => {
      mockCollections([], 5);

      renderRoutes(routes, ["/collections"]);

      expect(
        await screen.findByText("Aún no tienes colecciones"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Crear una colección" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user taps a collection", () => {
    it("Then it opens the books of that collection", async () => {
      mockCollections();

      const { user } = renderRoutes(routes, ["/collections"]);
      await user.click(await screen.findByRole("link", { name: /Política/ }));

      expect(
        await screen.findByText("Libros de la colección"),
      ).toBeInTheDocument();
    });
  });

  describe("When the user creates a collection", () => {
    it("Then it sends the name and closes the sheet", async () => {
      let body: unknown;
      mockCollections();
      server.use(
        http.post(`${baseUrl}/collections`, async ({ request }) => {
          body = await request.json();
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

      const { user } = renderRoutes(routes, ["/collections"]);
      await user.click(await screen.findByRole("button", { name: "Nueva" }));
      await user.type(await screen.findByLabelText("Nombre"), "  novela ");
      await user.click(screen.getByRole("button", { name: "Crear" }));

      await waitFor(() => expect(body).toEqual({ name: "Novela" }));
      await waitFor(() =>
        expect(screen.queryByLabelText("Nombre")).not.toBeInTheDocument(),
      );
    });

    it("Then it shows the server message if the name is taken, and keeps the sheet", async () => {
      mockCollections();
      server.use(
        http.post(`${baseUrl}/collections`, () =>
          HttpResponse.json(
            {
              error: {
                code: "COLLECTION_NAME_TAKEN",
                message: "Ya tienes una colección con ese nombre",
              },
            },
            { status: 409 },
          ),
        ),
      );

      const { user } = renderRoutes(routes, ["/collections"]);
      await user.click(await screen.findByRole("button", { name: "Nueva" }));
      await user.type(await screen.findByLabelText("Nombre"), "Política");
      await user.click(screen.getByRole("button", { name: "Crear" }));

      expect(
        await screen.findByText("Ya tienes una colección con ese nombre"),
      ).toBeInTheDocument();
      expect(screen.getByLabelText("Nombre")).toBeInTheDocument();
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
        http.get(`${baseUrl}/books`, () =>
          HttpResponse.json({ items: [], nextCursor: null, total: 0 }),
        ),
      );

      renderRoutes(routes, ["/collections"]);

      expect(
        await screen.findByText("No hemos podido cargar tus colecciones."),
      ).toBeInTheDocument();
    });
  });

  describe("When the user opens the menu of a collection from the list", () => {
    it("Then it renames it with the name it already has as the start", async () => {
      let body: unknown;
      mockCollections();
      server.use(
        http.patch(`${baseUrl}/collections/col-1`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({
            collection: { ...politics, name: "Historia" },
          });
        }),
      );

      const { user } = renderRoutes(routes, ["/collections"]);
      await user.click(
        await screen.findByRole("button", { name: "Opciones de Política" }),
      );
      await user.click(
        await screen.findByRole("button", { name: "Renombrar" }),
      );
      const field = await screen.findByLabelText("Nombre");
      expect(field).toHaveValue("Política");
      await user.clear(field);
      await user.type(field, "historia");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() => expect(body).toEqual({ name: "Historia" }));
    });

    it("Then it asks before deleting, and explains that the books stay", async () => {
      let deleted = false;
      mockCollections();
      server.use(
        http.delete(`${baseUrl}/collections/col-1`, () => {
          deleted = true;
          return new HttpResponse(null, { status: 204 });
        }),
      );

      const { user } = renderRoutes(routes, ["/collections"]);
      await user.click(
        await screen.findByRole("button", { name: "Opciones de Política" }),
      );
      await user.click(
        await screen.findByRole("button", { name: "Eliminar colección" }),
      );

      expect(
        await screen.findByText(
          "Sus libros no se borran: quedan sin colección.",
        ),
      ).toBeInTheDocument();
      expect(deleted).toBe(false);

      await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

      await waitFor(() => expect(deleted).toBe(true));
    });

    it("Then «Sin colección» has no menu", async () => {
      mockCollections([politics], 2);

      renderRoutes(routes, ["/collections"]);

      await screen.findByRole("link", { name: /Sin colección/ });
      expect(
        screen.queryByRole("button", { name: /Opciones de Sin colección/ }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When a collection is empty", () => {
    it("Then its card offers to add books, without opening the collection", async () => {
      mockCollections([
        { id: "col-3", name: "Novela", count: 0, coverUrls: [] },
      ]);
      server.use(
        http.get(`${baseUrl}/books`, () =>
          HttpResponse.json({
            items: [
              {
                book: {
                  id: "b1",
                  title: "Libro uno",
                  authors: ["A"],
                  publisher: "E",
                },
                ejemplar: {
                  id: "e1",
                  bookId: "b1",
                  status: "pending",
                  favorite: false,
                  createdAt: "2026-10-20T10:00:00.000Z",
                },
              },
            ],
            nextCursor: null,
            total: 1,
          }),
        ),
      );

      const { user } = renderRoutes(routes, ["/collections"]);
      await user.click(
        await screen.findByRole("button", { name: "Añadir libros a Novela" }),
      );

      expect(
        await screen.findByRole("list", { name: "Libros de tu biblioteca" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByText("Libros de la colección"),
      ).not.toBeInTheDocument();
    });
  });
});
