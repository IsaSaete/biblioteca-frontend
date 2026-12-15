import { screen, waitFor } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { vi } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import LibraryPage from "./LibraryPage";

// La vista se elige en un menú: el botón de la cabecera abre una hoja con las
// tres vistas.
const chooseView = async (user: UserEvent, label: string) => {
  await user.click(await screen.findByRole("button", { name: /^Vista:/ }));
  await user.click(await screen.findByRole("radio", { name: label }));
};

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [{ path: "/library", element: <LibraryPage /> }];

const entry = (id: number, status = "read") => ({
  book: {
    id: `book-${id}`,
    title: `Libro ${id}`,
    authors: ["Autora Uno", "Autor Dos"],
    publisher: "Editorial",
  },
  ejemplar: {
    id: `ejemplar-${id}`,
    bookId: `book-${id}`,
    status,
    favorite: false,
    createdAt: "2026-10-20T10:00:00.000Z",
  },
});

const mockSession = (libraryView?: "grid" | "list" | "shelf") =>
  server.use(
    http.get(`${baseUrl}/auth/me`, () =>
      HttpResponse.json({
        user: {
          id: "user-1",
          name: "Isa",
          email: "isa@example.com",
          onboardingCompleted: true,
          ...(libraryView && { preferences: { libraryView } }),
        },
      }),
    ),
  );

const mockBooks = () =>
  server.use(
    http.get(`${baseUrl}/books`, () =>
      HttpResponse.json({
        items: [entry(1, "read"), entry(2, "reading")],
        nextCursor: null,
        total: 2,
      }),
    ),
  );

const mockSavePreferences = (status = 200) => {
  const bodies: unknown[] = [];
  server.use(
    http.patch(`${baseUrl}/auth/me/preferences`, async ({ request }) => {
      bodies.push(await request.json());
      // Para poder ver el cambio al instante antes de que llegue la respuesta.
      await delay(150);
      return status === 200
        ? HttpResponse.json({ preferences: { libraryView: "list" } })
        : HttpResponse.json(
            { error: { code: "INTERNAL", message: "Error" } },
            { status },
          );
    }),
  );
  return bodies;
};

describe("Given the view of the library", () => {
  describe("When the account has no saved view", () => {
    it("Then the library shows the cover grid and offers the list", async () => {
      mockSession();
      mockBooks();

      renderRoutes(routes, ["/library"]);

      expect(
        await screen.findByRole("button", { name: "Vista: Cuadrícula" }),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("link", { name: /^Libro 1\s+Autora/ }),
      ).toBeInTheDocument();
      expect(screen.queryByText("Leído")).not.toBeInTheDocument();
    });
  });

  describe("When the user switches to the list", () => {
    it("Then each book is a row with its reading status, and the choice is saved", async () => {
      mockSession("grid");
      mockBooks();
      const saved = mockSavePreferences();

      const { user } = renderRoutes(routes, ["/library"]);
      await chooseView(user, "Lista");

      expect(
        await screen.findByRole("button", { name: "Vista: Lista" }),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("link", {
          name: /Libro 1\s+Autora Uno, Autor Dos\s+Leído/,
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", {
          name: /Libro 2\s+Autora Uno, Autor Dos\s+Leyendo/,
        }),
      ).toBeInTheDocument();
      await waitFor(() => expect(saved).toEqual([{ libraryView: "list" }]));
    });
  });

  describe("When the account saved the list view", () => {
    it("Then the library opens as a list", async () => {
      mockSession("list");
      mockBooks();

      renderRoutes(routes, ["/library"]);

      expect(
        await screen.findByRole("link", {
          name: /Libro 1\s+Autora Uno, Autor Dos\s+Leído/,
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Vista: Lista" }),
      ).toBeInTheDocument();
    });
  });

  describe("When saving the view fails", () => {
    it("Then the library goes back to the previous view", async () => {
      mockSession("grid");
      mockBooks();
      mockSavePreferences(500);

      const { user } = renderRoutes(routes, ["/library"]);
      await chooseView(user, "Lista");

      // El cambio es al instante y, al fallar el guardado, se revierte.
      expect(
        await screen.findByRole("button", { name: "Vista: Cuadrícula" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: /Leído$/ }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user switches to the shelf", () => {
    it("Then the books stand on shelves showing their spines, and the choice is saved", async () => {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
        300,
      );
      mockSession("grid");
      mockBooks();
      const saved = mockSavePreferences();

      const { user } = renderRoutes(routes, ["/library"]);
      await chooseView(user, "Estantería");

      expect(
        await screen.findByRole("list", { name: /^Balda 1 de/ }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /^Libro 1, Autora Uno/ }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Vista: Estantería" }),
      ).toBeInTheDocument();
      await waitFor(() => expect(saved).toEqual([{ libraryView: "shelf" }]));
      vi.restoreAllMocks();
    });
  });
});
