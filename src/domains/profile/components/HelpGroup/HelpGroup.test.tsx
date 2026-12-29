import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import HelpGroup from "./HelpGroup";

const routes = [{ path: "/profile", element: <HelpGroup /> }];

describe("Given the help group of Profile", () => {
  describe("When it is shown", () => {
    it("Then it is folded and shows none of its rows", () => {
      renderRoutes(routes, ["/profile"]);

      expect(screen.getByRole("button", { name: "Ayuda" })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      expect(
        screen.queryByRole("link", { name: "Preguntas frecuentes" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the user opens it", () => {
    it("Then it offers the questions, the contact address and sharing the app", async () => {
      const { user } = renderRoutes(routes, ["/profile"]);

      await user.click(screen.getByRole("button", { name: "Ayuda" }));

      expect(
        screen.getByRole("link", { name: "Preguntas frecuentes" }),
      ).toHaveAttribute("href", "/faq");
      expect(screen.getByRole("link", { name: "Contacto" })).toHaveAttribute(
        "href",
        "mailto:contacto@glosaapp.com",
      );
      expect(
        screen.getByRole("button", { name: "Compartir Glosa" }),
      ).toBeInTheDocument();
    });
  });
});
