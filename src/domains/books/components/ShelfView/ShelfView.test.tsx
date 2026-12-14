import { screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import type { LibraryBook } from "../../dto/LibraryBook";
import ShelfView from "./ShelfView";

const book = (id: number, extra: Partial<LibraryBook> = {}): LibraryBook => ({
  id: `book-${id}`,
  ejemplarId: `ejemplar-${id}`,
  title: `Libro ${id}`,
  authors: ["Autora Uno"],
  publisher: "Editorial",
  pageCount: 300,
  status: "reading",
  favorite: false,
  ...extra,
});

const renderShelf = (books: LibraryBook[]) =>
  renderRoutes(
    [
      { path: "/library", element: <ShelfView books={books} /> },
      { path: "/library/:bookId", element: <p>Ficha del libro</p> },
    ],
    ["/library"],
  );

describe("Given the shelf view of the library", () => {
  beforeEach(() => {
    // jsdom no mide: la balda tiene un ancho para repartir los libros.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(200);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("When there are more books than fit in one shelf", () => {
    it("Then they are spread over several shelves, every book once", () => {
      renderShelf([book(1), book(2), book(3), book(4), book(5)]);

      const shelves = screen.getAllByRole("list");
      expect(shelves.length).toBeGreaterThan(1);
      expect(screen.getAllByRole("button")).toHaveLength(5);
      expect(
        screen.getByRole("button", { name: "Libro 3, Autora Uno" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user picks a book", () => {
    it("Then it opens with its title, author, state and a link to its page", async () => {
      const { user } = renderShelf([book(1, { favorite: true })]);

      await user.click(screen.getByRole("button", { name: /^Libro 1/ }));

      const dialog = await screen.findByRole("dialog", { name: "Libro 1" });
      expect(dialog).toHaveTextContent("Autora Uno");
      expect(dialog).toHaveTextContent("Leyendo");
      expect(dialog).toHaveTextContent("★ Favorito");
      expect(screen.getByRole("link", { name: "Ver ficha" })).toHaveAttribute(
        "href",
        "/library/book-1",
      );
    });

    it("Then it can be turned over and back, with a button that is always there", async () => {
      const { user } = renderShelf([book(1)]);
      await user.click(screen.getByRole("button", { name: /^Libro 1/ }));

      await user.click(
        await screen.findByRole("button", { name: "Ver contraportada" }),
      );

      expect(
        screen.getByRole("button", { name: "Ver portada" }),
      ).toBeInTheDocument();
    });

    it("Then the back tells when the book has no synopsis", async () => {
      const { user } = renderShelf([book(1)]);

      await user.click(screen.getByRole("button", { name: /^Libro 1/ }));

      // La contraportada es parte del dibujo: se lee con su texto, no por rol.
      expect(
        await screen.findByText(/Este libro no tiene sinopsis/, {
          ignore: "style",
        }),
      ).toBeInTheDocument();
    });

    it("Then the note on the back takes the user to the book page", async () => {
      const { user, router } = renderShelf([book(1)]);
      await user.click(screen.getByRole("button", { name: /^Libro 1/ }));

      await user.click(
        await screen.findByText(/Añádela desde la ficha/, { ignore: "style" }),
      );

      expect(await screen.findByText("Ficha del libro")).toBeInTheDocument();
      expect(router.state.location.pathname).toBe("/library/book-1");
    });

    it("Then it closes with the cross, and the book is back on its shelf", async () => {
      const { user } = renderShelf([book(1)]);
      await user.click(screen.getByRole("button", { name: /^Libro 1/ }));

      await user.click(await screen.findByRole("button", { name: "Cerrar" }));

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(
        await screen.findByRole("button", { name: /^Libro 1/ }),
      ).toBeInTheDocument();
    });

    it("Then it closes with Escape", async () => {
      const { user } = renderShelf([book(1)]);
      await user.click(screen.getByRole("button", { name: /^Libro 1/ }));
      await screen.findByRole("dialog");

      await user.keyboard("{Escape}");

      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    });
  });
});
