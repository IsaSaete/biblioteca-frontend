import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import { fakeWishlist } from "../../../../test/fakeWishlist";
import WishlistCollectionPage from "./WishlistCollectionPage";

const routes = [
  {
    path: "/wishlist/collections/:collectionId",
    element: <WishlistCollectionPage />,
  },
];

const seed = () =>
  fakeWishlist({
    collections: ["Para regalar"],
    items: [{ title: "Dentro", collectionId: "col-1" }, { title: "Fuera" }],
  });

const book = (title: string) => ({ name: new RegExp(`${title}\\s+Autora`) });

describe("Given a collection of the wishlist", () => {
  describe("When it is opened", () => {
    it("Then it shows only its books", async () => {
      seed();

      renderRoutes(routes, ["/wishlist/collections/col-1"]);

      expect(
        // La primera carga de la pantalla tarda más en una máquina ocupada.
        await screen.findByRole("button", book("Dentro"), { timeout: 5000 }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", book("Fuera")),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: "Para regalar" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user edits it and touches another book", () => {
    it("Then that book is saved into the collection", async () => {
      const state = seed();
      const { user } = renderRoutes(routes, ["/wishlist/collections/col-1"]);

      await user.click(
        await screen.findByRole("button", { name: "Editar colección" }),
      );
      const picker = await screen.findByRole("list", {
        name: "Libros de tu lista de deseos",
      });
      await user.click(
        await within(picker).findByRole("button", { name: /Fuera/ }),
      );

      expect(
        within(picker).getByRole("button", { name: /Fuera/ }),
      ).toHaveAttribute("aria-pressed", "true");
      await vi.waitFor(() => expect(state.items[1].collectionId).toBe("col-1"));
    });
  });

  describe("When it is the one without collection", () => {
    it("Then it shows the books outside and cannot be edited", async () => {
      seed();

      renderRoutes(routes, ["/wishlist/collections/none"]);

      expect(
        await screen.findByRole("button", book("Fuera")),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Editar colección" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When it does not exist", () => {
    it("Then it says so", async () => {
      seed();

      renderRoutes(routes, ["/wishlist/collections/otra"]);

      expect(
        await screen.findByText("Esta colección no existe"),
      ).toBeInTheDocument();
    });
  });
});
