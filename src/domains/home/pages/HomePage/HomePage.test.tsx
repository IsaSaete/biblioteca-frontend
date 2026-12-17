import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import HomePage from "./HomePage";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [
  { path: "/home", element: <HomePage /> },
  { path: "/library", element: <p>Pantalla de Biblioteca</p> },
  { path: "/quotes", element: <p>Pantalla de Citas</p> },
];

const bookEntry = (id: number) => ({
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

const quote = (id: number) => ({
  id: `quote-${id}`,
  ejemplarId: "ejemplar-1",
  text: `Cita número ${id}`,
  createdAt: "2026-10-22T10:00:00.000Z",
  book: { id: "book-1", title: "Libro 1", authors: ["Autora"] },
});

const mockBooks = (count: number) =>
  server.use(
    http.get(`${baseUrl}/books`, () =>
      HttpResponse.json({
        items: Array.from({ length: count }, (_, i) => bookEntry(i + 1)),
        nextCursor: null,
      }),
    ),
  );

const mockQuotes = (count: number) =>
  server.use(
    http.get(`${baseUrl}/quotes`, () =>
      HttpResponse.json({
        items: Array.from({ length: count }, (_, i) => quote(i + 1)),
        nextCursor: null,
        total: count,
      }),
    ),
  );

const failWith500 = (path: string) =>
  server.use(
    http.get(`${baseUrl}${path}`, () =>
      HttpResponse.json(
        { error: { code: "INTERNAL", message: "Error" } },
        { status: 500 },
      ),
    ),
  );

// Las colecciones y la lista de deseos se piden siempre; salvo que un test diga
// otra cosa, no hay ninguna.
beforeEach(() =>
  server.use(
    http.get(`${baseUrl}/collections`, () =>
      HttpResponse.json({ items: [], uncollectedCount: 0 }),
    ),
    http.get(`${baseUrl}/wishlist`, () =>
      HttpResponse.json({ items: [], nextCursor: null, total: 0 }),
    ),
  ),
);

describe("Given the home page", () => {
  describe("When the user has books and quotes", () => {
    it("Then it shows the recent books and the latest quotes, and no figures", async () => {
      mockBooks(12);
      mockQuotes(9);

      renderRoutes(routes, ["/home"]);

      expect(
        screen.getByRole("heading", { level: 1, name: "Inicio" }),
      ).toBeInTheDocument();

      const books = await screen.findByRole("region", {
        name: "Añadidos recientemente",
      });
      expect(await within(books).findAllByRole("link")).toHaveLength(10);

      const quotes = await screen.findByRole("region", {
        name: "Últimas citas",
      });
      expect(await within(quotes).findAllByRole("link")).toHaveLength(8);

      // Las cifras ya no están en Inicio: están en Perfil.
      expect(screen.queryByText("Favoritos")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Tus cifras" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user has no books", () => {
    it("Then it offers to add the first book", async () => {
      mockBooks(0);
      mockQuotes(1);

      const { user, router } = renderRoutes(routes, ["/home"]);

      await user.click(
        await screen.findByRole("button", { name: "Añadir tu primer libro" }),
      );

      expect(router.state.location.search).toBe("?modal=add-book");
    });
  });

  describe("When the user has no quotes", () => {
    it("Then it shows a message instead of the carousel", async () => {
      mockBooks(1);
      mockQuotes(0);

      renderRoutes(routes, ["/home"]);

      expect(
        await screen.findByText("Todavía no has guardado ninguna cita."),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Últimas citas" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When one section fails to load", () => {
    it("Then it shows its error with a retry and keeps the others", async () => {
      mockBooks(2);
      failWith500("/quotes");

      const { user } = renderRoutes(routes, ["/home"]);

      expect(
        await screen.findByText("No hemos podido cargar tus últimas citas."),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("region", { name: "Añadidos recientemente" }),
      ).toBeInTheDocument();

      mockQuotes(1);
      await user.click(screen.getByRole("button", { name: "Reintentar" }));

      expect(
        await screen.findByRole("region", { name: "Últimas citas" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user has collections", () => {
    it("Then Home shows the folders after the quotes, so the quotes are not buried", async () => {
      mockBooks(1);
      mockQuotes(1);
      server.use(
        http.get(`${baseUrl}/collections`, () =>
          HttpResponse.json({
            items: [{ id: "col-1", name: "Política", count: 2, coverUrls: [] }],
            uncollectedCount: 0,
          }),
        ),
      );

      renderRoutes(routes, ["/home"]);

      expect(
        await screen.findByRole("link", { name: /Política\s+2 libros/ }),
      ).toBeInTheDocument();
      const headings = (
        await screen.findAllByRole("heading", { level: 2 })
      ).map((heading) => heading.textContent);

      expect(headings.indexOf("Últimas citas")).toBe(
        headings.indexOf("Añadidos recientemente") + 1,
      );
      expect(headings.indexOf("Colecciones")).toBe(
        headings.indexOf("Últimas citas") + 1,
      );
    });
  });

  describe("When the user follows a «Ver todos» link", () => {
    it("Then it goes to the library or to the quotes", async () => {
      mockBooks(1);
      mockQuotes(1);

      const { user, router } = renderRoutes(routes, ["/home"]);

      await user.click(await screen.findByRole("link", { name: /Ver todos/ }));
      expect(router.state.location.pathname).toBe("/library");

      await router.navigate("/home");
      const seeAll = await screen.findAllByRole("link", { name: /Ver todas/ });
      await user.click(
        seeAll.find((link) => link.getAttribute("href") === "/quotes") ??
          seeAll[0]!,
      );
      expect(router.state.location.pathname).toBe("/quotes");
    });
  });

  describe("When the user has books in the wishlist", () => {
    const wished = (id: number) => ({
      id: `deseado-${id}`,
      book: {
        id: `book-w${id}`,
        title: `Deseado ${id}`,
        authors: ["Autora"],
        publisher: "Editorial",
      },
      createdAt: "2026-10-20T10:00:00.000Z",
    });

    it("Then Home shows the section after the collections, with a link to the list", async () => {
      mockBooks(1);
      mockQuotes(1);
      server.use(
        http.get(`${baseUrl}/wishlist`, () =>
          HttpResponse.json({
            items: [wished(1), wished(2)],
            nextCursor: null,
            total: 2,
          }),
        ),
        http.get(`${baseUrl}/collections`, () =>
          HttpResponse.json({
            items: [{ id: "col-1", name: "Política", count: 2, coverUrls: [] }],
            uncollectedCount: 0,
          }),
        ),
      );

      renderRoutes(routes, ["/home"]);

      const region = await screen.findByRole("region", {
        name: "Lista de deseos",
      });
      expect(
        await within(region).findByRole("button", { name: /Deseado 1/ }),
      ).toBeInTheDocument();
      const headings = (
        await screen.findAllByRole("heading", { level: 2 })
      ).map((heading) => heading.textContent);

      expect(headings.indexOf("Lista de deseos")).toBe(
        headings.indexOf("Colecciones") + 1,
      );
    });

    it("Then tapping a book opens its sheet, because a wished book has no page", async () => {
      mockBooks(1);
      mockQuotes(1);
      server.use(
        http.get(`${baseUrl}/wishlist`, () =>
          HttpResponse.json({
            items: [wished(1)],
            nextCursor: null,
            total: 1,
          }),
        ),
      );

      const { user } = renderRoutes(routes, ["/home"]);
      await user.click(
        await screen.findByRole("button", { name: /Deseado 1/ }),
      );

      expect(
        await screen.findByRole("dialog", { name: /Deseado 1/ }),
      ).toBeInTheDocument();
    });
  });

  describe("When the wishlist is empty", () => {
    it("Then Home does not show the section", async () => {
      mockBooks(1);
      mockQuotes(1);

      renderRoutes(routes, ["/home"]);

      await screen.findByRole("region", { name: "Añadidos recientemente" });
      expect(
        screen.queryByRole("region", { name: "Lista de deseos" }),
      ).not.toBeInTheDocument();
    });
  });
});
