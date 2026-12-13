import { matchRoutes } from "react-router";
import type { RouteObject } from "react-router";

// Las rutas se descargan bajo demanda (`lazy`). Al hidratar una página
// prerenderizada, React necesita la pantalla ya cargada: si el router tuviera
// que descargarla, pintaría un cargando y no coincidiría con el HTML recibido.
// Se cargan aquí las de la ruta actual antes de crear el router.
export const preloadLazyRoutes = async (
  routes: RouteObject[],
  pathname: string,
) => {
  const matches = matchRoutes(routes, pathname) ?? [];

  await Promise.all(
    matches.map(async ({ route }) => {
      if (typeof route.lazy !== "function") {
        return;
      }

      const loaded = await route.lazy();
      Object.assign(route, { ...loaded, lazy: undefined });
    }),
  );
};
