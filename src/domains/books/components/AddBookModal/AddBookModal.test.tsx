import { useState } from "react";
import { screen, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import AppLayout from "../../../../components/navigation/AppLayout/AppLayout";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import AddBookModal from "./AddBookModal";

const detectMock = vi.hoisted(() => vi.fn());

vi.mock("../../scanner/loadBarcodeDetector", () => ({
  loadBarcodeDetector: () => Promise.resolve({ detect: detectMock }),
}));

const baseUrl = import.meta.env.VITE_API_URL ?? "";

const routes = [
  {
    element: <AppLayout />,
    children: [{ path: "/library", element: <p>Contenido de biblioteca</p> }],
  },
  { path: "/library/:bookId", element: <p>Ficha del libro</p> },
  { path: "/wishlist", element: <p>Lista de deseos</p> },
];

// El modo «Lista de deseos» lo abre la pantalla de la lista, que lleva su modal.
const WishlistModalHost = () => {
  const [isOpen, setIsOpen] = useState(true);

  return isOpen ? (
    <AddBookModal mode="wishlist" onClose={() => setIsOpen(false)} />
  ) : null;
};

const externalBook = {
  isbn: "9788437604947",
  title: "Cien años de soledad",
  authors: ["Gabriel García Márquez"],
  publisher: "Cátedra",
};

const apiError = (status: number, code: string) =>
  HttpResponse.json({ error: { code, message: "mensaje" } }, { status });

const mockLookup = (book: Record<string, unknown> = externalBook) =>
  server.use(
    http.get(`${baseUrl}/books/lookup-isbn`, () => HttpResponse.json({ book })),
  );

const openIsbnStep = async (user: ReturnType<typeof renderRoutes>["user"]) => {
  await user.click(screen.getByRole("button", { name: "Añadir libro" }));
  await user.click(screen.getByRole("button", { name: "Escribir ISBN" }));
};

describe("Given the add book flow", () => {
  beforeEach(() => {
    document.cookie = "csrfToken=csrf-123";
  });

  describe("When the user taps the bookmark button", () => {
    it("Then the dialog opens and closing it leaves the screen as it was", async () => {
      const { user, router } = renderRoutes(routes, ["/library"]);

      await user.click(screen.getByRole("button", { name: "Añadir libro" }));

      expect(
        screen.getByRole("dialog", { name: "Añade un libro" }),
      ).toBeInTheDocument();
      expect(router.state.location.search).toBe("?modal=add-book");

      await user.click(screen.getByRole("button", { name: "Cerrar" }));

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(router.state.location.search).toBe("");
    });
  });

  describe("When the user writes an ISBN with a wrong check digit", () => {
    it("Then it shows the error and does not call the API", async () => {
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);

      await user.type(screen.getByLabelText("ISBN"), "9788437604948");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));

      expect(screen.getByText(/El ISBN no es válido/)).toBeInTheDocument();
    });
  });

  describe("When no provider knows the ISBN", () => {
    it("Then it says no book was found", async () => {
      server.use(
        http.get(`${baseUrl}/books/lookup-isbn`, () =>
          apiError(404, "ISBN_NOT_FOUND"),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);

      await user.type(screen.getByLabelText("ISBN"), "978-84-376-0494-7");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "No hemos encontrado ningún libro con el ISBN 9788437604947.",
      );
    });
  });

  describe("When a valid ISBN is found and the user saves it as reading", () => {
    it("Then it posts the confirmed data with that status and opens the book page", async () => {
      mockLookup({
        ...externalBook,
        coverUrl: "https://books.google.com/c.jpg",
        coverSource: "google_books",
      });
      let body: unknown;
      server.use(
        http.post(`${baseUrl}/books`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(
            {
              book: { ...externalBook, id: "book-1" },
              ejemplar: {
                id: "e-1",
                bookId: "book-1",
                status: "reading",
                createdAt: "2026-10-20T10:00:00.000Z",
              },
            },
            { status: 201 },
          );
        }),
      );
      const { user, router } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);

      await user.type(screen.getByLabelText("ISBN"), "9788437604947");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));
      expect(await screen.findByText("Confirma los datos")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Pendiente" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await user.click(screen.getByRole("button", { name: "Leyendo" }));
      await user.click(
        screen.getByRole("button", { name: "Añadir a mi biblioteca" }),
      );

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(router.state.location.pathname).toBe("/library/book-1");
      expect(screen.getByText("Ficha del libro")).toBeInTheDocument();
      expect(body).toMatchObject({
        isbn: "9788437604947",
        title: "Cien años de soledad",
        authors: ["Gabriel García Márquez"],
        publisher: "Cátedra",
        coverUrl: "https://books.google.com/c.jpg",
        coverSource: "google_books",
        status: "reading",
      });
    });
  });

  describe("When the provider gives no publisher", () => {
    it("Then it asks for it and does not save without it", async () => {
      mockLookup({
        title: "Cien años de soledad",
        authors: ["GGM"],
        isbn: "9788437604947",
      });
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);
      await user.type(screen.getByLabelText("ISBN"), "9788437604947");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));
      // Sin editorial ni portada es una ficha pobre: se ofrece completarla.
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({ results: [] }),
        ),
      );
      await user.click(
        await screen.findByRole("button", {
          name: "Ninguno, seguir con estos datos",
        }),
      );

      await user.click(
        await screen.findByRole("button", { name: "Añadir a mi biblioteca" }),
      );

      expect(screen.getByLabelText("Editorial")).toBeInvalid();
      expect(screen.getByText("Escribe la editorial")).toBeInTheDocument();
    });
  });

  describe("When the ISBN is known but its record has almost no data", () => {
    const poorBook = {
      isbn: "9791387748791",
      title: "El pensamiento musical",
      authors: [],
      publishedYear: 2024,
    };
    const fullBook = {
      isbn: "9788418733000",
      title: "El pensamiento musical",
      authors: ["Susan Rogers", "Ogi Ogas"],
      publisher: "Blackie Books",
      coverUrl: "https://books.google.com/full.jpg",
      coverSource: "google_books",
    };

    const searchPoorIsbn = async (
      user: ReturnType<typeof renderRoutes>["user"],
    ) => {
      await openIsbnStep(user);
      await user.type(screen.getByLabelText("ISBN"), "9791387748791");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));
    };

    it("Then it offers the records found by title and saves the chosen one with the original ISBN and its cover", async () => {
      mockLookup(poorBook);
      let body: unknown;
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({
            results: [
              { book: fullBook },
              { book: { title: "Otro", authors: ["Alguien"] } },
            ],
          }),
        ),
        http.post(`${baseUrl}/books`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(
            {
              book: { ...fullBook, id: "book-9" },
              ejemplar: {
                id: "e-9",
                bookId: "book-9",
                status: "pending",
                createdAt: "2026-11-24T10:00:00.000Z",
              },
            },
            { status: 201 },
          );
        }),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);
      await user.type(screen.getByLabelText("ISBN"), "9791387748791");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));

      expect(await screen.findByText("Completa los datos")).toBeInTheDocument();
      await user.click(
        await screen.findByRole("button", { name: /Blackie Books/ }),
      );

      expect(await screen.findByText("Confirma los datos")).toBeInTheDocument();
      // Ficha completa: solo se confirma, sin campos.
      expect(screen.getByText("Susan Rogers, Ogi Ogas")).toBeInTheDocument();
      expect(screen.queryByLabelText("Editorial")).not.toBeInTheDocument();
      await user.click(
        screen.getByRole("button", { name: "Añadir a mi biblioteca" }),
      );
      await waitFor(() => expect(body).toBeDefined());
      expect(body).toMatchObject({
        isbn: "9791387748791",
        authors: ["Susan Rogers", "Ogi Ogas"],
        publisher: "Blackie Books",
        publishedYear: 2024,
        coverUrl: "https://books.google.com/full.jpg",
        coverSource: "google_books",
      });
    });

    it("Then it lets the user keep the data it had and fill in the rest", async () => {
      mockLookup(poorBook);
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({ results: [{ book: fullBook }] }),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);

      await searchPoorIsbn(user);
      await user.click(
        await screen.findByRole("button", {
          name: "Ninguno, seguir con estos datos",
        }),
      );

      expect(await screen.findByText("Confirma los datos")).toBeInTheDocument();
      expect(screen.getByLabelText("Autor/a")).toBeInTheDocument();
      expect(screen.getByLabelText("Editorial")).toBeInTheDocument();
    });

    it("Then it only shows the loading while searching and then the message and the records together", async () => {
      mockLookup(poorBook);
      server.use(
        http.get(`${baseUrl}/books/search-external`, async () => {
          await delay(50);
          return HttpResponse.json({ results: [{ book: fullBook }] });
        }),
      );
      const { user } = renderRoutes(routes, ["/library"]);

      await searchPoorIsbn(user);

      expect(await screen.findByText("Buscando fichas…")).toBeInTheDocument();
      expect(screen.queryByText(/Esta edición tiene pocos datos/)).toBeNull();
      expect(
        await screen.findByText(/Esta edición tiene pocos datos/),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Blackie Books/ }),
      ).toBeInTheDocument();
      expect(screen.queryByText("Buscando fichas…")).toBeNull();
    });

    describe("and only the cover is missing", () => {
      const noCoverBook = {
        isbn: "9788448025434",
        title: "Las chicas son rockeras",
        authors: ["Miguel Ángel Bargueño"],
        publisher: "Libros Cúpula",
      };

      it("Then it offers records with a cover and keeps the data of the edition", async () => {
        mockLookup(noCoverBook);
        server.use(
          http.get(`${baseUrl}/books/search-external`, () =>
            HttpResponse.json({
              results: [
                { book: noCoverBook },
                {
                  book: {
                    isbn: "9788448025489",
                    title: "Las chicas son rockeras",
                    authors: ["M. A. Bargueño"],
                    publisher: "Otra editorial",
                    coverUrl: "https://books.google.com/other.jpg",
                    coverSource: "google_books",
                  },
                },
              ],
            }),
          ),
        );
        let body: unknown;
        server.use(
          http.post(`${baseUrl}/books`, async ({ request }) => {
            body = await request.json();
            return HttpResponse.json(
              {
                book: { ...noCoverBook, id: "book-7" },
                ejemplar: {
                  id: "e-7",
                  bookId: "book-7",
                  status: "pending",
                  createdAt: "2026-11-25T10:00:00.000Z",
                },
              },
              { status: 201 },
            );
          }),
        );
        const { user } = renderRoutes(routes, ["/library"]);
        await openIsbnStep(user);
        await user.type(screen.getByLabelText("ISBN"), "9788448025434");
        await user.click(screen.getByRole("button", { name: "Buscar libro" }));

        expect(
          await screen.findByText(/No hemos encontrado la portada/),
        ).toBeInTheDocument();
        // La ficha con el mismo ISBN no se ofrece.
        expect(
          screen.getAllByRole("button", { name: /Las chicas/ }),
        ).toHaveLength(1);
        await user.click(
          screen.getByRole("button", { name: /Otra editorial/ }),
        );
        await user.click(
          await screen.findByRole("button", { name: "Añadir a mi biblioteca" }),
        );

        await waitFor(() => expect(body).toBeDefined());
        expect(body).toMatchObject({
          isbn: "9788448025434",
          authors: ["Miguel Ángel Bargueño"],
          publisher: "Libros Cúpula",
          coverUrl: "https://books.google.com/other.jpg",
          coverSource: "google_books",
        });
      });

      it("Then it goes straight to confirm when no record has a cover", async () => {
        mockLookup(noCoverBook);
        server.use(
          http.get(`${baseUrl}/books/search-external`, () =>
            HttpResponse.json({ results: [{ book: noCoverBook }] }),
          ),
        );
        const { user } = renderRoutes(routes, ["/library"]);
        await openIsbnStep(user);
        await user.type(screen.getByLabelText("ISBN"), "9788448025434");
        await user.click(screen.getByRole("button", { name: "Buscar libro" }));

        expect(
          await screen.findByText("Confirma los datos"),
        ).toBeInTheDocument();
        expect(screen.getByText("Libros Cúpula")).toBeInTheDocument();
      });
    });

    it("Then it says when no other record has that title", async () => {
      mockLookup(poorBook);
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({ results: [] }),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);

      await searchPoorIsbn(user);

      expect(
        await screen.findByText(
          "No hemos encontrado otras fichas con ese título.",
        ),
      ).toBeInTheDocument();
    });
  });

  describe("When the server rejects a field that is not on screen", () => {
    it("Then the error shows next to the save button", async () => {
      mockLookup();
      server.use(
        http.post(`${baseUrl}/books`, () =>
          HttpResponse.json(
            {
              error: {
                code: "VALIDATION_ERROR",
                message: "El idioma no es válido",
                field: "language",
              },
            },
            { status: 400 },
          ),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);
      await user.type(screen.getByLabelText("ISBN"), "9788437604947");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));

      await user.click(
        await screen.findByRole("button", { name: "Añadir a mi biblioteca" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "El idioma no es válido",
      );
    });
  });

  describe("When the book comes from the catalog with all its data", () => {
    it("Then the data can only be confirmed and the catalog data is the one sent", async () => {
      mockLookup();
      let body: unknown;
      server.use(
        http.post(`${baseUrl}/books`, async ({ request }) => {
          body = await request.json();
          return apiError(409, "BOOK_ALREADY_IN_LIBRARY");
        }),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);
      await user.type(screen.getByLabelText("ISBN"), "9788437604947");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));

      await screen.findByText("Confirma los datos");
      expect(
        screen.queryByRole("button", { name: "Editar datos del libro" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Título")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Más detalles" }),
      ).not.toBeInTheDocument();
      await user.click(
        screen.getByRole("button", { name: "Añadir a mi biblioteca" }),
      );

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Este libro ya está en tu biblioteca.",
      );
      expect(body).toMatchObject({
        title: "Cien años de soledad",
        publisher: "Cátedra",
      });
    });
  });

  describe("When the user adds a book manually", () => {
    it("Then it asks for title, author and publisher and posts a book without ISBN", async () => {
      let body: unknown;
      server.use(
        http.post(`${baseUrl}/books`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json(
            {
              book: { ...externalBook, id: "book-1" },
              ejemplar: {
                id: "e-1",
                bookId: "book-1",
                status: "pending",
                createdAt: "2026-10-20T10:00:00.000Z",
              },
            },
            { status: 201 },
          );
        }),
      );
      const { user, router } = renderRoutes(routes, ["/library"]);
      await user.click(screen.getByRole("button", { name: "Añadir libro" }));
      await user.click(
        screen.getByRole("button", { name: "Añadir manualmente" }),
      );

      await user.click(
        screen.getByRole("button", { name: "Añadir a mi biblioteca" }),
      );
      expect(screen.getByText("Escribe el título")).toBeInTheDocument();
      expect(
        screen.getByText("Escribe al menos un autor/a"),
      ).toBeInTheDocument();
      expect(screen.getByText("Escribe la editorial")).toBeInTheDocument();
      expect(body).toBeUndefined();

      await user.type(screen.getByLabelText("Título"), "Libro raro");
      await user.type(screen.getByLabelText("Autor/a"), "Alguien, Otra");
      await user.type(screen.getByLabelText("Editorial"), "Editorial X");
      await user.click(
        screen.getByRole("button", { name: "Añadir a mi biblioteca" }),
      );

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(router.state.location.pathname).toBe("/library/book-1");
      expect(body).toEqual({
        title: "Libro raro",
        authors: ["Alguien", "Otra"],
        publisher: "Editorial X",
        status: "pending",
      });
    });
  });

  describe("When the ISBN lookup fails because the book is not found", () => {
    it("Then it offers the manual entry keeping the typed ISBN", async () => {
      server.use(
        http.get(`${baseUrl}/books/lookup-isbn`, () =>
          apiError(404, "ISBN_NOT_FOUND"),
        ),
      );
      let body: unknown;
      server.use(
        http.post(`${baseUrl}/books`, async ({ request }) => {
          body = await request.json();
          return apiError(409, "BOOK_ALREADY_IN_LIBRARY");
        }),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);
      await user.type(screen.getByLabelText("ISBN"), "978-84-376-0494-7");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));

      await user.click(
        await screen.findByRole("button", { name: "Añadir manualmente" }),
      );
      await user.type(screen.getByLabelText("Título"), "Libro");
      await user.type(screen.getByLabelText("Autor/a"), "Autor");
      await user.type(screen.getByLabelText("Editorial"), "Editorial");
      await user.click(
        screen.getByRole("button", { name: "Añadir a mi biblioteca" }),
      );

      await screen.findByRole("alert");
      expect(body).toMatchObject({ isbn: "9788437604947" });
    });
  });

  describe("When the lookup fails because of the rate limit", () => {
    it("Then it does not offer the manual entry", async () => {
      server.use(
        http.get(`${baseUrl}/books/lookup-isbn`, () =>
          apiError(429, "RATE_LIMITED"),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);

      await user.type(screen.getByLabelText("ISBN"), "9788437604947");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));

      await screen.findByRole("alert");
      expect(
        screen.queryByRole("button", { name: "Añadir manualmente" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user searches by title or author", () => {
    const openSearchStep = async (
      user: ReturnType<typeof renderRoutes>["user"],
    ) => {
      await user.click(screen.getByRole("button", { name: "Añadir libro" }));
      await user.click(
        screen.getByRole("button", { name: "Buscar por título o autor/a" }),
      );
    };

    it("Then it searches once, after typing stops and with at least 3 letters", async () => {
      const queries: (string | null)[] = [];
      server.use(
        http.get(`${baseUrl}/books/search-external`, ({ request }) => {
          queries.push(new URL(request.url).searchParams.get("q"));
          return HttpResponse.json({ results: [{ book: externalBook }] });
        }),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openSearchStep(user);

      await user.type(screen.getByLabelText("Título o autor/a"), "ci");
      await new Promise((resolve) => setTimeout(resolve, 600));
      expect(queries).toEqual([]);

      await user.type(screen.getByLabelText("Título o autor/a"), "en");
      await screen.findByRole("button", { name: /Cien años de soledad/ });
      expect(queries).toEqual(["cien"]);
    });

    it("Then it says the search is slow only when it takes longer than usual", async () => {
      server.use(
        http.get(`${baseUrl}/books/search-external`, async () => {
          await new Promise((resolve) => setTimeout(resolve, 4500));
          return HttpResponse.json({ results: [{ book: externalBook }] });
        }),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openSearchStep(user);

      await user.type(screen.getByLabelText("Título o autor/a"), "cien");

      expect(await screen.findByText("Buscando…")).toBeInTheDocument();
      expect(
        await screen.findByText(
          "Está tardando un poco más de lo habitual. Seguimos buscando…",
          {},
          { timeout: 5000 },
        ),
      ).toBeInTheDocument();
      await screen.findByRole("button", { name: /Cien años de soledad/ });
      expect(
        screen.queryByText(/Está tardando un poco más/),
      ).not.toBeInTheDocument();
    }, 15000);

    it("Then each result shows its publisher and year to tell the editions apart", async () => {
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({
            results: [
              {
                book: {
                  isbn: "9788494218514",
                  title: "María República",
                  authors: ["Agustin Gomez-Arcos"],
                  publisher: "Cabaret Voltaire",
                  publishedYear: 2014,
                },
              },
              {
                book: {
                  isbn: "9782020065610",
                  title: "Maria Republica",
                  authors: ["Agustin Gomez-Arcos"],
                  publisher: "Seuil",
                  publishedYear: 1983,
                },
              },
            ],
          }),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openSearchStep(user);

      await user.type(screen.getByLabelText("Título o autor/a"), "maria");

      expect(
        await screen.findByText("Cabaret Voltaire · 2014"),
      ).toBeInTheDocument();
      expect(screen.getByText("Seuil · 1983")).toBeInTheDocument();
    });

    it("Then picking a result without publisher asks for it, and going back keeps the search", async () => {
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({
            results: [
              {
                book: {
                  title: "Rayuela",
                  authors: ["Julio Cortázar"],
                  coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
                  coverSource: "open_library",
                },
              },
            ],
          }),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openSearchStep(user);
      await user.type(screen.getByLabelText("Título o autor/a"), "rayuela");

      await user.click(await screen.findByRole("button", { name: /Rayuela/ }));

      expect(screen.getByText("Confirma los datos")).toBeInTheDocument();
      expect(screen.getByLabelText("Editorial")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Volver" }));

      expect(screen.getByLabelText("Título o autor/a")).toHaveValue("rayuela");
    });

    it("Then picking a result with ISBN but no publisher completes it from the ISBN lookup", async () => {
      const lookedUp: (string | null)[] = [];
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({
            results: [
              {
                book: {
                  isbn: "9788437604947",
                  title: "Rayuela",
                  authors: ["Julio Cortázar"],
                },
              },
            ],
          }),
        ),
        http.get(`${baseUrl}/books/lookup-isbn`, ({ request }) => {
          lookedUp.push(new URL(request.url).searchParams.get("isbn"));
          return HttpResponse.json({
            book: {
              isbn: "9788437604947",
              title: "Rayuela",
              authors: ["Julio Cortázar"],
              publisher: "Cátedra",
            },
          });
        }),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openSearchStep(user);
      await user.type(screen.getByLabelText("Título o autor/a"), "rayuela");

      await user.click(await screen.findByRole("button", { name: /Rayuela/ }));

      expect(await screen.findByText("Confirma los datos")).toBeInTheDocument();
      // Con la editorial ya completada no hay que pedirla: se muestra como dato.
      expect(screen.getByText("Cátedra")).toBeInTheDocument();
      expect(screen.queryByLabelText("Editorial")).not.toBeInTheDocument();
      expect(lookedUp).toEqual(["9788437604947"]);
    });

    it("Then if completing it fails, the result is still picked with what it had", async () => {
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({
            results: [
              {
                book: {
                  isbn: "9788437604947",
                  title: "Rayuela",
                  authors: ["Julio Cortázar"],
                },
              },
            ],
          }),
        ),
        http.get(`${baseUrl}/books/lookup-isbn`, () =>
          apiError(502, "BOOK_PROVIDER_UNAVAILABLE"),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openSearchStep(user);
      await user.type(screen.getByLabelText("Título o autor/a"), "rayuela");

      await user.click(await screen.findByRole("button", { name: /Rayuela/ }));

      expect(await screen.findByText("Confirma los datos")).toBeInTheDocument();
      expect(screen.getByLabelText("Editorial")).toHaveValue("");
    });

    it("Then no results offer the manual entry", async () => {
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          HttpResponse.json({ results: [] }),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openSearchStep(user);

      await user.type(screen.getByLabelText("Título o autor/a"), "zzzzz");

      expect(
        await screen.findByText(
          "No hemos encontrado ningún libro con esa búsqueda.",
        ),
      ).toBeInTheDocument();
      await user.click(
        screen.getByRole("button", { name: "Añadir manualmente" }),
      );
      expect(screen.getByText("Añade los datos")).toBeInTheDocument();
    });

    it("Then unavailable providers show the error with the manual entry", async () => {
      server.use(
        http.get(`${baseUrl}/books/search-external`, () =>
          apiError(502, "BOOK_PROVIDER_UNAVAILABLE"),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openSearchStep(user);

      await user.type(screen.getByLabelText("Título o autor/a"), "rayuela");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "catálogos de libros",
      );
      expect(
        screen.getByRole("button", { name: "Añadir manualmente" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the device has a camera", () => {
    const stubCamera = () => {
      const stopTrack = vi.fn();
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: vi
            .fn()
            .mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] }),
          enumerateDevices: vi.fn().mockResolvedValue([{ kind: "videoinput" }]),
        },
        configurable: true,
      });
      HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
    };
    afterEach(() =>
      Object.defineProperty(navigator, "mediaDevices", {
        value: undefined,
        configurable: true,
      }),
    );

    it("Then it offers to scan, and a scanned ISBN is looked up and confirmed", async () => {
      stubCamera();
      detectMock.mockResolvedValue([{ rawValue: "9788437604947" }]);
      mockLookup();
      const { user } = renderRoutes(routes, ["/library"]);
      await user.click(screen.getByRole("button", { name: "Añadir libro" }));

      await user.click(
        await screen.findByRole("button", {
          name: "Escanear código de barras",
        }),
      );

      expect(
        await screen.findByText("Confirma los datos", {}, { timeout: 4000 }),
      ).toBeInTheDocument();
      expect(screen.getByText("Cien años de soledad")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Volver" }));

      expect(screen.getByLabelText("ISBN")).toHaveValue("9788437604947");
    });
  });

  describe("When the camera reads an ISBN that no provider knows", () => {
    it("Then it says the code was read, so the user knows the scan worked", async () => {
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: vi
            .fn()
            .mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }),
          enumerateDevices: vi.fn().mockResolvedValue([{ kind: "videoinput" }]),
        },
        configurable: true,
      });
      HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
      detectMock.mockResolvedValue([{ rawValue: "9788437604947" }]);
      server.use(
        http.get(`${baseUrl}/books/lookup-isbn`, () =>
          apiError(404, "ISBN_NOT_FOUND"),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await user.click(screen.getByRole("button", { name: "Añadir libro" }));

      await user.click(
        await screen.findByRole("button", {
          name: "Escanear código de barras",
        }),
      );

      expect(
        await screen.findByText(
          "Hemos leído el ISBN 9788437604947, pero ese libro no aparece en los catálogos.",
          {},
          { timeout: 4000 },
        ),
      ).toBeInTheDocument();
      Object.defineProperty(navigator, "mediaDevices", {
        value: undefined,
        configurable: true,
      });
    });
  });

  describe("When the device has no camera", () => {
    it("Then it does not offer to scan", async () => {
      const { user } = renderRoutes(routes, ["/library"]);

      await user.click(screen.getByRole("button", { name: "Añadir libro" }));

      expect(
        screen.queryByRole("button", { name: "Escanear código de barras" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Escribir ISBN" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user saves a found book in the wishlist from the normal flow", () => {
    it("Then it posts it to the wishlist without a reading status or a note and takes the user to the wishlist", async () => {
      mockLookup();
      let body: Record<string, unknown> | null = null;
      server.use(
        http.post(`${baseUrl}/wishlist`, async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(
            {
              item: {
                id: "item-1",
                book: { ...externalBook, id: "book-1" },
                createdAt: "2026-10-27T10:00:00.000Z",
              },
            },
            { status: 201 },
          );
        }),
      );
      const { user, router } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);

      await user.type(screen.getByLabelText("ISBN"), "9788437604947");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));
      await screen.findByText("Confirma los datos");
      await user.click(
        screen.getByRole("button", { name: "Añadir a la lista de deseos" }),
      );

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(router.state.location.pathname).toBe("/wishlist");
      expect(body).toMatchObject({
        isbn: "9788437604947",
        title: "Cien años de soledad",
      });
      expect(body).not.toHaveProperty("status");
      expect(body).not.toHaveProperty("note");
    });
  });

  describe("When the book is already in the wishlist", () => {
    it("Then it says so and keeps the dialog open", async () => {
      mockLookup();
      server.use(
        http.post(`${baseUrl}/wishlist`, () =>
          apiError(409, "BOOK_ALREADY_IN_WISHLIST"),
        ),
      );
      const { user } = renderRoutes(routes, ["/library"]);
      await openIsbnStep(user);
      await user.type(screen.getByLabelText("ISBN"), "9788437604947");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));
      await screen.findByText("Confirma los datos");

      await user.click(
        screen.getByRole("button", { name: "Añadir a la lista de deseos" }),
      );

      expect(
        await screen.findByText("Este libro ya está en tu lista de deseos."),
      ).toBeInTheDocument();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
  });

  describe("When the flow is opened to write down a book in the wishlist", () => {
    it("Then it has its own title, no reading status, a note and a read-only catalog book", async () => {
      mockLookup();
      let body: Record<string, unknown> | null = null;
      server.use(
        http.post(`${baseUrl}/wishlist`, async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json(
            {
              item: {
                id: "item-1",
                book: { ...externalBook, id: "book-1" },
                note: "Regalo",
                createdAt: "2026-10-27T10:00:00.000Z",
              },
            },
            { status: 201 },
          );
        }),
      );
      const { user } = renderRoutes(
        [{ path: "/wishlist", element: <WishlistModalHost /> }],
        ["/wishlist"],
      );
      expect(
        await screen.findByRole("heading", {
          name: "Añade a tu lista de deseos",
        }),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Escribir ISBN" }));

      await user.type(screen.getByLabelText("ISBN"), "9788437604947");
      await user.click(screen.getByRole("button", { name: "Buscar libro" }));
      await screen.findByText("Confirma los datos");
      expect(
        screen.queryByRole("button", { name: "Pendiente" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Editar datos del libro" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Añadir a mi biblioteca" }),
      ).not.toBeInTheDocument();
      await user.type(screen.getByLabelText("Nota (opcional)"), "Regalo");
      await user.click(
        screen.getByRole("button", { name: "Añadir a la lista de deseos" }),
      );

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(body).toMatchObject({
        note: "Regalo",
        title: "Cien años de soledad",
      });
      expect(body).not.toHaveProperty("status");
    });
  });
});
