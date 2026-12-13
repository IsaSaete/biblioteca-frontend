import { fireEvent, render, screen } from "@testing-library/react";
import BookCover from "./BookCover";

const loadWithSize = (image: HTMLElement, width: number, height: number) => {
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

describe("Given the cover of a book", () => {
  describe("When it has a cover URL", () => {
    it("Then it shows the image lazily loaded with an accessible name", () => {
      render(
        <BookCover
          title="Cien años de soledad"
          coverUrl="https://example.com/cover.jpg"
        />,
      );

      const image = screen.getByRole("img", {
        name: "Portada de Cien años de soledad",
      });
      expect(image).toHaveAttribute("src", "https://example.com/cover.jpg");
      expect(image).toHaveAttribute("loading", "lazy");
    });
  });

  describe("When the cover comes from a provider that offers a bigger size", () => {
    it("Then it asks for the bigger size so it is not pixelated", () => {
      render(
        <BookCover
          title="Cien años de soledad"
          coverUrl="https://covers.openlibrary.org/b/id/8231856-M.jpg"
        />,
      );

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        "https://covers.openlibrary.org/b/id/8231856-L.jpg",
      );
    });

    it("Then, if the bigger size fails, it tries the original url before giving up", () => {
      render(
        <BookCover
          title="Cien años de soledad"
          coverUrl="https://covers.openlibrary.org/b/id/8231856-M.jpg"
        />,
      );

      fireEvent.error(screen.getByRole("img"));

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        "https://covers.openlibrary.org/b/id/8231856-M.jpg",
      );

      fireEvent.error(screen.getByRole("img"));

      expect(
        screen.queryByRole("img", { name: "Portada de Cien años de soledad" }),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("generated-cover")).toBeInTheDocument();
    });
  });

  describe('When Google Books has no cover in the bigger size and answers with its "image not available" picture', () => {
    const googleUrl =
      "https://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&edge=curl";

    it("Then it goes back to the original url, which does have the cover", () => {
      render(<BookCover title="Cien años de soledad" coverUrl={googleUrl} />);

      loadWithSize(screen.getByRole("img"), 575, 750);

      expect(screen.getByRole("img")).toHaveAttribute("src", googleUrl);
    });

    it("Then the 300 x 391 picture Google gives for records with only a small cover also goes back to the original", () => {
      render(<BookCover title="Poema del Cante Jondo" coverUrl={googleUrl} />);

      loadWithSize(screen.getByRole("img"), 300, 391);

      expect(screen.getByRole("img")).toHaveAttribute("src", googleUrl);
    });

    it("Then, if the original is also the empty picture, it shows the Glosa bookmark and never that picture", () => {
      render(<BookCover title="Poema del Cante Jondo" coverUrl={googleUrl} />);

      loadWithSize(screen.getByRole("img"), 300, 391);
      loadWithSize(screen.getByRole("img"), 128, 170);

      expect(
        screen.queryByRole("img", { name: "Portada de Cien años de soledad" }),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("generated-cover")).toBeInTheDocument();
    });

    it("Then a normal bigger cover is kept", () => {
      render(<BookCover title="Cien años de soledad" coverUrl={googleUrl} />);

      loadWithSize(screen.getByRole("img"), 300, 464);

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        expect.stringContaining("zoom=2"),
      );
    });
  });

  describe("When the cover is one of the first visible ones", () => {
    it("Then it is loaded eagerly with high priority instead of lazily", () => {
      render(
        <BookCover
          title="Cien años de soledad"
          coverUrl="https://books.google.com/cover.jpg"
          priority
        />,
      );

      const image = screen.getByRole("img");
      expect(image).toHaveAttribute("loading", "eager");
      expect(image).toHaveAttribute("fetchpriority", "high");
    });
  });

  describe("When it has no cover URL", () => {
    it("Then it shows a generated cover instead of an image", () => {
      render(<BookCover title="Cien años de soledad" />);

      expect(
        screen.queryByRole("img", { name: "Portada de Cien años de soledad" }),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("generated-cover")).toBeInTheDocument();
    });
  });

  describe("When the image fails to load", () => {
    it("Then it falls back to the generated cover", () => {
      render(
        <BookCover
          title="Cien años de soledad"
          coverUrl="https://example.com/broken.jpg"
        />,
      );

      fireEvent.error(screen.getByRole("img"));

      expect(
        screen.queryByRole("img", { name: "Portada de Cien años de soledad" }),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("generated-cover")).toBeInTheDocument();
    });
  });

  describe("When no real image is left", () => {
    it("Then the generated cover carries the title, the author and the notice", () => {
      render(
        <BookCover
          title="Cien años de soledad"
          author="Gabriel García Márquez"
          spineColor="#1F2A44"
        />,
      );

      const cover = screen.getByRole("img", {
        name: "Portada no disponible de Cien años de soledad",
      });
      const texts = Array.from(
        cover.querySelectorAll("[data-text]"),
        (element) => element.getAttribute("data-text"),
      );
      expect(texts).toEqual([
        "Cien años de soledad",
        "Gabriel García Márquez",
        "Portada no disponible",
      ]);
    });

    it("Then, inside a link that already names the book, it is hidden from screen readers", () => {
      render(<BookCover title="Cien años de soledad" decorative />);

      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.getByTestId("generated-cover")).toBeInTheDocument();
    });
  });

  describe("When the provider answers with an empty 1 pixel picture", () => {
    it("Then it is not a cover and the next option is tried", () => {
      render(
        <BookCover
          title="Cien años de soledad"
          coverUrl="https://example.com/empty.gif"
        />,
      );

      loadWithSize(screen.getByRole("img"), 1, 1);

      expect(
        screen.queryByRole("img", { name: "Portada de Cien años de soledad" }),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("generated-cover")).toBeInTheDocument();
    });
  });

  describe("When the biggest size is asked and it is not available", () => {
    it("Then it falls back to the enlarged one, and then to the saved one", () => {
      const googleUrl =
        "https://books.google.com/books/content?id=abc&printsec=frontcover&img=1&zoom=1&edge=curl&source=gbs_api";
      render(
        <BookCover title="Cien años de soledad" coverUrl={googleUrl} large />,
      );

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        expect.stringContaining("zoom=3"),
      );

      loadWithSize(screen.getByRole("img"), 575, 750);

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        expect.stringContaining("zoom=2"),
      );

      loadWithSize(screen.getByRole("img"), 300, 464);

      expect(screen.getByRole("img")).toHaveAttribute(
        "src",
        expect.stringContaining("zoom=2"),
      );
    });
  });
});
