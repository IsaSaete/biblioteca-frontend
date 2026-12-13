import type { RouteObject } from "react-router";
import { preloadLazyRoutes } from "./preloadLazyRoutes";

describe("Given routes that are downloaded on demand", () => {
  describe("When the current page's route is preloaded", () => {
    it("Then its screen is loaded and the route no longer waits for it", async () => {
      const Faq = () => null;
      const lazyOther = vi.fn(async () => ({ Component: () => null }));
      const routes: RouteObject[] = [
        { path: "/faq", lazy: async () => ({ Component: Faq }) },
        { path: "/terms", lazy: lazyOther },
      ];

      await preloadLazyRoutes(routes, "/faq");

      expect(routes[0].Component).toBe(Faq);
      expect(routes[0].lazy).toBeUndefined();
      expect(lazyOther).not.toHaveBeenCalled();
      expect(routes[1].lazy).toBe(lazyOther);
    });
  });

  describe("When no route matches", () => {
    it("Then nothing happens", async () => {
      await expect(
        preloadLazyRoutes([{ path: "/faq" }], "/nada"),
      ).resolves.toBeUndefined();
    });
  });
});
