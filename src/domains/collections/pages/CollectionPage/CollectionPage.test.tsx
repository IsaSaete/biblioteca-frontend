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

  describe("When the user adds books to the collection", () => {
    const mockLibrary = () => {
      const bodies: Record<string, unknown> = {};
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
              {
                ...entry(4),
                ejemplar: { ...entry(4).ejemplar, collectionId: "col-1" },
              },
            ],
            nextCursor: null,
            total: 4,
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

      return bodies;
    };

    const openPicker = async (
      user: ReturnType<typeof renderRoutes>["user"],
    ) => {
      await user.click(
        await screen.findByRole("button", {
          name: "Editar colección",
        }),
      );

      return screen.findByRole("list", { name: "Libros de tu biblioteca" });
    };

    it("Then every tap is saved at once, with no save button, and the book is marked", async () => {
      mockCollection([entry(4)]);
      const bodies = mockLibrary();

      const { user } = renderRoutes(routes, ["/collections/col-1"]);
      const list = await openPicker(user);
      await user.click(
        await within(list).findByRole("button", { name: /Libro 1/ }),
      );

      await waitFor(() =>
        expect(bodies).toEqual({ "book-1": { collectionId: "col-1" } }),
      );
      expect(
        within(list).getByRole("button", { name: /Libro 1/ }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.queryByRole("button", { name: /Añadir \d+ libros?/ }),
      ).not.toBeInTheDocument();
    });

    it("Then a book that is in another collection says so and moves to this one", async () => {
      mockCollection([entry(4)]);
      const bodies = mockLibrary();

      const { user } = renderRoutes(routes, ["/collections/col-1"]);
      const list = await openPicker(user);
      const row = await within(list).findByRole("button", {
        name: /Libro 3.*Ahora en Música/,
      });
      await user.click(row);

      await waitFor(() =>
        expect(bodies).toEqual({ "book-3": { collectionId: "col-1" } }),
      );
    });

    it("Then the books already in the collection are marked, and tapping one takes it out", async () => {
      mockCollection([entry(4)]);
      const bodies = mockLibrary();

      const { user } = renderRoutes(routes, ["/collections/col-1"]);
      const list = await openPicker(user);
      const row = await within(list).findByRole("button", { name: /Libro 4/ });

      expect(row).toHaveAttribute("aria-pressed", "true");

      await user.click(row);

      await waitFor(() =>
        expect(bodies).toEqual({ "book-4": { collectionId: null } }),
      );
      expect(row).toHaveAttribute("aria-pressed", "false");
    });

    it("Then it undoes the mark and says so if the change cannot be saved", async () => {
      mockCollection([entry(4)]);
      mockLibrary();
      server.use(
        http.patch(`${baseUrl}/books/:bookId/ejemplar`, () =>
          HttpResponse.json(
            { error: { code: "X", message: "x" } },
            { status: 500 },
          ),
        ),
      );

      const { user } = renderRoutes(routes, ["/collections/col-1"]);
      const list = await openPicker(user);
      await user.click(
        await within(list).findByRole("button", { name: /Libro 1/ }),
      );

      expect(
        await screen.findByText(/No se pudo guardar el último cambio/),
      ).toBeInTheDocument();
      expect(
        within(list).getByRole("button", { name: /Libro 1/ }),
      ).toHaveAttribute("aria-pressed", "false");
    });

    it("Then «Listo» closes the picker", async () => {
      mockCollection([entry(4)]);
      mockLibrary();

      const { user } = renderRoutes(routes, ["/collections/col-1"]);
      await openPicker(user);
      await user.click(screen.getByRole("button", { name: "Listo" }));

      await waitFor(() =>
        expect(
          screen.queryByRole("list", { name: "Libros de tu biblioteca" }),
        ).not.toBeInTheDocument(),
      );
    });
  });
});
