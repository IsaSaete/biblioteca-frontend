import { SITE_URL } from "../seo/homeMeta";
import type { PrerenderPage } from "./prerenderPages";

const escapeAttribute = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Sustituye una etiqueta del `<head>` y falla si no la encuentra: así un cambio
// en `index.html` rompe el build en vez de dejar una página con metadatos de
// otra.
const replaceOnce = (html: string, pattern: RegExp, replacement: string) => {
  if (!pattern.test(html)) {
    throw new Error(`Prerender: no se encontró ${pattern} en index.html`);
  }

  return html.replace(pattern, () => replacement);
};

const metaPattern = (attribute: "name" | "property", value: string) =>
  new RegExp(`<meta\\s+${attribute}="${value}"\\s+content="[^"]*"\\s*/?>`);

const metaTag = (
  attribute: "name" | "property",
  value: string,
  content: string,
) => `<meta ${attribute}="${value}" content="${escapeAttribute(content)}" />`;

// Parte de la plantilla `index.html` ya compilada (con un `#root` vacío) y
// devuelve la de una página: su HTML dentro de `#root` y, si no es la portada,
// su título, descripción, URL canónica y datos estructurados en el `<head>`.
export const applyPageHead = (
  template: string,
  page: PrerenderPage,
  bodyHtml: string,
) => {
  let html = replaceOnce(
    template,
    /<div id="root"><\/div>/,
    `<div id="root">${bodyHtml}</div>`,
  );

  if (!page.head) {
    return html;
  }

  const { title, description, jsonLd } = page.head;
  const url = `${SITE_URL}${page.path}`;

  html = replaceOnce(
    html,
    /<title>[^<]*<\/title>/,
    `<title>${escapeAttribute(title)}</title>`,
  );
  html = replaceOnce(
    html,
    metaPattern("name", "description"),
    metaTag("name", "description", description),
  );
  html = replaceOnce(
    html,
    metaPattern("property", "og:title"),
    metaTag("property", "og:title", title),
  );
  html = replaceOnce(
    html,
    metaPattern("property", "og:description"),
    metaTag("property", "og:description", description),
  );
  html = replaceOnce(
    html,
    metaPattern("property", "og:url"),
    metaTag("property", "og:url", url),
  );
  html = replaceOnce(
    html,
    metaPattern("name", "twitter:title"),
    metaTag("name", "twitter:title", title),
  );
  html = replaceOnce(
    html,
    metaPattern("name", "twitter:description"),
    metaTag("name", "twitter:description", description),
  );
  html = replaceOnce(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeAttribute(url)}" />`,
  );

  // Los datos estructurados de la portada (WebSite y WebApplication) no son de
  // esta página: se quitan y, si la página tiene los suyos, se ponen en su lugar.
  const homeJsonLd = /<script type="application\/ld\+json">[\s\S]*?<\/script>/;
  const pageJsonLd = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`
    : "";

  return replaceOnce(html, homeJsonLd, pageJsonLd);
};
