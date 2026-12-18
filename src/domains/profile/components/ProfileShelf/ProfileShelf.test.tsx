import { http, HttpResponse } from "msw";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import ProfileShelf from "./ProfileShelf";

const baseUrl = import.meta.env.VITE_API_URL ?? "";
const routes = [{ path: "/profile", element: <ProfileShelf /> }];

const entry = (id: number) => ({
  book: {
    id: `book-${id}`,
    title: `Libro ${id}`,
    authors: ["Autora"],
    publisher: "Editorial",
    pageCount: 200 + id * 20,
    spineColor: "#3a6b52",
  },
  ejemplar: {
    id: `ejemplar-${id}`,
    bookId: `book-${id}`,
    status: "pending",
    favorite: false,
    createdAt: "2026-10-20T10:00:00.000Z",
  },
});

const mockBooks = (count: number) =>
  server.use(
    http.get(`${baseUrl}/books`, () =>
      HttpResponse.json({
        items: Array.from({ length: count }, (_, index) => entry(index + 1)),
        nextCursor: null,
        total: count,
      }),
    ),
  );

describe("Given the shelf of Profile", () => {
  describe("When the user has more than three books", () => {
    it("Then it draws the shelf, as decoration, with one spine per book", async () => {
      mockBooks(5);

      renderRoutes(routes, ["/profile"]);
      const container = document.body;

      // Los 5 lomos y el separador invisible que da altura a la fila.
      await vi.waitFor(() =>
        expect(container.querySelectorAll("span")).toHaveLength(6),
      );
      expect(
        container.querySelector("[aria-hidden='true']"),
      ).toBeInTheDocument();
    });

    it("Then it draws at most 30 spines", async () => {
      mockBooks(40);

      renderRoutes(routes, ["/profile"]);
      const container = document.body;

      // 30 lomos y el separador invisible.
      await vi.waitFor(() =>
        expect(container.querySelectorAll("span")).toHaveLength(31),
      );
    });
  });

  describe.each([0, 1, 3])("When the user has %i books", (count) => {
    it("Then nothing is drawn: the figures are enough", async () => {
      mockBooks(count);

      renderRoutes(routes, ["/profile"]);
      const container = document.body;

      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(container.querySelectorAll("span")).toHaveLength(0);
    });
  });
});
