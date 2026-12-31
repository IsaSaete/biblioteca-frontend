import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import { fakeWishlist } from "../../../../test/fakeWishlist";
import WishlistItemSheet from "./WishlistItemSheet";

const baseUrl = import.meta.env.VITE_API_URL ?? "";

const item = {
  id: "item-1",
  book: {
    id: "book-1",
    title: "Kindred",
    authors: ["Autora"],
    publisher: "Editorial",
  },
  createdAt: "2026-10-27T10:00:00.000Z",
};

const routes = [
  {
    path: "/",
    element: (
      <WishlistItemSheet item={item} onClose={vi.fn()} onDone={vi.fn()} />
    ),
  },
];

const chooseCollection = async () => {
  const { user } = renderRoutes(routes, ["/"]);
  await user.click(
    await screen.findByRole("button", { name: /Colección\s*Ninguna/ }),
  );
  await user.click(
    within(screen.getByRole("dialog", { name: "Colección" })).getByRole(
      "button",
      { name: /^Verano/ },
    ),
  );
};

describe("Given the sheet of a wanted book", () => {
  describe("When the user chooses a collection", () => {
    it("Then it is saved at once", async () => {
      const state = fakeWishlist({
        collections: ["Verano"],
        items: [{ title: "Kindred" }],
      });

      await chooseCollection();

      expect(
        await screen.findByText("✓ Guardado en «Verano»"),
      ).toBeInTheDocument();
      expect(state.items[0].collectionId).toBe("col-1");
    });
  });

  describe("When the server rejects the change", () => {
    it("Then it goes back and says so", async () => {
      fakeWishlist({ collections: ["Verano"] });
      server.use(
        http.patch(
          `${baseUrl}/wishlist/:id`,
          () => new HttpResponse(null, { status: 500 }),
        ),
      );

      await chooseCollection();

      expect(
        await screen.findByText(/No se pudo guardar la colección/),
      ).toBeInTheDocument();
      expect(
        await screen.findByRole("button", { name: /Colección\s*Ninguna/ }),
      ).toBeInTheDocument();
    });
  });
});
