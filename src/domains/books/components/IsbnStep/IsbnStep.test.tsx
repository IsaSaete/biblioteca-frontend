import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import IsbnStep from "./IsbnStep";

const routes = [
  {
    path: "/",
    element: <IsbnStep onBookFound={vi.fn()} onManualEntry={vi.fn()} />,
  },
];

const addX = { name: "Añadir X del final" };

describe("Given the field to type an ISBN", () => {
  describe("When it is shown", () => {
    it("Then it opens the numeric keyboard and offers no X yet", () => {
      renderRoutes(routes, ["/"]);

      expect(screen.getByLabelText("ISBN")).toHaveAttribute(
        "inputmode",
        "numeric",
      );
      expect(screen.queryByRole("button", addX)).not.toBeInTheDocument();
    });
  });

  describe("When nine digits have been typed, with or without hyphens", () => {
    it("Then the X can be added at the end", async () => {
      const { user } = renderRoutes(routes, ["/"]);

      await user.type(screen.getByLabelText("ISBN"), "0-8044-2957");
      await user.click(screen.getByRole("button", addX));

      expect(screen.getByLabelText("ISBN")).toHaveValue("0-8044-2957X");
      expect(screen.queryByRole("button", addX)).not.toBeInTheDocument();
    });
  });

  describe("When there are more digits, as in a 13-digit ISBN", () => {
    it("Then the X is not offered", async () => {
      const { user } = renderRoutes(routes, ["/"]);

      await user.type(screen.getByLabelText("ISBN"), "9780804429");

      expect(screen.queryByRole("button", addX)).not.toBeInTheDocument();
    });
  });
});
