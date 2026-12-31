import { renderBookImage } from "./renderBookImage";

const loadShareCover = vi.fn();

vi.mock("./loadShareCover", () => ({
  loadShareCover: (...args: unknown[]) => loadShareCover(...args),
}));

const written: string[] = [];
const drawImage = vi.fn();

// El jsdom no tiene lienzo: basta con anotar lo que se escribe y se dibuja.
const context = {
  fillRect: vi.fn(),
  fillText: (text: string) => written.push(text),
  measureText: (text: string) => ({ width: text.length * 10 }),
  drawImage,
  save: vi.fn(),
  restore: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  closePath: vi.fn(),
  fill: vi.fn(),
};

const book = {
  title: "Solaris",
  authors: ["Stanisław Lem"],
  fallback: { background: "#000000", text: "#ffffff" },
};
const colors = {
  background: "#ffffff",
  text: "#000000",
  muted: "#555555",
  accent: "#aa0000",
};

describe("Given the image of a book to share", () => {
  beforeEach(() => {
    written.length = 0;
    drawImage.mockReset();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as unknown as CanvasRenderingContext2D &
        ImageBitmapRenderingContext,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) =>
      done(new Blob(["png"], { type: "image/png" })),
    );
  });

  afterEach(() => vi.restoreAllMocks());

  describe("When the cover can be drawn", () => {
    it("Then it draws it with the title and the author once", async () => {
      loadShareCover.mockResolvedValue({
        naturalWidth: 400,
        naturalHeight: 600,
      });

      await renderBookImage(book, colors, "square");

      expect(drawImage).toHaveBeenCalled();
      expect(written.filter((text) => text === "Solaris")).toHaveLength(1);
      expect(written).toContain("Stanisław Lem");
    });
  });

  describe("When there is no usable cover", () => {
    it("Then the title is written once, on the drawn cover", async () => {
      loadShareCover.mockResolvedValue(null);

      await renderBookImage(book, colors, "story");

      expect(drawImage).not.toHaveBeenCalled();
      expect(written.filter((text) => text === "Solaris")).toHaveLength(1);
      expect(written).toContain("Stanisław Lem");
    });
  });
});
