import { isValidElement } from "react";
import { matchRoutes } from "react-router";
import AppLayout from "../components/navigation/AppLayout/AppLayout";
import { routes } from "./router";

const hasNavigation = (pathname: string): boolean =>
  (matchRoutes(routes, pathname) ?? []).some(
    ({ route }) =>
      isValidElement(route.element) && route.element.type === AppLayout,
  );

describe("Given the routes of the app with a session", () => {
  describe.each([
    "/home",
    "/library",
    "/library/book-1",
    "/library/book-1/quotes",
    "/collections",
    "/collections/col-1",
    "/wishlist",
    "/wishlist/collections/col-1",
    "/quotes",
    "/quotes/quote-1",
    "/profile",
    "/profile/edit",
    "/profile/edit/email",
    "/profile/edit/password",
    "/profile/delete-account",
  ])("When the path is %s", (pathname) => {
    it("Then it lives inside the layout that has the navigation", () => {
      expect(hasNavigation(pathname)).toBe(true);
    });
  });

  describe.each(["/onboarding", "/login", "/register", "/"])(
    "When the path is %s",
    (pathname) => {
      it("Then it has no navigation: it is not part of the app yet", () => {
        expect(hasNavigation(pathname)).toBe(false);
      });
    },
  );
});
