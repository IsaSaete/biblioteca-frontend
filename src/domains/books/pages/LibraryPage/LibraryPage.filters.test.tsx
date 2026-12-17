import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { setDesktopViewport } from "../../../../test/setDesktopViewport";
import { server } from "../../../../test/server";
import LibraryPage from "./LibraryPage";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [{ path: "/library", element: <LibraryPage /> }];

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

const tagsResponse = {
  items: [
    { tag: "Poesía", count: 2 },
    { tag: "Ensayo", count: 1 },
  ],
  untaggedCount: 1,
};

const genresResponse = {
  items: [
    { genre: "Poesía", count: 2 },
    { genre: "Ciencia ficción", count: 1 },
  ],
};

// El servidor simulado responde según el filtro: 3 libros sin filtrar, 2 con
// una etiqueta o un género, 1 con favoritos o sin catalogar.
const mockLibrary = (tags: Record<string, unknown> = tagsResponse) => {
  const requests: URLSearchParams[] = [];
  server.use(
    http.get(`${baseUrl}/books/tags`, () => HttpResponse.json(tags)),
    http.get(`${baseUrl}/books/genres`, () =>
      HttpResponse.json(genresResponse),
    ),
    http.get(`${baseUrl}/books`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      requests.push(params);
      const total =
        params.get("tag") || params.get("genre")
          ? 2
          : params.get("favorite") === "true" ||
              params.get("untagged") === "true" ||
              params.get("lent") === "true"
            ? 1
            : 3;
      return HttpResponse.json({
        items: Array.from({ length: total }, (_, i) => entry(i + 1)),
        nextCursor: null,
        total,
      });
    }),
  );
  return requests;
};

// «Etiquetas» empieza plegada: se abre para ver sus opciones.
const openTags = async (
  user: ReturnType<typeof renderRoutes>["user"],
  sheet: HTMLElement,
) => {
  await user.click(
    await within(sheet).findByRole("button", { name: /^Etiquetas/ }),
  );
};

const openFilters = async (user: ReturnType<typeof renderRoutes>["user"]) => {
  await user.click(await screen.findByRole("button", { name: /^Filtros/ }));
  return screen.findByRole("dialog", { name: "Filtros" });
};

// La Biblioteca lee la vista elegida (cuadrícula o lista) de la sesión.
beforeEach(() => {
  server.use(
    http.get(`${baseUrl}/auth/me`, () =>
      HttpResponse.json({
        user: {
          id: "user-1",
          name: "Isa",
          email: "isa@example.com",
          onboardingCompleted: true,
          preferences: { libraryView: "grid" },
        },
      }),
    ),
  );
});

// Los tests de escritorio fijan el ancho de ventana: se vuelve al de móvil.
afterEach(() => setDesktopViewport(false));

