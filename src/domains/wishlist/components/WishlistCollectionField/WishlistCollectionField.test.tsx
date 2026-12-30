import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import { fakeWishlist } from "../../../../test/fakeWishlist";
import WishlistCollectionField from "./WishlistCollectionField";

const Harness = () => {
  const [value, setValue] = useState<string | null>(null);

  return <WishlistCollectionField value={value} onChange={setValue} />;
};

const routes = [{ path: "/", element: <Harness /> }];

const row = (name: RegExp) => screen.findByRole("button", { name });

describe("Given the collection row of a wanted book", () => {
  describe("When there are no collections yet", () => {
    it("Then it asks for the name of the first one and leaves it chosen", async () => {
      fakeWishlist();
      const { user } = renderRoutes(routes, ["/"]);

      await user.click(await row(/Colección\s*Añadir/));
      await user.type(screen.getByLabelText("Nombre"), "para regalar");
      await user.click(screen.getByRole("button", { name: "Crear" }));

      expect(await row(/Colección\s*Para regalar/)).toBeInTheDocument();
    });
  });

  describe("When there are collections", () => {
    it("Then it lists them apart and keeps the one chosen", async () => {
      fakeWishlist({ collections: ["Para regalar", "Verano"] });
      const { user } = renderRoutes(routes, ["/"]);

      await user.click(await row(/Colección\s*Ninguna/));
      const panel = screen.getByRole("dialog", { name: "Colección" });
      await user.click(within(panel).getByRole("button", { name: /^Verano/ }));

      expect(await row(/Colección\s*Verano/)).toBeInTheDocument();
      expect(
        screen.queryByRole("textbox", { name: "Buscar colección" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When there are more than eight", () => {
    it("Then they can be searched ignoring accents", async () => {
      fakeWishlist({
        collections: ["Poesía", "B", "C", "D", "E", "F", "G", "H", "I"],
      });
      const { user } = renderRoutes(routes, ["/"]);

      await user.click(await row(/Colección/));
      await user.type(screen.getByLabelText("Buscar colección"), "poesia");

      const list = screen.getByRole("list", { name: "Tus colecciones" });
      expect(within(list).getAllByRole("button")).toHaveLength(1);
      expect(
        within(list).getByRole("button", { name: /Poesía/ }),
      ).toBeInTheDocument();
    });
  });
});
