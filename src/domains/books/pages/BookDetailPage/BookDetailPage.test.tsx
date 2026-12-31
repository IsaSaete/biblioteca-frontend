import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import BookDetailPage from "./BookDetailPage";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [
  { path: "/library", element: <p>Biblioteca</p> },
  { path: "/library/:bookId", element: <BookDetailPage /> },
];

const entry = (overrides?: object) => ({
  book: {
    id: "book-1",
    title: "El mundo amarillo",
    authors: ["Albert Espinosa"],
    publisher: "Debolsillo",
    publishedYear: 2012,
    pageCount: 170,
    language: "es",
    synopsis: "Una historia real.",
  },
  ejemplar: {
    id: "ejemplar-1",
    bookId: "book-1",
    status: "reading",
    overrides,
    createdAt: "2026-10-20T10:00:00.000Z",
  },
});

// Las sugerencias de etiquetas salen de la biblioteca cargada.
const mockLibrary = (items: object[] = []) =>
  server.use(
    http.get(`${baseUrl}/books`, () =>
      HttpResponse.json({ items, nextCursor: null }),
    ),
  );

beforeEach(() => mockLibrary());

describe("Given the book detail page", () => {
  describe("When the book loads", () => {
    it("Then the tab title is the book title", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      renderRoutes(routes, ["/library/book-1"]);

      await waitFor(() =>
        expect(document.title).toBe("El mundo amarillo | Glosa"),
      );
    });
  });

  describe("When the book loads", () => {
    it("Then it shows its data, status and synopsis", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      renderRoutes(routes, ["/library/book-1"]);

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "El mundo amarillo",
        }),
      ).toBeInTheDocument();
      expect(screen.getByText("Albert Espinosa")).toBeInTheDocument();
      expect(screen.getByRole("radio", { name: "Leyendo" })).toBeChecked();
      expect(
        screen.getByRole("radio", { name: "Pendiente" }),
      ).not.toBeChecked();
      expect(
        screen.getByText("Debolsillo · 2012 · 170 páginas · Español"),
      ).toBeInTheDocument();
      expect(screen.getByText("Una historia real.")).toBeInTheDocument();
    });
  });

  describe("When the book has genres", () => {
    it("Then it shows them under its data", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(entry({ categories: ["Novela", "Ficción"] })),
        ),
      );

      renderRoutes(routes, ["/library/book-1"]);

      expect(await screen.findByText("Novela · Ficción")).toBeInTheDocument();
    });
  });

  describe("When the ejemplar overrides the title", () => {
    it("Then it shows the override", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(entry({ title: "Mi título" })),
        ),
      );

      renderRoutes(routes, ["/library/book-1"]);

      expect(
        await screen.findByRole("heading", { level: 1, name: "Mi título" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the ejemplar has tags and personal data", () => {
    it("Then it lists the tags and the filled rows of the copy data", async () => {
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...base,
            ejemplar: {
              ...base.ejemplar,
              tags: ["clásicos", "regalos"],
              location: "Salón",
              format: "pocket",
              acquisitionDate: "2026-05-01",
            },
          }),
        ),
      );

      renderRoutes(routes, ["/library/book-1"]);

      expect(
        within(
          await screen.findByRole("list", { name: "Etiquetas" }),
        ).getAllByRole("listitem"),
      ).toHaveLength(2);
      expect(screen.getByText("Clásicos")).toBeInTheDocument();
      expect(screen.getByText("Salón")).toBeInTheDocument();
      expect(screen.getByText("Bolsillo")).toBeInTheDocument();
      expect(screen.getByText("1 de mayo de 2026")).toBeInTheDocument();
      expect(screen.queryByText("Procedencia")).not.toBeInTheDocument();
    });
  });

  describe("When the ejemplar has no personal data", () => {
    it("Then the copy section says so instead of showing empty rows", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      renderRoutes(routes, ["/library/book-1"]);

      expect(
        await screen.findByText("Todavía no has añadido datos de tu ejemplar."),
      ).toBeInTheDocument();
    });
  });

  describe("When the user marks the book as favorite", () => {
    it("Then it sends the change and shows the star as pressed", async () => {
      let body: unknown;
      let favorite = false;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...entry(),
            ejemplar: { ...entry().ejemplar, favorite },
          }),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          favorite = true;
          return HttpResponse.json({
            ejemplar: { ...entry().ejemplar, favorite },
          });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Añadir a favoritos" }),
      );

      expect(
        await screen.findByRole("button", { name: "Quitar de favoritos" }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(body).toEqual({ favorite: true });
    });
  });

  describe("When saving the favorite fails", () => {
    it("Then the star goes back and an error is shown", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...entry(),
            ejemplar: { ...entry().ejemplar, favorite: false },
          }),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, () =>
          HttpResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Error" } },
            { status: 500 },
          ),
        ),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Añadir a favoritos" }),
      );

      expect(
        await screen.findByText(
          "No se pudo guardar el cambio. Inténtalo de nuevo.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Añadir a favoritos" }),
      ).toHaveAttribute("aria-pressed", "false");
    });
  });

  describe("When the user changes the reading status", () => {
    it("Then every status is on view, the current one is checked, and the new one is sent", async () => {
      let body: unknown;
      let status = "reading";
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...entry(),
            ejemplar: { ...entry().ejemplar, status },
          }),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          status = "read";
          return HttpResponse.json({
            ejemplar: { ...entry().ejemplar, status },
          });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      expect(
        await screen.findByRole("radio", { name: "Leyendo" }),
      ).toBeChecked();
      await user.click(screen.getByRole("radio", { name: "Leído" }));

      await waitFor(() =>
        expect(screen.getByRole("radio", { name: "Leído" })).toBeChecked(),
      );
      expect(body).toEqual({ status: "read" });
    });
  });

  describe("When the user edits the data of the copy", () => {
    it("Then it sends the filled fields and clears the empty ones", async () => {
      let body: unknown;
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...base,
            ejemplar: { ...base.ejemplar, location: "Salón", notes: "Viejo" },
          }),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ ejemplar: base.ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Editar datos",
        }),
      );
      await user.clear(screen.getByLabelText("Notas"));
      await user.selectOptions(screen.getByLabelText("Formato"), "pocket");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(body).toEqual({ format: "pocket", notes: null });
      expect(
        await screen.findByRole("button", {
          name: "Editar datos",
        }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user cancels editing the copy data", () => {
    it("Then nothing is sent and the data is shown again", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Editar datos",
        }),
      );
      await user.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(
        screen.getByRole("button", { name: "Editar datos" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user adds a tag", () => {
    it("Then it sends the whole list with the new one", async () => {
      let body: unknown;
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...base,
            ejemplar: { ...base.ejemplar, tags: ["clásicos"] },
          }),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ ejemplar: base.ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Editar datos",
        }),
      );
      await user.type(
        screen.getByLabelText("Añadir etiqueta"),
        "  regalos {enter}",
      );
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(body).toMatchObject({ tags: ["clásicos", "regalos"] });
    });
  });

  describe("When the user types a tag but saves without adding it", () => {
    it("Then the typed text is saved as a tag, so it is not lost", async () => {
      let body: unknown;
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...base,
            ejemplar: { ...base.ejemplar, tags: ["clásicos"] },
          }),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ ejemplar: base.ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );
      await user.type(screen.getByLabelText("Añadir etiqueta"), "regalos");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() =>
        expect(body).toMatchObject({ tags: ["clásicos", "regalos"] }),
      );
    });
  });

  describe("When the user puts the book in a collection", () => {
    it("Then the editor lists the collections and sends the chosen one", async () => {
      let body: unknown;
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(base)),
        http.get(`${baseUrl}/collections`, () =>
          HttpResponse.json({
            items: [
              { id: "col-1", name: "Política", count: 2, coverUrls: [] },
              { id: "col-2", name: "Música", count: 1, coverUrls: [] },
            ],
            uncollectedCount: 1,
          }),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ ejemplar: base.ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );
      const select = await screen.findByLabelText("Colección");
      await screen.findByRole("option", { name: "Música" });
      await user.selectOptions(select, "Política");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() => expect(body).toEqual({ collectionId: "col-1" }));
    });

    it("Then «Nueva colección…» creates it and leaves it chosen", async () => {
      let created: unknown;
      let body: unknown;
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(base)),
        http.get(`${baseUrl}/collections`, () =>
          HttpResponse.json({ items: [], uncollectedCount: 1 }),
        ),
        http.post(`${baseUrl}/collections`, async ({ request }) => {
          created = await request.json();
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
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ ejemplar: base.ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );
      await user.selectOptions(
        await screen.findByLabelText("Colección"),
        "＋ Nueva colección…",
      );
      await user.type(await screen.findByLabelText("Nombre"), "Novela");
      await user.click(
        screen.getByRole("button", { name: "Crear y elegirla" }),
      );

      await waitFor(() => expect(created).toEqual({ name: "Novela" }));
      // Con la batería completa, cerrar la hoja puede tardar más de 1 s.
      await waitFor(
        () => expect(screen.queryByLabelText("Nombre")).not.toBeInTheDocument(),
        { timeout: 4000 },
      );
      await user.click(
        await screen.findByRole(
          "button",
          { name: "Guardar" },
          { timeout: 4000 },
        ),
      );

      await waitFor(() => expect(body).toEqual({ collectionId: "col-9" }));
    }, 20_000);
  });

  describe("When the user opens the editor", () => {
    it("Then the data of the copy come first, in the order they are used, and the book data after", async () => {
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...base,
            ejemplar: { ...base.ejemplar, tags: ["clásicos"] },
          }),
        ),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );

      const positions = [
        screen.getByText("Datos de tu ejemplar", { selector: "legend" }),
        screen.getByLabelText("Colección"),
        screen.getByRole("group", { name: "Etiquetas" }),
        screen.getByLabelText("Ubicación"),
        screen.getByLabelText("Formato"),
        screen.getByLabelText("Fecha de adquisición"),
        screen.getByLabelText("Notas"),
        screen.getByText("Datos del libro", { selector: "legend" }),
        screen.getByLabelText("Título"),
      ];

      positions.slice(1).forEach((element, index) => {
        // `DOCUMENT_POSITION_FOLLOWING`: el siguiente va después del anterior.
        expect(
          positions[index].compareDocumentPosition(element) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      });
    }, 20_000);
  });

  describe("When the user removes a tag", () => {
    it("Then it sends the list without it", async () => {
      let body: unknown;
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...base,
            ejemplar: { ...base.ejemplar, tags: ["clásicos", "regalos"] },
          }),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ ejemplar: base.ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Editar datos",
        }),
      );
      await user.click(
        screen.getByRole("button", { name: "Quitar la etiqueta clásicos" }),
      );
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(body).toMatchObject({ tags: ["regalos"] });
    });
  });

  describe("When the book already has five tags", () => {
    it("Then it explains the limit and offers no more", async () => {
      const base = entry();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...base,
            ejemplar: { ...base.ejemplar, tags: ["a", "b", "c", "d", "e"] },
          }),
        ),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Editar datos",
        }),
      );

      expect(
        await screen.findByText("Has llegado al máximo de 5 etiquetas."),
      ).toBeInTheDocument();
      expect(
        screen.queryByLabelText("Añadir etiqueta"),
      ).not.toBeInTheDocument();
    });
  });

  describe("When other books use tags the book does not have", () => {
    it("Then it suggests them and filters them as the user types", async () => {
      const other = entry();
      mockLibrary([
        {
          ...other,
          ejemplar: { ...other.ejemplar, tags: ["clásicos", "regalos"] },
        },
      ]);
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Editar datos",
        }),
      );
      const suggestions = await screen.findByRole("group", {
        name: "Etiquetas sugeridas",
      });
      expect(within(suggestions).getAllByRole("button")).toHaveLength(2);

      await user.type(screen.getByLabelText("Añadir etiqueta"), "reg");

      expect(within(suggestions).getAllByRole("button")).toHaveLength(1);
      expect(
        within(suggestions).getByRole("button", { name: "Regalos" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user corrects the title of the book", () => {
    it("Then it sends only that override and closes the dialog", async () => {
      let body: unknown;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ ejemplar: entry().ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );
      const title = screen.getByLabelText("Título");
      await user.clear(title);
      await user.type(title, "Mi título");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(body).toEqual({ overrides: { title: "Mi título" } });
      expect(
        await screen.findByRole("button", { name: "Editar datos" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("dialog", { name: "Edita tu libro" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user saves the book data without changes", () => {
    it("Then it closes without sending anything", async () => {
      let hasPatched = false;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, () => {
          hasPatched = true;
          return HttpResponse.json({ ejemplar: entry().ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(
        screen.queryByRole("dialog", { name: "Edita tu libro" }),
      ).not.toBeInTheDocument();
      expect(hasPatched).toBe(false);
    });
  });

  describe("When the user empties the title", () => {
    it("Then it asks for it and does not send", async () => {
      let hasPatched = false;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, () => {
          hasPatched = true;
          return HttpResponse.json({ ejemplar: entry().ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );
      await user.clear(screen.getByLabelText("Título"));
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(await screen.findByText("Escribe el título")).toBeInTheDocument();
      expect(hasPatched).toBe(false);
    });
  });

  describe("When the server rejects a field of the book data", () => {
    it("Then the message appears next to that field", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, () =>
          HttpResponse.json(
            {
              error: {
                code: "VALIDATION_ERROR",
                message: "El año de publicación no es válido",
                field: "overrides.publishedYear",
              },
            },
            { status: 400 },
          ),
        ),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );
      const year = screen.getByLabelText("Año");
      await user.clear(year);
      await user.type(year, "1999");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(
        await screen.findByText("El año de publicación no es válido"),
      ).toBeInTheDocument();
    });
  });

  describe("When the user confirms deleting the book", () => {
    it("Then it deletes it and goes back to the library", async () => {
      let hasDeleted = false;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
        http.delete(`${baseUrl}/books/book-1`, () => {
          hasDeleted = true;
          return new HttpResponse(null, { status: 204 });
        }),
      );

      const { user, router } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Eliminar libro de mi biblioteca",
        }),
      );
      await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

      await screen.findByText("Biblioteca");
      expect(hasDeleted).toBe(true);
      expect(router.state.location.pathname).toBe("/library");
    });
  });

  describe("When the user cancels deleting the book", () => {
    it("Then nothing is deleted", async () => {
      let hasDeleted = false;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
        http.delete(`${baseUrl}/books/book-1`, () => {
          hasDeleted = true;
          return new HttpResponse(null, { status: 204 });
        }),
      );

      const { user, router } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Eliminar libro de mi biblioteca",
        }),
      );
      await user.click(screen.getByRole("button", { name: "Cancelar" }));

      expect(hasDeleted).toBe(false);
      expect(router.state.location.pathname).toBe("/library/book-1");
    });
  });

  describe("When deleting the book fails", () => {
    it("Then it stays on the page and shows an error", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
        http.delete(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(
            { error: { code: "INTERNAL_ERROR", message: "Error" } },
            { status: 500 },
          ),
        ),
      );

      const { user, router } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", {
          name: "Eliminar libro de mi biblioteca",
        }),
      );
      await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

      expect(
        await screen.findByText(
          "No se pudo eliminar el libro. Inténtalo de nuevo.",
        ),
      ).toBeInTheDocument();
      expect(router.state.location.pathname).toBe("/library/book-1");
    });
  });

  describe("When the book is still loading", () => {
    it("Then it shows a loading state", () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => new Promise(() => undefined)),
      );

      renderRoutes(routes, ["/library/book-1"]);

      expect(
        screen.getByRole("status", { name: "Cargando el libro" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the book is not in the user's library", () => {
    it("Then it says so instead of offering to retry", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(
            { error: { code: "BOOK_NOT_FOUND", message: "No existe" } },
            { status: 404 },
          ),
        ),
      );

      renderRoutes(routes, ["/library/book-1"]);

      expect(
        await screen.findByText("Este libro no está en tu biblioteca."),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Reintentar" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the request fails and the user retries", () => {
    it("Then it loads the book", async () => {
      let fail = true;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          fail
            ? HttpResponse.json(
                { error: { code: "INTERNAL_ERROR", message: "Error" } },
                { status: 500 },
              )
            : HttpResponse.json(entry()),
        ),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      const retry = await screen.findByRole("button", { name: "Reintentar" });
      fail = false;
      await user.click(retry);

      expect(
        await screen.findByRole("heading", { name: "El mundo amarillo" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user goes back with no previous page", () => {
    it("Then it goes to the library", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      const { user, router } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(await screen.findByRole("button", { name: "Volver" }));

      expect(router.state.location.pathname).toBe("/library");
    });
  });

  describe("When the screen is a desktop one", () => {
    it("Then deleting the book is still available, once, on the fixed identity column", async () => {
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }));
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await screen.findByRole("button", {
        name: "Eliminar libro de mi biblioteca",
      });
      expect(
        screen.getAllByRole("button", {
          name: "Eliminar libro de mi biblioteca",
        }),
      ).toHaveLength(1);
      await user.click(
        screen.getByRole("button", { name: "Eliminar libro de mi biblioteca" }),
      );

      expect(
        await screen.findByRole("button", { name: "Sí, eliminar" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the book loads", () => {
    it("Then edit and favorite sit together in the header and the data line comes before the status", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      renderRoutes(routes, ["/library/book-1"]);
      const edit = await screen.findByRole("button", { name: "Editar datos" });
      const favorite = screen.getByRole("button", {
        name: "Añadir a favoritos",
      });
      const details = screen.getByText(/Debolsillo/);
      const status = screen.getByRole("radio", { name: "Leyendo" });

      expect(edit.parentElement).toBe(favorite.parentElement);
      expect(
        details.compareDocumentPosition(status) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });
});

describe("Given a book without synopsis on its detail page", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  describe("When the user chooses to add the synopsis", () => {
    it("Then the editor opens with the cursor in the synopsis field", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json({
            ...entry(),
            book: { ...entry().book, synopsis: undefined },
          }),
        ),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Añadir sinopsis" }),
      );

      await waitFor(() =>
        expect(screen.getByRole("textbox", { name: "Sinopsis" })).toHaveFocus(),
      );
    });
  });
});

describe("Given the loan of a book on its detail page", () => {
  const lentEntry = () => ({
    ...entry(),
    ejemplar: {
      ...entry().ejemplar,
      loan: { borrowerName: "María", lentAt: "2026-11-03T10:00:00.000Z" },
    },
  });

  describe("When the book is not lent and the user lends it", () => {
    it("Then it sends the name and shows who has it and since when", async () => {
      let body: unknown;
      let lent = false;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(lent ? lentEntry() : entry()),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          lent = true;
          return HttpResponse.json({ ejemplar: lentEntry().ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Prestar este libro" }),
      );
      await user.type(
        await screen.findByLabelText("¿A quién se lo prestas?"),
        "  María ",
      );
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(await screen.findByText("María")).toBeInTheDocument();
      expect(screen.getByText(/desde el 3 de noviembre/i)).toBeInTheDocument();
      expect(body).toEqual({ loan: { borrowerName: "María" } });
    });
  });

  describe("When the name is empty", () => {
    it("Then it cannot be saved", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Prestar este libro" }),
      );
      await screen.findByLabelText("¿A quién se lo prestas?");
      await user.type(screen.getByLabelText("¿A quién se lo prestas?"), "   ");

      expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
    });
  });

  describe("When the book is lent and the user changes the name", () => {
    it("Then the dialog starts with the current name and sends the new one", async () => {
      let body: unknown;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(lentEntry()),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ ejemplar: lentEntry().ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Cambiar nombre (María)" }),
      );
      const field = await screen.findByLabelText("¿A quién se lo prestas?");
      expect(field).toHaveValue("María");
      await user.clear(field);
      await user.type(field, "Marta");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() =>
        expect(body).toEqual({ loan: { borrowerName: "Marta" } }),
      );
    });
  });

  describe("When the book is lent and the user marks it as returned", () => {
    it("Then it sends a null loan and offers to lend it again", async () => {
      let body: unknown;
      let lent = true;
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(lent ? lentEntry() : entry()),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          body = await request.json();
          lent = false;
          return HttpResponse.json({ ejemplar: entry().ejemplar });
        }),
      );

      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await user.click(
        await screen.findByRole("button", { name: "Ya me lo devolvió" }),
      );

      expect(
        await screen.findByRole("button", { name: "Prestar este libro" }),
      ).toBeInTheDocument();
      expect(body).toEqual({ loan: null });
    });
  });
});

