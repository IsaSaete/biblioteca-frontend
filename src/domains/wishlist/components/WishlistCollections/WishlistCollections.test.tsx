import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import { fakeWishlist } from "../../../../test/fakeWishlist";
import WishlistCollections from "./WishlistCollections";

const routes = [{ path: "/", element: <WishlistCollections /> }];

describe("Given the folders of the wishlist", () => {
  describe("When there are collections and books outside them", () => {
    it("Then it shows each folder and the one without collection", async () => {
      fakeWishlist({
        collections: ["Para regalar"],
        items: [{ title: "Uno", collectionId: "col-1" }, { title: "Dos" }],
      });

      renderRoutes(routes, ["/"]);

      expect(
        await screen.findByRole("link", { name: /Para regalar\s*1 libro/ }),
      ).toHaveAttribute("href", "/wishlist/collections/col-1");
      expect(
        await screen.findByRole("link", { name: /Sin colección\s*1 libro/ }),
      ).toHaveAttribute("href", "/wishlist/collections/none");
    });
  });

  describe("When there are none", () => {
    it("Then it explains them and offers to create the first", async () => {
      fakeWishlist({ items: [{ title: "Uno" }] });

      renderRoutes(routes, ["/"]);

      expect(
        await screen.findByRole("button", {
          name: /Crea tu primera colección/,
        }),
      ).toBeInTheDocument();
      expect(screen.getByText(/«Para regalar»/)).toBeInTheDocument();
      expect(screen.queryByText("Sin colección")).not.toBeInTheDocument();
    });
  });

  describe("When the user deletes a collection", () => {
    it("Then it says the books stay and removes the folder", async () => {
      fakeWishlist({ collections: ["Verano"] });
      const { user } = renderRoutes(routes, ["/"]);

      await user.click(
        await screen.findByRole("button", { name: "Opciones de Verano" }),
      );
      await user.click(
        screen.getByRole("button", { name: "Eliminar colección" }),
      );
      expect(
        screen.getByText(/siguen en tu lista de deseos/),
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Sí, eliminar" }));

      expect(
        await screen.findByRole("button", {
          name: /Crea tu primera colección/,
        }),
      ).toBeInTheDocument();
    });
  });
});
