import { z } from "zod";

export const MAX_QUOTE_LENGTH = 5000;
export const MAX_SOURCE_LENGTH = 120;

const PAGE_PATTERN = /^([1-9]\d{0,4})?$/;

// `text` obligatorio y de hasta 5.000 caracteres; `page` es opcional, pero si
// se escribe debe ser un entero positivo. `pageEnd` también, y además mayor que
// `page` y solo si hay `page` (api-contract.md, `quotes`; D-078).
export const quoteSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Escribe la cita")
      .max(MAX_QUOTE_LENGTH, `Máximo ${MAX_QUOTE_LENGTH} caracteres`),
    page: z
      .string()
      .trim()
      .regex(PAGE_PATTERN, "Escribe un número de página válido"),
    pageEnd: z
      .string()
      .trim()
      .regex(PAGE_PATTERN, "Escribe un número de página válido"),
    // Solo se muestra (y se envía) en las citas sin libro.
    source: z
      .string()
      .trim()
      .max(MAX_SOURCE_LENGTH, `Máximo ${MAX_SOURCE_LENGTH} caracteres`),
  })
  .superRefine((values, context) => {
    if (values.pageEnd === "") {
      return;
    }

    if (values.page === "") {
      context.addIssue({
        code: "custom",
        path: ["pageEnd"],
        message: "Escribe también la página en la que empieza",
      });
    } else if (Number(values.pageEnd) <= Number(values.page)) {
      context.addIssue({
        code: "custom",
        path: ["pageEnd"],
        message: "Tiene que ser mayor que la página de inicio",
      });
    }
  });

export type QuoteFormValues = z.infer<typeof quoteSchema>;