describe("Given a book whose ejemplar has no data yet", () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  afterEach(() => {
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  describe("When the user taps Añadir datos", () => {
    it("Then the editor opens already scrolled to the ejemplar data", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );
      const { user } = renderRoutes(routes, ["/library/book-1"]);

      await user.click(
        await screen.findByRole("button", { name: "Añadir datos" }),
      );

      expect(
        await screen.findByRole("heading", { name: "Edita tu libro" }),
      ).toBeInTheDocument();
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });
  });

  describe("When the user opens the editor with the pencil", () => {
    it("Then it does not scroll, it starts at the book data", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () => HttpResponse.json(entry())),
      );
      const { user } = renderRoutes(routes, ["/library/book-1"]);

      await user.click(
        await screen.findByRole("button", { name: "Editar datos" }),
      );

      expect(
        await screen.findByRole("heading", { name: "Edita tu libro" }),
      ).toBeInTheDocument();
      expect(scrollIntoView).not.toHaveBeenCalled();
    });
  });
});

describe("Given the reading status on a slow connection", () => {
  // Una respuesta que no llega hasta que el test la suelta.
  const gate = () => {
    let release = () => {};
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    return { wait, release };
  };

  const respond = (status: string) => ({
    ...entry(),
    ejemplar: { ...entry().ejemplar, status },
  });

  const statusOf = async (request: Request) =>
    ((await request.json()) as { status: string }).status;

  describe("When the user chooses again while the first choice is being saved", () => {
    it("Then the second choice is kept and both are sent in order", async () => {
      let saved = "reading";
      const sent: string[] = [];
      const first = gate();
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(respond(saved)),
        ),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          const status = await statusOf(request);
          sent.push(status);
          if (sent.length === 1) {
            await first.wait;
          }
          saved = status;
          return HttpResponse.json({ ejemplar: respond(saved).ejemplar });
        }),
      );
      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await screen.findByRole("radio", { name: "Leyendo" });

      await user.click(screen.getByRole("radio", { name: "Leído" }));
      await user.click(screen.getByRole("radio", { name: "Pendiente" }));

      expect(screen.getByRole("radio", { name: "Pendiente" })).toBeChecked();
      expect(sent).toEqual(["read"]);

      first.release();

      await waitFor(() => expect(sent).toEqual(["read", "pending"]));
      expect(screen.getByRole("radio", { name: "Pendiente" })).toBeChecked();
    });
  });

  describe("When an old reading of the book arrives after a newer choice", () => {
    it("Then the newer choice stays on screen", async () => {
      let saved = "reading";
      let reads = 0;
      const oldRead = gate();
      const secondSave = gate();
      server.use(
        http.get(`${baseUrl}/books/book-1`, async () => {
          reads += 1;
          const status = saved;
          // La relectura tras el primer cambio se queda en camino.
          if (reads === 2) {
            await oldRead.wait;
          }
          return HttpResponse.json(respond(status));
        }),
        http.patch(`${baseUrl}/books/book-1/ejemplar`, async ({ request }) => {
          const status = await statusOf(request);
          if (status === "pending") {
            await secondSave.wait;
          }
          saved = status;
          return HttpResponse.json({ ejemplar: respond(saved).ejemplar });
        }),
      );
      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await screen.findByRole("radio", { name: "Leyendo" });
      await user.click(screen.getByRole("radio", { name: "Leído" }));
      await waitFor(() => expect(reads).toBe(2));

      await user.click(screen.getByRole("radio", { name: "Pendiente" }));
      oldRead.release();
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(screen.getByRole("radio", { name: "Pendiente" })).toBeChecked();
      secondSave.release();
      await waitFor(() => expect(saved).toBe("pending"));
      expect(screen.getByRole("radio", { name: "Pendiente" })).toBeChecked();
    });
  });

  describe("When the server rejects the change", () => {
    it("Then the saved status comes back with a notice", async () => {
      server.use(
        http.get(`${baseUrl}/books/book-1`, () =>
          HttpResponse.json(respond("reading")),
        ),
        http.patch(
          `${baseUrl}/books/book-1/ejemplar`,
          () => new HttpResponse(null, { status: 500 }),
        ),
      );
      const { user } = renderRoutes(routes, ["/library/book-1"]);
      await screen.findByRole("radio", { name: "Leyendo" });

      await user.click(screen.getByRole("radio", { name: "Leído" }));

      expect(
        await screen.findByText(
          "No se pudo guardar el cambio. Inténtalo de nuevo.",
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole("radio", { name: "Leyendo" })).toBeChecked();
    });
  });
});
