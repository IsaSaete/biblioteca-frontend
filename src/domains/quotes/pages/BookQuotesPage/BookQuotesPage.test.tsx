import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import BookQuotesPage from "./BookQuotesPage";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [
  { path: "/library/:bookId", element: <p>Ficha del libro</p> },
  { path: "/library/:bookId/quotes", element: <BookQuotesPage /> },
];

let observerCallbacks: (() => void)[] = [];

beforeEach(() => {
  observerCallbacks = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        observerCallbacks.push(() => callback([{ isIntersecting: true }]));
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  server.use(
    http.get(`${baseUrl}/books/book-1`, () =>
      HttpResponse.json({
        book: {
          id: "book-1",
          title: "1984",
          authors: ["George Orwell"],
          publisher: "Debolsillo",
        },
        ejemplar: {
          id: "ejemplar-1",
          bookId: "book-1",
          status: "reading",
          createdAt: "2026-10-20T10:00:00.000Z",
        },
      }),
    ),
  );
});
afterEach(() => vi.unstubAllGlobals());

const quote = (id: string, text: string) => ({
  id,
  ejemplarId: "ejemplar-1",
  text,
  createdAt: "2026-10-22T10:00:00.000Z",
  book: { id: "book-1", title: "1984", authors: ["George Orwell"] },
});

