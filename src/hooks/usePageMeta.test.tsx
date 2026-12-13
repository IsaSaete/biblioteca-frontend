import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { HOME_DESCRIPTION } from "../seo/homeMeta";
import { usePageMeta } from "./usePageMeta";

interface ScreenProps {
  noindex?: boolean;
  jsonLd?: Record<string, unknown>;
}

const Screen = ({ noindex, jsonLd }: ScreenProps) => {
  usePageMeta({
    description: "Las preguntas más habituales.",
    noindex,
    jsonLd,
  });

  return null;
};

const renderAt = (path: string, props: ScreenProps = {}) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Screen {...props} />
    </MemoryRouter>,
  );

const canonical = () =>
  document.head.querySelector('link[rel="canonical"]')?.getAttribute("href");
const description = () =>
  document.head
    .querySelector('meta[name="description"]')
    ?.getAttribute("content");

describe("Given a public page with its own metadata", () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <meta name="description" content="Portada" />
      <meta property="og:description" content="Portada" />
      <meta property="og:url" content="https://glosaapp.com/" />
      <link rel="canonical" href="https://glosaapp.com/" />`;
  });

  describe("When it is shown at /faq", () => {
    it("Then the canonical URL and the description are the page's own", () => {
      renderAt("/faq");

      expect(canonical()).toBe("https://glosaapp.com/faq");
      expect(description()).toBe("Las preguntas más habituales.");
      expect(
        document.head
          .querySelector('meta[property="og:url"]')
          ?.getAttribute("content"),
      ).toBe("https://glosaapp.com/faq");
    });
  });

  describe("When the path ends with a slash", () => {
    it("Then the canonical URL has no trailing slash", () => {
      renderAt("/faq/");

      expect(canonical()).toBe("https://glosaapp.com/faq");
    });
  });

  describe("When it is closed", () => {
    it("Then the front page metadata comes back", () => {
      const { unmount } = renderAt("/faq");

      unmount();

      expect(canonical()).toBe("https://glosaapp.com/");
      expect(description()).toBe("Portada");
    });
  });

  describe("When the page must not be indexed", () => {
    it("Then it asks search engines not to index it, and stops when closed", () => {
      const { unmount } = renderAt("/nada", { noindex: true });
      const robots = () =>
        document.head
          .querySelector('meta[name="robots"]')
          ?.getAttribute("content");

      expect(robots()).toBe("noindex");

      unmount();

      expect(robots()).toBeUndefined();
    });
  });

  describe("When the page has structured data", () => {
    it("Then it adds it as JSON-LD and removes it when closed", () => {
      const { unmount } = renderAt("/faq", {
        jsonLd: { "@type": "FAQPage" },
      });
      const script = () =>
        document.head.querySelector('script[type="application/ld+json"]');

      expect(script()?.textContent).toBe('{"@type":"FAQPage"}');

      unmount();

      expect(script()).toBeNull();
    });
  });

  describe("When the page came prerendered with its own metadata", () => {
    beforeEach(() => {
      document.head.innerHTML = `
        <meta name="description" content="Las preguntas más habituales." />
        <meta property="og:description" content="Las preguntas más habituales." />
        <meta property="og:url" content="https://glosaapp.com/faq" />
        <link rel="canonical" href="https://glosaapp.com/faq" />
        <script type="application/ld+json">{ "@type": "FAQPage" }</script>`;
    });

    it("Then the structured data is not added twice", () => {
      renderAt("/faq", { jsonLd: { "@type": "FAQPage" } });

      expect(
        document.head.querySelectorAll('script[type="application/ld+json"]'),
      ).toHaveLength(1);
    });

    it("Then closing it brings back the front page metadata", () => {
      const { unmount } = renderAt("/faq");

      unmount();

      expect(canonical()).toBe("https://glosaapp.com/");
      expect(description()).toBe(HOME_DESCRIPTION);
    });
  });
});
