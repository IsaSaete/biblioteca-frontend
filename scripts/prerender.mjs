// Se ejecuta tras `vite build` (ver `npm run build`). Genera el HTML de las
// páginas públicas con contenido (portada, preguntas, privacidad y términos)
// para que buscadores y asistentes de IA lo reciban ya escrito, sin tener que
// ejecutar JavaScript.
//
// Resultado en `dist/`:
//   index.html       portada prerenderizada (la sirve `/`)
//   app.html         plantilla con `#root` vacío: la sirve el resto de rutas
//                    de la app (`_redirects`: `/* /app.html 200`)
//   faq/index.html, privacy/index.html, terms/index.html
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createServer } from "vite";

const dist = join(process.cwd(), "dist");
const template = await readFile(join(dist, "index.html"), "utf8");

const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const { renderRoute } = await server.ssrLoadModule(
    "/src/prerender/renderRoute.tsx",
  );
  const { applyPageHead } = await server.ssrLoadModule(
    "/src/prerender/applyPageHead.ts",
  );
  const { prerenderPages } = await server.ssrLoadModule(
    "/src/prerender/prerenderPages.ts",
  );

  await writeFile(join(dist, "app.html"), template);

  for (const page of prerenderPages) {
    const html = applyPageHead(template, page, await renderRoute(page.path));
    const folder = join(dist, page.path);

    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, "index.html"), html);
    console.log(`Prerendered ${page.path} (${html.length} bytes)`);
  }
} finally {
  await server.close();
}
