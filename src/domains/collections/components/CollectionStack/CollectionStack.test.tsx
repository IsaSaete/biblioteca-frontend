import { fireEvent, render, screen } from "@testing-library/react";
import CollectionStack from "./CollectionStack";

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

describe("Given the stack of covers of a collection", () => {
  describe("When it has covers", () => {
    it("Then every cover is shown, decorative", () => {
      const { container } = render(
        <CollectionStack
          coverUrls={[
            "https://covers.openlibrary.org/b/id/1-M.jpg",
            "https://covers.openlibrary.org/b/id/2-M.jpg",
          ]}
        />,
      );

      expect(images(container)).toHaveLength(2);
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });
  });

  describe("When a cover is the «image not available» of Google", () => {
    it("Then that image is not shown", () => {
      const { container } = render(
        <CollectionStack
          coverUrls={[
            "https://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&source=gbs_api",
          ]}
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
    it("Then it falls back to the next image and, if there is none, shows nothing broken", () => {
      const { container } = render(
        <CollectionStack coverUrls={["https://example.com/cover.jpg"]} />,
      );

      fireEvent.error(images(container)[0] as HTMLImageElement);

      expect(images(container)).toHaveLength(0);
    });
  });

  describe("When the collection has no covers", () => {
    it("Then an empty dashed space is shown", () => {
      const { container } = render(<CollectionStack coverUrls={[]} />);

      expect(images(container)).toHaveLength(0);
    });
  });
});