describe("Given the quotes of a book page", () => {
  describe("When the book has quotes", () => {
    it("Then it shows the book, the total and every quote", async () => {
      server.use(
        http.get(`${baseUrl}/quotes`, () =>
          HttpResponse.json({
            items: [quote("q2", "Segunda"), quote("q1", "Primera")],
            nextCursor: null,
            total: 2,
          }),
        ),
      );

      renderRoutes(routes, ["/library/book-1/quotes"]);

      expect(
        await screen.findByRole("heading", { name: "Citas (2)" }),
      ).toBeInTheDocument();
      expect(screen.getByText("1984")).toBeInTheDocument();
      expect(screen.getByText("Segunda")).toBeInTheDocument();
      expect(screen.getByText("Primera")).toBeInTheDocument();
    });
  });

  describe("When there are more quotes than one batch", () => {
    it("Then it asks for the next batch with the cursor when reaching the end", async () => {
      const cursors: (string | null)[] = [];
      server.use(
        http.get(`${baseUrl}/quotes`, ({ request }) => {
          const url = new URL(request.url);
          const cursor = url.searchParams.get("cursor");
          cursors.push(cursor);
          expect(url.searchParams.get("bookId")).toBe("book-1");

          return cursor
            ? HttpResponse.json({
                items: [quote("q1", "Primera")],
                nextCursor: null,
                total: 2,
              })
            : HttpResponse.json({
                items: [quote("q2", "Segunda")],
                nextCursor: "cursor-2",
                total: 2,
              });
        }),
      );

      renderRoutes(routes, ["/library/book-1/quotes"]);
      await screen.findByText("Segunda");
      observerCallbacks.at(-1)?.();

      expect(await screen.findByText("Primera")).toBeInTheDocument();
      expect(screen.getByText("Segunda")).toBeInTheDocument();
      expect(cursors).toEqual([null, "cursor-2"]);
    });
  });

  describe("When the book has no quotes", () => {
    it("Then it says so and still offers to add one", async () => {
      server.use(
        http.get(`${baseUrl}/quotes`, () =>
          HttpResponse.json({ items: [], nextCursor: null, total: 0 }),
        ),
      );

      renderRoutes(routes, ["/library/book-1/quotes"]);

      expect(
        await screen.findByText("Todavía no has guardado citas de este libro."),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("button", { name: "Añadir cita" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the quotes cannot be loaded", () => {
    it("Then it shows an error and retrying loads them", async () => {
      let attempts = 0;
      server.use(
        http.get(`${baseUrl}/quotes`, () => {
          attempts += 1;
          return attempts === 1
            ? HttpResponse.json(
                { error: { code: "INTERNAL" } },
                { status: 500 },
              )
            : HttpResponse.json({
                items: [quote("q1", "Primera")],
                nextCursor: null,
                total: 1,
              });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1/quotes"]);
      await user.click(
        await screen.findByRole("button", { name: "Reintentar" }),
      );

      expect(await screen.findByText("Primera")).toBeInTheDocument();
    });
  });

  describe("When the user adds a quote", () => {
    it("Then the list shows it", async () => {
      let quotes = [quote("q1", "Primera")];
      server.use(
        http.get(`${baseUrl}/quotes`, () =>
          HttpResponse.json({
            items: quotes,
            nextCursor: null,
            total: quotes.length,
          }),
        ),
        http.post(`${baseUrl}/quotes`, () => {
          quotes = [quote("q2", "Nueva"), ...quotes];
          return HttpResponse.json({ quote: quotes[0] }, { status: 201 });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1/quotes"]);
      await user.click(
        await screen.findByRole("button", { name: "Añadir cita" }),
      );
      await user.click(
        await screen.findByRole("button", { name: "Escribir manualmente" }),
      );
      await user.type(screen.getByLabelText("Cita"), "Nueva");
      await user.click(screen.getByRole("button", { name: "Guardar cita" }));

      expect(await screen.findByText("Nueva")).toBeInTheDocument();
      expect(screen.getByText("Primera")).toBeInTheDocument();
    });
  });
});

describe("Given the search inside the quotes of a book", () => {
  const mockSearchable = () => {
    const searches: (string | null)[] = [];
    server.use(
      http.get(`${baseUrl}/quotes`, ({ request }) => {
        const url = new URL(request.url);
        const search = url.searchParams.get("search");
        searches.push(search);
        const all = [
          quote("q2", "La guerra es la paz"),
          quote("q1", "Siempre hemos estado en guerra"),
        ];
        const items = search
          ? all.filter((item) => item.text.includes("paz"))
          : all;

        return HttpResponse.json({
          items,
          nextCursor: null,
          total: items.length,
        });
      }),
    );

    return searches;
  };

  describe("When the book has quotes", () => {
    it("Then a search field is offered and typing filters only this book, marking the word", async () => {
      const searches = mockSearchable();

      const { user } = renderRoutes(routes, ["/library/book-1/quotes"]);
      await user.type(
        await screen.findByRole("searchbox", {
          name: "Buscar en las citas de este libro",
        }),
        "paz",
      );

      expect(await screen.findByText("paz")).toHaveProperty("tagName", "MARK");
      expect(
        screen.queryByText("Siempre hemos estado en guerra"),
      ).not.toBeInTheDocument();
      expect(searches).toContain("paz");
      // El título de arriba no cambia: cuenta todas las citas del libro.
      expect(
        screen.getByRole("heading", { name: "Citas (2)" }),
      ).toBeInTheDocument();
    });
  });

  describe("When nothing in the book matches", () => {
    it("Then it says so, and the field stays to try another word", async () => {
      server.use(
        http.get(`${baseUrl}/quotes`, ({ request }) => {
          const hasSearch = new URL(request.url).searchParams.has("search");

          return HttpResponse.json({
            items: hasSearch ? [] : [quote("q1", "Primera")],
            nextCursor: null,
            total: hasSearch ? 0 : 1,
          });
        }),
      );

      renderRoutes(routes, ["/library/book-1/quotes?search=zzz"]);

      expect(
        await screen.findByText("Ninguna cita coincide"),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("searchbox", {
          name: "Buscar en las citas de este libro",
        }),
      ).toHaveValue("zzz");
    });
  });

  describe("When the book has no quotes", () => {
    it("Then there is no search field", async () => {
      server.use(
        http.get(`${baseUrl}/quotes`, () =>
          HttpResponse.json({ items: [], nextCursor: null, total: 0 }),
        ),
      );

      renderRoutes(routes, ["/library/book-1/quotes"]);

      await screen.findByRole("heading", { name: "Citas" });
      await screen.findByText("1984");
      expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    });
  });
});
