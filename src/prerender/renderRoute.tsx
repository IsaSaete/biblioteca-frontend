import { renderToString } from "react-dom/server";
import {
  createStaticHandler,
  createStaticRouter,
  StaticRouterProvider,
} from "react-router";
import AppProviders from "../AppProviders";
import { appRoutes } from "../router/router";
import { SITE_URL } from "../seo/homeMeta";
import { createStore } from "../store/store";

// Punto de entrada del prerenderizado: `scripts/prerender.mjs` lo carga con
// Vite (SSR) tras el build y lo llama con cada ruta pública. Devuelve el HTML
// de la pantalla, con los estilos de MUI incluidos.
export const renderRoute = async (path: string) => {
  const { query, dataRoutes } = createStaticHandler(appRoutes);
  const context = await query(new Request(`${SITE_URL}${path}`));

  if (context instanceof Response) {
    throw new Error(`Prerender: ${path} responde con una redirección`);
  }

  const router = createStaticRouter(dataRoutes, context);

  return renderToString(
    <AppProviders store={createStore()}>
      <StaticRouterProvider router={router} context={context} hydrate={false} />
    </AppProviders>,
  );
};
