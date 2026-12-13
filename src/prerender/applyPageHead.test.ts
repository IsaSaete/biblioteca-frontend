import indexHtml from "../../index.html?raw";
import { applyPageHead } from "./applyPageHead";

const template = indexHtml;

describe("Given the compiled index.html and a prerendered page", () => {
  describe("When it is the front page", () => {
    it("Then only the content goes inside #root and the head is untouched", () => {
      const html = applyPageHead(template, { path: "/" }, "<main>Hola</main>");

      expect(html).toContain('<div id="root"><main>Hola</main></div>');
      expect(html).toContain(
        '<link rel="canonical" href="https://glosaapp.com/"',
      );
      expect(html).toContain("WebApplication");
    });
  });

  describe("When it is another page with structured data", () => {
    const html = applyPageHead(
      template,
      {
        path: "/faq",
        head: {
          title: "Preguntas | Glosa",
          description: 'Dudas & "respuestas"',
          jsonLd: { "@type": "FAQPage", name: "a</script>" },
        },
      },
      "<main>FAQ</main>",
    );

    it("Then the title, description and canonical URL are its own", () => {
      expect(html).toContain("<title>Preguntas | Glosa</title>");
      expect(html).toContain(
        '<meta name="description" content="Dudas &amp; &quot;respuestas&quot;" />',
      );
      expect(html).toContain(
        '<link rel="canonical" href="https://glosaapp.com/faq" />',
      );
      expect(html).toContain(
        '<meta property="og:url" content="https://glosaapp.com/faq" />',
      );
      expect(html).toContain(
        '<meta property="og:title" content="Preguntas | Glosa" />',
      );
    });

    it("Then the front page structured data is replaced by its own, escaped", () => {
      expect(html).not.toContain("WebApplication");
      expect(html.match(/application\/ld\+json/g)).toHaveLength(1);
      expect(html).toContain("a\\u003c/script>");
    });
  });

  describe("When it is a page without structured data", () => {
    it("Then the front page structured data is removed", () => {
      const html = applyPageHead(
        template,
        {
          path: "/terms",
          head: { title: "Términos | Glosa", description: "x" },
        },
        "",
      );

      expect(html).not.toContain("ld+json");
    });
  });

  describe("When the template does not have what must be replaced", () => {
    it("Then it fails instead of publishing a page with another page's metadata", () => {
      expect(() =>
        applyPageHead("<html></html>", { path: "/faq" }, ""),
      ).toThrow("Prerender");
    });
  });
});
