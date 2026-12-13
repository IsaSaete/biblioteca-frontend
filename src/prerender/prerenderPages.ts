import { faqContent } from "../domains/landing/content/faqContent";
import { faqPageJsonLd } from "../domains/landing/content/faqPageJsonLd";
import { privacyContent } from "../domains/legal/content/privacyContent";
import { termsContent } from "../domains/legal/content/termsContent";
import { formatPageTitle } from "../hooks/useDocumentTitle";

export interface PrerenderPage {
  path: string;
  // Sin `head`, la página conserva el `<head>` de `index.html` (la portada).
  head?: {
    title: string;
    description: string;
    jsonLd?: Record<string, unknown>;
  };
}

// Páginas públicas con contenido que se genera en el build. Cada una lleva en
// el HTML lo mismo que pone en el navegador `usePageMeta`.
export const prerenderPages: PrerenderPage[] = [
  { path: "/" },
  {
    path: "/faq",
    head: {
      title: formatPageTitle(faqContent.title),
      description: faqContent.description,
      jsonLd: faqPageJsonLd(faqContent.items),
    },
  },
  {
    path: "/privacy",
    head: {
      title: formatPageTitle(privacyContent.title),
      description: privacyContent.description,
    },
  },
  {
    path: "/terms",
    head: {
      title: formatPageTitle(termsContent.title),
      description: termsContent.description,
    },
  },
];
