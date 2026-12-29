import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_SHARE_DATA } from "./appShareData";
import ShareAppRow from "./ShareAppRow";

const press = async (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Compartir Glosa" }));

afterEach(() => {
  Reflect.deleteProperty(navigator, "share");
});

const stubShare = (share: () => Promise<void>) =>
  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: share,
  });

describe("Given the row to share the app", () => {
  describe("When the device has a share menu", () => {
    it("Then it opens it with the address of the app", async () => {
      const user = userEvent.setup();
      const share = vi.fn().mockResolvedValue(undefined);
      stubShare(share);
      render(<ShareAppRow />);

      await press(user);

      expect(share).toHaveBeenCalledWith(APP_SHARE_DATA);
    });
  });

  describe("When the user closes the share menu without choosing", () => {
    it("Then no error is shown", async () => {
      const user = userEvent.setup();
      stubShare(() => Promise.reject(new DOMException("closed", "AbortError")));
      render(<ShareAppRow />);

      await press(user);

      expect(
        screen.queryByText("No se pudo compartir"),
      ).not.toBeInTheDocument();
    });
  });

  describe("When the device has no share menu", () => {
    it("Then it copies the address and says so", async () => {
      const user = userEvent.setup();
      render(<ShareAppRow />);

      await press(user);

      expect(screen.getByText("Enlace copiado")).toBeInTheDocument();
      expect(await navigator.clipboard.readText()).toBe(APP_SHARE_DATA.url);
    });
  });
});
