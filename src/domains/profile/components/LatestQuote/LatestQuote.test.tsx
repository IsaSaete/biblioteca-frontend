import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { renderRoutes } from "../../../../test/renderRoutes";
import { server } from "../../../../test/server";
import LatestQuote from "./LatestQuote";

const baseUrl = import.meta.env.VITE_API_URL;
const routes = [{ path: "/profile", element: <LatestQuote /> }];

const useQuotes = (texts: string[]) =>
  server.use(
    http.get(`${baseUrl}/quotes`, () =>
      HttpResponse.json({
        items: texts.map((text, index) => ({
          id: `q${index}`,
          text,
          createdAt: "2026-10-26T10:00:00.000Z",
        })),
        nextCursor: null,
        total: texts.length,
      }),
    ),
  );

describe("Given the latest quote of Profile", () => {
  describe("When the user has quotes", () => {
    it("Then it shows the newest one, to read and open, without its menu", async () => {
      useQuotes(["La más reciente", "La anterior"]);

      renderRoutes(routes, ["/profile"]);

      expect(
        await screen.findByRole("link", { name: /La más reciente/ }),
      ).toHaveAttribute("href", "/quotes/q0");
      expect(screen.queryByText("La anterior")).not.toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("When the user has no quotes", () => {
    it("Then it takes no room", async () => {
      useQuotes([]);

      const { store } = renderRoutes(routes, ["/profile"]);
      await vi.waitFor(() =>
        expect(
          Object.values(store.getState().quotesApi.queries)[0]?.status,
        ).toBe("fulfilled"),
      );

      expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    });
  });
});
