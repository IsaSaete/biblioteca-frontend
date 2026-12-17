import { screen, within } from "@testing-library/react";
import { renderRoutes } from "../../../test/renderRoutes";
import AppLayout from "./AppLayout";
import { setDesktopViewport } from "../../../test/setDesktopViewport";

const requestMotionPermission = vi.hoisted(() => vi.fn());

vi.mock("../../../utils/motionPermission", () => ({
  requestMotionPermission,
}));

const routes = [
  {
    element: <AppLayout />,
    children: [
      { path: "/library", element: <p>Contenido de biblioteca</p> },
      {
        path: "/library/:bookId",
        element: <p>Contenido de la ficha</p>,
        handle: { topBar: false },
      },
      {
        path: "/wishlist",
        element: <p>Contenido de deseos</p>,
        handle: { topBar: false },
      },
      {
        path: "/collections/:collectionId",
        element: <p>Contenido de una colección</p>,
        handle: { topBar: false },
      },
      { path: "/quotes", element: <p>Contenido de citas</p> },
      {
        path: "/quotes/:quoteId",
        element: <p>Contenido de una cita</p>,
        handle: { topBar: false },
      },
      {
        path: "/profile/edit",
        element: <p>Contenido de editar perfil</p>,
        handle: { topBar: false },
      },
      {
        path: "/profile",
        element: <p>Contenido de perfil</p>,
        handle: { topBar: false },
      },
    ],
  },
];

describe("Given the layout of the screens with a session", () => {
  describe("When the viewport is smaller than 1024px", () => {
    it("Then the main navigation is a bar fixed at the bottom with the content above", () => {
      setDesktopViewport(false);

      renderRoutes(routes, ["/library"]);

      const navigation = screen.getByRole("navigation", {
        name: "Navegación principal",
      });
      expect(getComputedStyle(navigation).position).toBe("fixed");
      expect(getComputedStyle(navigation).bottom).toBe("0px");
      expect(screen.getByText("Contenido de biblioteca")).toBeInTheDocument();
    });
  });

  describe("When the viewport is 1024px or wider", () => {
    it("Then the main navigation is a side rail, not a bottom bar", () => {
      setDesktopViewport(true);

      renderRoutes(routes, ["/library"]);

      const navigation = screen.getByRole("navigation", {
        name: "Navegación principal",
      });
      expect(getComputedStyle(navigation).position).not.toBe("fixed");
      expect(
        within(navigation).getByRole("link", { name: "Biblioteca" }),
      ).toBeInTheDocument();
      expect(screen.getAllByRole("navigation")).toHaveLength(1);
    });
  });

  describe("When the user is on the library section", () => {
    it("Then only that link is marked as the current page", () => {
      setDesktopViewport(false);

      renderRoutes(routes, ["/library"]);

      expect(screen.getByRole("link", { name: "Biblioteca" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(screen.getByRole("link", { name: "Perfil" })).not.toHaveAttribute(
        "aria-current",
      );
    });
  });

  describe("When the user presses a section of the navigation", () => {
    it("Then that section is shown and becomes the current page", async () => {
      setDesktopViewport(false);
      const { user } = renderRoutes(routes, ["/library"]);

      await user.click(screen.getByRole("link", { name: "Perfil" }));

      expect(
        await screen.findByText("Contenido de perfil"),
      ).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Perfil" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    });
  });

  describe("When Biblioteca is pressed five times in a row", () => {
    it("Then the secret of shaking the phone is activated and the user is told", async () => {
      setDesktopViewport(false);
      localStorage.clear();
      requestMotionPermission.mockReset().mockResolvedValue("granted");
      const { user } = renderRoutes(routes, ["/library"]);

      for (let taps = 0; taps < 5; taps += 1) {
        await user.click(screen.getByRole("link", { name: "Biblioteca" }));
      }

      expect(
        await screen.findByText(/Has encontrado un secreto/),
      ).toBeInTheDocument();
      expect(localStorage.getItem("glosa.shake")).toBe("on");
    });
  });

  describe("When the navigation is shown", () => {
    it("Then it only offers sections that exist", () => {
      setDesktopViewport(false);

      renderRoutes(routes, ["/library"]);

      expect(
        within(screen.getByRole("navigation", { name: "Navegación principal" }))
          .getAllByRole("link")
          .map((link) => link.textContent),
      ).toEqual(["Inicio", "Biblioteca", "Citas", "Perfil"]);
    });
  });

  describe("When the section has content to search", () => {
    it("Then the top bar with the search box is shown above it", () => {
      setDesktopViewport(false);

      renderRoutes(routes, ["/library"]);

      expect(
        screen.getByRole("combobox", { name: "Buscar en tu biblioteca" }),
      ).toBeInTheDocument();
    });
  });

  describe("When the user is on the profile", () => {
    it("Then there is no top bar", () => {
      setDesktopViewport(false);

      renderRoutes(routes, ["/profile"]);

      expect(
        screen.queryByRole("combobox", { name: "Buscar en tu biblioteca" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("Given the screens that hang from a section", () => {
    describe.each([
      ["/library/book-1", "la ficha de un libro", "Biblioteca"],
      ["/wishlist", "la lista de deseos", "Biblioteca"],
      ["/collections/col-1", "una colección", "Biblioteca"],
      ["/quotes/quote-1", "el detalle de una cita", "Citas"],
      ["/profile/edit", "editar el perfil", "Perfil"],
    ])("When the user is on %s (%s)", (path, _name, section) => {
      it(`Then the navigation stays and ${section} is the current section`, () => {
        setDesktopViewport(false);

        renderRoutes(routes, [path]);

        const navigation = screen.getByRole("navigation", {
          name: "Navegación principal",
        });
        const current = within(navigation)
          .getAllByRole("link")
          .filter((link) => link.getAttribute("aria-current") === "page");

        expect(current.map((link) => link.textContent)).toEqual([section]);
      });

      it("Then the rail stays on a wide screen too, and there is no top bar", () => {
        setDesktopViewport(true);

        renderRoutes(routes, [path]);

        expect(
          screen.getByRole("navigation", { name: "Navegación principal" }),
        ).toBeInTheDocument();
        expect(screen.queryByRole("search")).not.toBeInTheDocument();
      });
    });

    describe("When the user presses the current section from a screen inside it", () => {
      it("Then it goes back to the section's own screen", async () => {
        setDesktopViewport(false);
        const { user, router } = renderRoutes(routes, ["/library/book-1"]);

        await user.click(screen.getByRole("link", { name: "Biblioteca" }));

        expect(router.state.location.pathname).toBe("/library");
      });
    });
  });
});
