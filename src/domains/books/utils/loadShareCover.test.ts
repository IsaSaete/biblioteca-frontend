import { loadShareCover } from "./loadShareCover";

const requested: string[] = [];

// El jsdom no descarga imágenes: aquí cada una «carga» o falla según su URL.
const stubImages = (width: (url: string) => number) =>
  vi.stubGlobal(
    "Image",
    class {
      crossOrigin = "";
      naturalWidth = 0;
      naturalHeight = 600;
      onload: () => void = () => undefined;
      onerror: () => void = () => undefined;
      set src(url: string) {
        requested.push(url);
        this.naturalWidth = width(url);
        queueMicrotask(() =>
          this.naturalWidth > 0 ? this.onload() : this.onerror(),
        );
      }
    },
  );

describe("Given the cover to draw on a shared image", () => {
  beforeEach(() => {
    requested.length = 0;
  });

  afterEach(() => vi.unstubAllGlobals());

  describe("When the book has no cover", () => {
    it("Then there is none", async () => {
      expect(await loadShareCover(undefined)).toBeNull();
    });
  });

  describe("When the server allows drawing it", () => {
    it("Then it is returned, asked for apart from the page cache", async () => {
      stubImages(() => 400);

      const image = await loadShareCover(
        "https://covers.openlibrary.org/b/id/1-M.jpg",
      );

      expect(image).not.toBeNull();
      expect(requested[0]).toContain("share=1");
    });
  });

  describe("When no size can be loaded", () => {
    it("Then there is none", async () => {
      stubImages(() => 0);

      expect(
        await loadShareCover(
          "https://books.google.com/books/content?id=a&zoom=1",
        ),
      ).toBeNull();
    });
  });

  describe("When the provider answers with an empty image", () => {
    it("Then it is discarded", async () => {
      stubImages(() => 1);

      expect(
        await loadShareCover("https://covers.openlibrary.org/b/id/1-M.jpg"),
      ).toBeNull();
    });
  });
});
