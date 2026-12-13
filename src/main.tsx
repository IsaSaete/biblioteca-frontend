import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import App from "./App";
import { preloadLazyRoutes } from "./router/preloadLazyRoutes";
import { appRoutes } from "./router/router";
import "./styles.css";
import "./styles/appFonts.css";

const start = async () => {
  const rootElement = document.getElementById("root")!;
  // La portada, las preguntas y los textos legales llegan ya pintados (los
  // genera `scripts/prerender.mjs` en el build): se «hidratan». El resto de
  // pantallas parten de un `#root` vacío.
  const isPrerendered = rootElement.hasChildNodes();

  if (isPrerendered) {
    await preloadLazyRoutes(appRoutes, window.location.pathname);
  }

  const app = (
    <StrictMode>
      <App router={createBrowserRouter(appRoutes)} />
    </StrictMode>
  );

  if (isPrerendered) {
    hydrateRoot(rootElement, app);
  } else {
    createRoot(rootElement).render(app);
  }
};

void start();
