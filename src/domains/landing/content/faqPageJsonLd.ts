interface FaqItem {
  question: string;
  answer: string;
}

// Datos estructurados de la página de preguntas. Los usan la propia página y el
// prerenderizado del build, para que digan lo mismo.
export const faqPageJsonLd = (items: readonly FaqItem[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: { "@type": "Answer", text: item.answer },
  })),
});
