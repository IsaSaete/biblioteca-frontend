import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import CollectionPage from "./CollectionPage";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [
  { path: "/collections", element: <p>Colecciones</p> },
  { path: "/collections/:collectionId", element: <CollectionPage /> },
];

const entry = (id: number) => ({
  book: {
    id: `book-${id}`,
    title: `Libro ${id}`,
    authors: ["Autora"],
    publisher: "Editorial",
  },
  ejemplar: {
    id: `ejemplar-${id}`,
    bookId: `book-${id}`,
    status: "pending",
    favorite: false,
    createdAt: "2026-10-20T10:00:00.000Z",
  },
});

const mockCollection = (books: object[] = [entry(1), entry(2)]) => {
  const searches: string[] = [];

  server.use(
    http.get(`${baseUrl}/collections`, () =>
      HttpResponse.json({
        items: [
          { id: "col-1", name: "Política", count: books.length, coverUrls: [] },
        ],
        uncollectedCount: 4,
      }),
    ),
    http.get(`${baseUrl}/books`, ({ request }) => {
      searches.push(new URL(request.url).search);
      return HttpResponse.json({
        items: books,
        nextCursor: null,
        total: books.length,
      });
    }),
    http.get(`${baseUrl}/auth/me`, () =>
      HttpResponse.json({
        user: {
          id: "u",
          name: "Isa",
          email: "i@e.com",
          onboardingCompleted: true,
        },
      }),
    ),
  );

  return searches;
};

describe("Given the page of a collection", () => {
  describe("When the collection has books", () => {
    it("Then it shows its name, its count and only its books", async () => {
      const searches = mockCollection();

      renderRoutes(routes, ["/collections/col-1"]);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Política" }),
      ).toBeInTheDocument();
      expect(await screen.findByText("2 libros")).toBeInTheDocument();
      expect(
        await screen.findByRole("link", { name: /Libro 1/ }),
      ).toBeInTheDocument();
      expect(
        searches.some((search) => search.includes("collection=col-1")),
      ).toBe(true);
    });
  });

  describe("When the collection is empty", () => {
    it("Then it says so and offers to add books", async () => {
      mockCollection([]);

      renderRoutes(routes, ["/collections/col-1"]);

      expect(
        await screen.findByText("Esta colección está vacía"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Añadir libros" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the collection does not exist", () => {
    it("Then it says so and offers to go back to the collections", async () => {
      mockCollection();

      const { user } = renderRoutes(routes, ["/collections/otra"]);

      expect(
        await screen.findByText("Esta colección no existe"),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Ver colecciones" }));

      expect(await screen.findByText("Colecciones")).toBeInTheDocument();
    });
  });

  describe("When the user opens «Sin colección»", () => {
    it("Then it asks for the books without a collection and has no menu", async () => {
      const searches = mockCollection();

      renderRoutes(routes, ["/collections/none"]);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Sin colección" }),
      ).toBeInTheDocument();
      await screen.findByRole("link", { name: /Libro 1/ });
      expect(
        searches.some((search) => search.includes("uncollected=true")),
      ).toBe(true);
      expect(
        screen.queryByRole("button", { name: "Opciones de la colección" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user adds books to the collection", () => {
    it("Then it lists the library, marks the chosen ones and moves them to the collection", async () => {
      const bodies: Record<string, unknown> = {};
      mockCollection([]);
      server.use(
        http.get(`${baseUrl}/books`, () =>
          HttpResponse.json({
            items: [
              entry(1),
              entry(2),
              {
                ...entry(3),
                ejemplar: { ...entry(3).ejemplar, collectionId: "col-2" },
              },
            ],
            nextCursor: null,
            total: 3,
          }),
        ),
        http.get(`${baseUrl}/collections`, () =>
          HttpResponse.json({
            items: [
              { id: "col-1", name: "Política", count: 1, coverUrls: [] },
              { id: "col-2", name: "Música", count: 1, coverUrls: [] },
            ],
            uncollectedCount: 2,
          }),
        ),
        http.patch(
          `${baseUrl}/books/:bookId/ejemplar`,
          async ({ request, params }) => {
            bodies[String(params.bookId)] = await request.json();
            return HttpResponse.json({ ejemplar: entry(1).ejemplar });
          },
        ),
      );

      const { user } = renderRoutes(routes, ["/collections/col-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Añadir libros a esta colección",
        }),
      );
      const list = await screen.findByRole("list", {
        name: "Libros de tu biblioteca",
      });
      await user.click(
        await within(list).findByRole("button", { name: /Libro 1/ }),
      );
      await user.click(within(list).getByRole("button", { name: /Libro 3/ }));

      expect(
        within(list).getByRole("button", { name: /Libro 3.*Ahora en Música/ }),
      ).toHaveAttribute("aria-pressed", "true");

      await user.click(screen.getByRole("button", { name: "Añadir 2 libros" }));

      await waitFor(() =>
        expect(bodies).toEqual({
          "book-1": { collectionId: "col-1" },
          "book-3": { collectionId: "col-1" },
        }),
      );
    });

    it("Then the books already in the collection are not offered", async () => {
      mockCollection([entry(1)]);
      server.use(
        http.get(`${baseUrl}/books`, () =>
          HttpResponse.json({
            items: [
              {
                ...entry(1),
                ejemplar: { ...entry(1).ejemplar, collectionId: "col-1" },
              },
              entry(2),
            ],
            nextCursor: null,
            total: 2,
          }),
        ),
      );

      const { user } = renderRoutes(routes, ["/collections/col-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Añadir libros a esta colección",
        }),
      );
      const list = await screen.findByRole("list", {
        name: "Libros de tu biblioteca",
      });

      expect(await within(list).findByText("Libro 2")).toBeInTheDocument();
      expect(within(list).queryByText("Libro 1")).not.toBeInTheDocument();
    });
  });
});
