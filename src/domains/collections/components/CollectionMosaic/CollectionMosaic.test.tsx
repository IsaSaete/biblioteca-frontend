import { fireEvent, render } from "@testing-library/react";
import CollectionMosaic from "./CollectionMosaic";

const images = (container: HTMLElement) =>
  [...container.querySelectorAll("img")] as HTMLImageElement[];

const load = (image: HTMLImageElement, width: number, height: number) => {
  Object.defineProperty(image, "naturalWidth", {
    value: width,
    configurable: true,
  });
  Object.defineProperty(image, "naturalHeight", {
    value: height,
    configurable: true,
  });
  fireEvent.load(image);
};

describe("Given the mosaic of covers of a collection", () => {
  describe("When it has covers", () => {
    it("Then every cover is shown, as decoration", () => {
      const { container } = render(
        <CollectionMosaic
          coverUrls={[
            "https://covers.openlibrary.org/b/id/1-M.jpg",
            "https://covers.openlibrary.org/b/id/2-M.jpg",
            "https://covers.openlibrary.org/b/id/3-M.jpg",
          ]}
          count={3}
        />,
      );

      expect(images(container)).toHaveLength(3);
      expect(
        container.querySelector("[aria-hidden='true']"),
      ).toBeInTheDocument();
    });
  });

  describe("When it has more than four covers", () => {
    it("Then only the first four are shown", () => {
      const { container } = render(
        <CollectionMosaic
          coverUrls={[1, 2, 3, 4, 5].map(
            (id) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`,
          )}
          count={5}
        />,
      );

      expect(images(container)).toHaveLength(4);
    });
  });

  describe("When a cover is the «image not available» of Google", () => {
    it("Then that image is not shown", () => {
      const { container } = render(
        <CollectionMosaic
          coverUrls={[
            "https://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&source=gbs_api",
          ]}
          count={1}
        />,
      );

      // Primero se prueba la medida ampliada, que es el aviso de 575 × 750.
      load(images(container)[0] as HTMLImageElement, 575, 750);
      // Luego la original, que es el aviso pequeño de 128 × 170.
      load(images(container)[0] as HTMLImageElement, 128, 170);

      expect(images(container)).toHaveLength(0);
    });
  });

  describe("When a cover fails to load", () => {
    it("Then it shows a plain space, not a broken image", () => {
      const { container } = render(
        <CollectionMosaic
          coverUrls={["https://example.com/cover.jpg"]}
          count={1}
        />,
      );

      fireEvent.error(images(container)[0] as HTMLImageElement);

      expect(images(container)).toHaveLength(0);
    });
  });

  describe("When the collection has no covers", () => {
    it("Then an empty dashed space is shown", () => {
      const { container } = render(
        <CollectionMosaic coverUrls={[]} count={0} />,
      );

      expect(images(container)).toHaveLength(0);
    });
  });

  describe("When it has fewer books than spaces", () => {
    it("Then it tells a book without cover apart from an empty space", () => {
      const { container } = render(
        <CollectionMosaic coverUrls={[]} count={3} />,
      );

      expect(container.querySelectorAll("[data-slot='book']")).toHaveLength(3);
      expect(container.querySelectorAll("[data-slot='empty']")).toHaveLength(1);
    });
  });
});
