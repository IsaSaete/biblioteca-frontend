import { useEffect } from "react";
import { useLocation } from "react-router";

export const SITE_URL = "https://glosaapp.com";

interface PageMeta {
  description: string;
  // Datos estructurados (schema.org) de la página, si los tiene.
  jsonLd?: Record<string, unknown>;
  // Páginas que no deben aparecer en Google (p. ej. el 404).
  noindex?: boolean;
}

const upsertHead = (selector: string, create: () => HTMLElement) => {
  const existing = document.head.querySelector<HTMLElement>(selector);

  if (existing) {
    return { element: existing, created: false };
  }

  const element = create();
  document.head.appendChild(element);

  return { element, created: true };
};

const setAttribute = (
  selector: string,
  create: () => HTMLElement,
  attribute: string,
  value: string,
) => {
  const { element, created } = upsertHead(selector, create);
  const previous = element.getAttribute(attribute);
  element.setAttribute(attribute, value);

  return () => {
    if (created) {
      element.remove();
    } else if (previous !== null) {
      element.setAttribute(attribute, previous);
    }
  };
};

const makeElement = (tag: string, attributes: Record<string, string>) => () => {
  const element = document.createElement(tag);
  Object.entries(attributes).forEach(([name, value]) =>
    element.setAttribute(name, value),
  );

  return element;
};

// El HTML base (`index.html`) lleva los metadatos de la portada. Cada página
// pública con contenido propio (preguntas, legales) los sustituye mientras está
// montada: sin esto, `/faq` heredaría el `canonical` de `/` y Google la trataría
// como un duplicado de la portada. Al salir se restauran los anteriores.
export const usePageMeta = ({ description, jsonLd, noindex }: PageMeta) => {
  const { pathname } = useLocation();
  const url = `${SITE_URL}${pathname === "/" ? "/" : pathname.replace(/\/$/, "")}`;
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : undefined;

  useEffect(() => {
    const restore = [
      setAttribute(
        'link[rel="canonical"]',
        makeElement("link", { rel: "canonical" }),
        "href",
        url,
      ),
      setAttribute(
        'meta[property="og:url"]',
        makeElement("meta", { property: "og:url" }),
        "content",
        url,
      ),
      setAttribute(
        'meta[name="description"]',
        makeElement("meta", { name: "description" }),
        "content",
        description,
      ),
      setAttribute(
        'meta[property="og:description"]',
        makeElement("meta", { property: "og:description" }),
        "content",
        description,
      ),
    ];

    if (noindex) {
      restore.push(
        setAttribute(
          'meta[name="robots"]',
          makeElement("meta", { name: "robots" }),
          "content",
          "noindex",
        ),
      );
    }

    let script: HTMLScriptElement | undefined;

    if (jsonLdText) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = jsonLdText;
      document.head.appendChild(script);
    }

    return () => {
      restore.forEach((undo) => undo());
      script?.remove();
    };
  }, [url, description, jsonLdText, noindex]);
};
