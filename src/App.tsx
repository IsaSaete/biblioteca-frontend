import type { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import AppProviders from "./AppProviders";

interface AppProps {
  router: ReturnType<typeof createBrowserRouter>;
}

const App = ({ router }: AppProps) => (
  <AppProviders>
    <RouterProvider router={router} />
  </AppProviders>
);

export default App;
