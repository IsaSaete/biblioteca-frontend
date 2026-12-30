import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import { fakeWishlist } from "../../../../test/fakeWishlist";
import WishlistPage from "./WishlistPage";

const routes = [{ path: "/wishlist", element: <WishlistPage /> }];

afterEach(() => window.localStorage.clear());

describe("Given the ways of looking at the wishlist", () => {
  describe("When the user changes to Colecciones", () => {
    it("Then it shows the folders instead of the books", async () => {
      fakeWishlist({ items: [{ title: "Uno" }] });
      const { user, router } = renderRoutes(routes, ["/wishlist"]);
      await screen.findByRole("button", { name: /Uno\s+Autora/ });

      await user.click(screen.getByRole("button", { name: "Colecciones" }));

      expect(
        await screen.findByRole("button", {
          name: /Crea tu primera colección/,
        }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Uno\s+Autora/ }),
      ).not.toBeInTheDocument();
      expect(router.state.location.search).toBe("?tab=collections");
    });
  });

  describe("When the user chooses another order", () => {
    it("Then the list is asked for in that order", async () => {
      const state = fakeWishlist({ items: [{ title: "Uno" }] });
      const { user } = renderRoutes(routes, ["/wishlist"]);

      await user.click(
        await screen.findByRole("button", { name: /Ordenar por/ }),
      );
      await user.click(
        screen.getByRole("radio", { name: "Título: de la A a la Z" }),
      );

      await vi.waitFor(() =>
        expect(state.listQueries).toContain("?sort=alpha"),
      );
    });
  });

  describe("When the user chooses the list view", () => {
    it("Then this device remembers it", async () => {
      fakeWishlist({ items: [{ title: "Uno" }] });
      const { user } = renderRoutes(routes, ["/wishlist"]);

      await user.click(
        await screen.findByRole("button", { name: "Vista: Cuadrícula" }),
      );
      expect(
        screen.queryByRole("radio", { name: "Estantería" }),
      ).not.toBeInTheDocument();
      await user.click(screen.getByRole("radio", { name: "Lista" }));

      expect(
        await screen.findByRole("button", { name: "Vista: Lista" }),
      ).toBeInTheDocument();
      expect(window.localStorage.getItem("glosa-wishlist-view")).toBe("list");
    });
  });
});
