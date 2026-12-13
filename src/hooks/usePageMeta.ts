import { useEffect } from "react";
import { useLocation } from "react-router";
import { HOME_DESCRIPTION, SITE_URL } from "../seo/homeMeta";

interface PageMeta {
  description: string;
  // Datos estructurados (schema.org) de la página, si los tiene.
  jsonLd?: Record<string, unknown>;
  // Páginas que no deben aparecer en Google (p. ej. el 404).
  noindex?: boolean;
}

const makeElement = (tag: string, attributes: Record<string, string>) => () => {
  const element = document.createElement(tag);
  Object.entries(attributes).forEach(([name, value]) =>
    element.setAttribute(name, value),
  );

  return element;
};

// Pone `value` en el atributo de una etiqueta del `<head>` (creándola si no
// existe) y devuelve la función que lo deshace. `homeValue` es el de la portada:
// una página prerenderizada ya llega con su valor puesto, así que «el anterior»
// sería el suyo y al ir a la portada se quedaría el de la página que se deja.
interface HeadAttribute {
  selector: string;
  create: () => HTMLElement;
  attribute: string;
  value: string;
  homeValue?: string;
}

const setHeadAttribute = ({
  selector,
  create,
  attribute,
  value,
  homeValue,
}: HeadAttribute) => {
  let element = document.head.querySelector<HTMLElement>(selector);
  const created = element === null;

  if (!element) {
    element = create();
    document.head.appendChild(element);
  }

  const previous = element.getAttribute(attribute);
  element.setAttribute(attribute, value);

  return () => {
    if (created) {
      element.remove();
    } else if (previous !== null) {
      element.setAttribute(
        attribute,
        previous === value && homeValue !== undefined ? homeValue : previous,
      );
    }
  };
};

// Añade los datos estructurados, salvo que la página prerenderizada ya los
// lleve idénticos: duplicarlos haría que Google los leyera dos veces.
const addJsonLd = (jsonLdText: string) => {
  const alreadyThere = Array.from(
    document.head.querySelectorAll('script[type="application/ld+json"]'),
  ).some((script) => {
    try {
      return (
        JSON.stringify(JSON.parse(script.textContent ?? "")) === jsonLdText
      );
    } catch {
      return false;
    }
  });

  if (alreadyThere) {
    return () => undefined;
  }

  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.textContent = jsonLdText;
  document.head.appendChild(script);

  return () => script.remove();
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
    const undo = [
      setHeadAttribute({
        selector: 'link[rel="canonical"]',
        create: makeElement("link", { rel: "canonical" }),
        attribute: "href",
        value: url,
        homeValue: `${SITE_URL}/`,
      }),
      setHeadAttribute({
        selector: 'meta[property="og:url"]',
        create: makeElement("meta", { property: "og:url" }),
        attribute: "content",
        value: url,
        homeValue: `${SITE_URL}/`,
      }),
      setHeadAttribute({
        selector: 'meta[name="description"]',
        create: makeElement("meta", { name: "description" }),
        attribute: "content",
        value: description,
        homeValue: HOME_DESCRIPTION,
      }),
      setHeadAttribute({
        selector: 'meta[property="og:description"]',
        create: makeElement("meta", { property: "og:description" }),
        attribute: "content",
        value: description,
        homeValue: HOME_DESCRIPTION,
      }),
    ];

    if (noindex) {
      undo.push(
        setHeadAttribute({
          selector: 'meta[name="robots"]',
          create: makeElement("meta", { name: "robots" }),
          attribute: "content",
          value: "noindex",
        }),
      );
    }

    if (jsonLdText) {
      undo.push(addJsonLd(jsonLdText));
    }

    return () => undo.forEach((restore) => restore());
  }, [url, description, jsonLdText, noindex]);
};