describe("Given the library page with order and filters", () => {
  describe("When the user has no books", () => {
    it("Then there is nothing to order or filter", async () => {
      server.use(
        http.get(`${baseUrl}/books`, () =>
          HttpResponse.json({ items: [], nextCursor: null, total: 0 }),
        ),
      );

      renderRoutes(routes, ["/library"]);

      await screen.findByRole("heading", { name: /Tu estantería está vacía/ });
      expect(
        screen.queryByRole("button", { name: /^Filtros/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /^Ordenar por/ }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the library has books", () => {
    it("Then the header counts them", async () => {
      mockLibrary();

      renderRoutes(routes, ["/library"]);

      expect(await screen.findByText("3 libros")).toBeInTheDocument();
    });
  });

  describe("When the user picks the alphabetical order", () => {
    it("Then the order goes to the URL and to the request", async () => {
      const requests = mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);

      await user.click(
        await screen.findByRole("button", {
          name: "Ordenar por: Fecha: más recientes primero",
        }),
      );
      await user.click(
        await screen.findByRole("radio", { name: "Título: de la A a la Z" }),
      );

      expect(router.state.location.search).toBe("?sort=alpha");
      await waitFor(() =>
        expect(requests.some((p) => p.get("sort") === "alpha")).toBe(true),
      );
      expect(
        await screen.findByRole("button", {
          name: "Ordenar por: Título: de la A a la Z",
        }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user picks the other orders", () => {
    it.each([
      ["Fecha: más antiguas primero", "oldest"],
      ["Título: de la Z a la A", "alpha_desc"],
    ])("Then «%s» sends sort=%s", async (label, sort) => {
      const requests = mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);

      await user.click(
        await screen.findByRole("button", {
          name: "Ordenar por: Fecha: más recientes primero",
        }),
      );
      await user.click(await screen.findByRole("radio", { name: label }));

      expect(router.state.location.search).toBe(`?sort=${sort}`);
      await waitFor(() =>
        expect(requests.some((p) => p.get("sort") === sort)).toBe(true),
      );
    });
  });

  describe("When the library is opened already filtered by favorites", () => {
    it("Then it asks only for favorites and shows the active filter with the count", async () => {
      const requests = mockLibrary();

      renderRoutes(routes, ["/library?favorite=true"]);

      expect(
        await screen.findByRole("button", { name: "Filtros, 1 activos" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Quitar el filtro Favoritos" }),
      ).toBeInTheDocument();
      expect(await screen.findByText("1 libro")).toBeInTheDocument();
      expect(requests.every((p) => p.get("favorite") === "true")).toBe(true);
    });
  });

  describe("When the user opens the filters", () => {
    it("Then it shows favorites, every tag with its count and «Sin catalogar» in one sheet", async () => {
      mockLibrary();

      const { user } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      expect(
        within(sheet).getByRole("switch", { name: "Favoritos" }),
      ).toBeInTheDocument();
      expect(
        await within(sheet).findByRole("button", { name: "Poesía 2" }),
      ).toBeInTheDocument();
      expect(
        within(sheet).getByRole("button", { name: "Ensayo 1" }),
      ).toBeInTheDocument();
      expect(
        within(sheet).getByRole("button", { name: "Sin catalogar 1" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user taps a tag", () => {
    it("Then the filter applies at once, with the live count, and tapping it again removes it", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      await user.click(
        await within(sheet).findByRole("button", { name: "Poesía 2" }),
      );

      expect(new URLSearchParams(router.state.location.search).get("tag")).toBe(
        "Poesía",
      );
      expect(
        await within(sheet).findByRole("button", { name: "Ver 2 libros" }),
      ).toBeInTheDocument();

      await user.click(within(sheet).getByRole("button", { name: "Poesía 2" }));

      expect(router.state.location.search).toBe("");
    });
  });

  describe("When a tag was saved in lowercase", () => {
    it("Then the sheet and the active chip show it capitalized without changing the filter", async () => {
      mockLibrary({
        items: [{ tag: "club de lectura", count: 2 }],
        untaggedCount: 0,
      });

      const { user, router } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      await user.click(
        await within(sheet).findByRole("button", {
          name: "Club De Lectura 2",
        }),
      );

      expect(new URLSearchParams(router.state.location.search).get("tag")).toBe(
        "club de lectura",
      );
      await user.click(
        await within(sheet).findByRole("button", { name: /^Ver / }),
      );
      expect(
        await screen.findByRole("button", {
          name: "Quitar el filtro Club De Lectura",
        }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user taps a second tag", () => {
    it("Then both are kept, and the books must have all of them", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      await user.click(
        await within(sheet).findByRole("button", { name: "Poesía 2" }),
      );
      await user.click(within(sheet).getByRole("button", { name: "Ensayo 1" }));

      expect(
        new URLSearchParams(router.state.location.search).getAll("tag"),
      ).toEqual(["Poesía", "Ensayo"]);
      expect(
        within(sheet).getByRole("button", { name: "Poesía 2" }),
      ).toHaveAttribute("aria-pressed", "true");
    });

    it("Then tapping a chosen tag again takes it out and keeps the other", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, [
        "/library?tag=Poes%C3%ADa&tag=Ensayo",
      ]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      await user.click(
        await within(sheet).findByRole("button", { name: "Poesía 2" }),
      );

      expect(
        new URLSearchParams(router.state.location.search).getAll("tag"),
      ).toEqual(["Ensayo"]);
    });
  });

  describe("When the user has chosen five tags", () => {
    it("Then the rest cannot be chosen and the sheet says why", async () => {
      mockLibrary({
        items: ["a", "b", "c", "d", "e", "f"].map((tag) => ({ tag, count: 1 })),
        untaggedCount: 0,
      });

      const { user } = renderRoutes(routes, [
        "/library?tag=a&tag=b&tag=c&tag=d&tag=e",
      ]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      expect(
        await within(sheet).findByRole("button", { name: "F 1" }),
      ).toBeDisabled();
      expect(
        within(sheet).getByText("Puedes elegir hasta 5 etiquetas."),
      ).toBeInTheDocument();
    });
  });

  describe("When the user combines favorites with a tag", () => {
    it("Then both go to the URL and the button counts two filters", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      await user.click(
        within(sheet).getByRole("switch", { name: "Favoritos" }),
      );
      await user.click(
        await within(sheet).findByRole("button", { name: "Poesía 2" }),
      );

      const params = new URLSearchParams(router.state.location.search);
      expect(params.get("favorite")).toBe("true");
      expect(params.getAll("tag")).toEqual(["Poesía"]);
      expect(
        screen.getByRole("button", {
          name: "Filtros, 2 activos",
          hidden: true,
        }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user taps «Sin catalogar»", () => {
    it("Then only the books without tags are asked for, and a tag replaces it", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      await user.click(
        await within(sheet).findByRole("button", { name: "Sin catalogar 1" }),
      );
      expect(router.state.location.search).toBe("?untagged=true");

      await user.click(within(sheet).getByRole("button", { name: "Poesía 2" }));
      expect(new URLSearchParams(router.state.location.search).get("tag")).toBe(
        "Poesía",
      );
      expect(
        new URLSearchParams(router.state.location.search).get("untagged"),
      ).toBeNull();
    });
  });

  describe("When the user clears the filters", () => {
    it("Then the library goes back to all the books", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, [
        "/library?favorite=true&tag=Poes%C3%ADa",
      ]);
      const sheet = await openFilters(user);

      await user.click(within(sheet).getByRole("button", { name: "Limpiar" }));

      expect(router.state.location.search).toBe("");
    });
  });

  describe("When the user closes the sheet", () => {
    it("Then «Ver X libros» closes it and keeps the filter", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library?favorite=true"]);
      const sheet = await openFilters(user);

      await user.click(
        await within(sheet).findByRole("button", { name: "Ver 1 libro" }),
      );

      await waitFor(() =>
        expect(
          screen.queryByRole("dialog", { name: "Filtros" }),
        ).not.toBeInTheDocument(),
      );
      expect(router.state.location.search).toBe("?favorite=true");
    });
  });

  describe("When the user opens the filters on a desktop", () => {
    it("Then they open as a panel under the button and still filter", async () => {
      setDesktopViewport(true);
      mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);
      const panel = await openFilters(user);

      expect(
        within(panel).queryByRole("button", { name: "Cerrar" }),
      ).not.toBeInTheDocument();
      await user.click(
        within(panel).getByRole("switch", { name: "Favoritos" }),
      );

      expect(router.state.location.search).toBe("?favorite=true");
    });
  });

  describe("When the user closes the filters with the ✕", () => {
    it("Then the sheet closes and the chosen filters stay", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library?favorite=true"]);
      const sheet = await openFilters(user);

      await user.click(within(sheet).getByRole("button", { name: "Cerrar" }));

      await waitFor(() =>
        expect(
          screen.queryByRole("dialog", { name: "Filtros" }),
        ).not.toBeInTheDocument(),
      );
      expect(router.state.location.search).toBe("?favorite=true");
    });
  });

  describe("When the user removes an active filter from the chips", () => {
    it("Then only that filter is removed", async () => {
      mockLibrary();

      const { user, router } = renderRoutes(routes, [
        "/library?favorite=true&tag=Poes%C3%ADa",
      ]);

      await user.click(
        await screen.findByRole("button", {
          name: "Quitar el filtro Favoritos",
        }),
      );

      const params = new URLSearchParams(router.state.location.search);
      expect(params.get("favorite")).toBeNull();
      expect(params.getAll("tag")).toEqual(["Poesía"]);
    });
  });

  describe("When the tags fail to load", () => {
    it("Then the sheet shows an error with a retry and favorites still work", async () => {
      mockLibrary();
      server.use(
        http.get(`${baseUrl}/books/tags`, () =>
          HttpResponse.json(
            { error: { code: "INTERNAL", message: "Error" } },
            { status: 500 },
          ),
        ),
      );

      const { user } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      expect(
        await within(sheet).findByText("No hemos podido cargar tus etiquetas."),
      ).toBeInTheDocument();
      expect(
        within(sheet).getByRole("button", { name: "Reintentar" }),
      ).toBeInTheDocument();
      expect(
        within(sheet).getByRole("switch", { name: "Favoritos" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user has no tags yet", () => {
    it("Then the sheet explains where to add them", async () => {
      mockLibrary({ items: [], untaggedCount: 0 });

      const { user } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openTags(user, sheet);

      expect(
        await within(sheet).findByText(/Aún no tienes etiquetas/),
      ).toBeInTheDocument();
    });
  });

  describe("When the user has many tags", () => {
    it("Then a search box appears to find one", async () => {
      mockLibrary({
        items: Array.from({ length: 13 }, (_, i) => ({
          tag: `Etiqueta ${i + 1}`,
          count: 1,
        })),
        untaggedCount: 0,
      });

      const { user } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);

      // Con tantas etiquetas la sección empieza plegada.
      await user.click(
        await within(sheet).findByRole("button", { name: "Etiquetas" }),
      );
      await user.type(
        await within(sheet).findByLabelText("Buscar una etiqueta"),
        "13",
      );

      expect(
        within(sheet).getByRole("button", { name: "Etiqueta 13 1" }),
      ).toBeInTheDocument();
      expect(
        within(sheet).queryByRole("button", { name: "Etiqueta 1 1" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user has more than a few tags", () => {
    it("Then the tags section starts folded and opens on demand", async () => {
      mockLibrary({
        items: Array.from({ length: 8 }, (_, i) => ({
          tag: `Etiqueta ${i + 1}`,
          count: 1,
        })),
        untaggedCount: 0,
      });

      const { user } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      const toggle = await within(sheet).findByRole("button", {
        name: "Etiquetas",
      });

      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(
        within(sheet).queryByRole("button", { name: "Etiqueta 1 1" }),
      ).not.toBeInTheDocument();

      await user.click(toggle);

      expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(
        await within(sheet).findByRole("button", { name: "Etiqueta 1 1" }),
      ).toBeInTheDocument();
    });
  });

  describe("When no book matches the filters", () => {
    it("Then it says so and offers to remove the filters", async () => {
      server.use(
        http.get(`${baseUrl}/books`, () =>
          HttpResponse.json({ items: [], nextCursor: null, total: 0 }),
        ),
      );

      const { user, router } = renderRoutes(routes, ["/library?favorite=true"]);

      expect(
        await screen.findByRole("heading", {
          name: "Ningún libro coincide con estos filtros",
        }),
      ).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Quitar filtros" }));

      expect(router.state.location.search).toBe("");
    });
  });
});

describe("Given the lent filter of the library", () => {
  describe("When the user turns on «Prestados»", () => {
    it("Then it goes to the URL and the request, and a removable chip shows", async () => {
      const requests = mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await user.click(
        within(sheet).getByRole("switch", { name: "Prestados" }),
      );

      expect(router.state.location.search).toBe("?lent=true");
      await waitFor(() =>
        expect(requests.some((p) => p.get("lent") === "true")).toBe(true),
      );

      // El botón con el número de libros se pinta cuando llega la respuesta: se
      // espera a que aparezca en vez de buscarlo de golpe (con la CI cargada
      // llegaba tarde y el test fallaba de forma intermitente).
      await user.click(
        await within(sheet).findByRole("button", { name: "Ver 1 libro" }),
      );
      await user.click(
        await screen.findByRole("button", {
          name: "Quitar el filtro Prestados",
        }),
      );

      expect(router.state.location.search).toBe("");
    });
  });
});

const openGenres = async (
  user: ReturnType<typeof renderRoutes>["user"],
  sheet: HTMLElement,
) => {
  await user.click(
    await within(sheet).findByRole("button", { name: /^Géneros/ }),
  );
};

describe("Given the genre filter of the library", () => {
  describe("When the user opens the filters", () => {
    it("Then «Géneros» starts folded and lists the genres in use with their count when opened", async () => {
      mockLibrary();

      const { user } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);

      expect(
        within(sheet).queryByRole("button", { name: "Poesía 2" }),
      ).not.toBeInTheDocument();

      await openGenres(user, sheet);

      expect(
        await within(sheet).findByRole("button", { name: "Poesía 2" }),
      ).toBeInTheDocument();
      expect(
        within(sheet).getByRole("button", { name: "Ciencia ficción 1" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user taps a genre", () => {
    it("Then it goes to the URL and the request, shows in the summary and in a chip, and tapping it again removes it", async () => {
      const requests = mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openGenres(user, sheet);
      await user.click(
        await within(sheet).findByRole("button", { name: "Poesía 2" }),
      );

      expect(
        new URLSearchParams(router.state.location.search).getAll("genre"),
      ).toEqual(["Poesía"]);
      await waitFor(() =>
        expect(requests.some((p) => p.get("genre") === "Poesía")).toBe(true),
      );
      expect(
        within(sheet).getByRole("button", { name: /^Géneros.*Poesía/ }),
      ).toBeInTheDocument();

      await user.click(
        await within(sheet).findByRole("button", { name: "Ver 2 libros" }),
      );
      await user.click(
        await screen.findByRole("button", { name: "Quitar el filtro Poesía" }),
      );

      expect(router.state.location.search).toBe("");
    });
  });

  describe("When the user chooses two genres", () => {
    it("Then both are sent and the summary counts them", async () => {
      const requests = mockLibrary();

      const { user, router } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openGenres(user, sheet);
      await user.click(
        await within(sheet).findByRole("button", { name: "Poesía 2" }),
      );
      await user.click(
        within(sheet).getByRole("button", { name: "Ciencia ficción 1" }),
      );

      expect(
        new URLSearchParams(router.state.location.search).getAll("genre"),
      ).toEqual(["Poesía", "Ciencia ficción"]);
      await waitFor(() =>
        expect(requests.some((p) => p.getAll("genre").length === 2)).toBe(true),
      );
      expect(
        within(sheet).getByRole("button", { name: /^Géneros.*2 elegidos/ }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user has chosen three genres", () => {
    it("Then the rest cannot be chosen and the sheet says why", async () => {
      mockLibrary();
      server.use(
        http.get(`${baseUrl}/books/genres`, () =>
          HttpResponse.json({
            items: ["Terror", "Humor", "Poesía", "Teatro"].map((genre) => ({
              genre,
              count: 1,
            })),
          }),
        ),
      );

      const { user } = renderRoutes(routes, [
        "/library?genre=Terror&genre=Humor&genre=Poesía",
      ]);
      const sheet = await openFilters(user);
      await openGenres(user, sheet);

      expect(
        await within(sheet).findByRole("button", { name: "Teatro 1" }),
      ).toBeDisabled();
      expect(
        within(sheet).getByText("Puedes elegir hasta 3 géneros."),
      ).toBeInTheDocument();
    });
  });

  describe("When the library is opened already filtered by a genre", () => {
    it("Then it asks for that genre and the button counts one filter", async () => {
      const requests = mockLibrary();

      renderRoutes(routes, ["/library?genre=Poes%C3%ADa"]);

      expect(
        await screen.findByRole("button", { name: /^Filtros.*1/ }),
      ).toBeInTheDocument();
      await waitFor(() =>
        expect(requests.some((p) => p.get("genre") === "Poesía")).toBe(true),
      );
    });
  });

  describe("When the user has no genres yet", () => {
    it("Then the sheet explains where they come from", async () => {
      mockLibrary();
      server.use(
        http.get(`${baseUrl}/books/genres`, () =>
          HttpResponse.json({ items: [] }),
        ),
      );

      const { user } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openGenres(user, sheet);

      expect(
        await within(sheet).findByText(/Aún no tienes géneros/),
      ).toBeInTheDocument();
    });
  });

  describe("When the genres fail to load", () => {
    it("Then the sheet shows an error with a retry", async () => {
      mockLibrary();
      server.use(
        http.get(`${baseUrl}/books/genres`, () =>
          HttpResponse.json(
            { error: { code: "INTERNAL", message: "Error" } },
            { status: 500 },
          ),
        ),
      );

      const { user } = renderRoutes(routes, ["/library"]);
      const sheet = await openFilters(user);
      await openGenres(user, sheet);

      expect(
        await within(sheet).findByText("No hemos podido cargar tus géneros."),
      ).toBeInTheDocument();
      expect(
        within(sheet).getByRole("button", { name: "Reintentar" }),
      ).toBeInTheDocument();
    });
  });
});
