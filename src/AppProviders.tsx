import type { ReactNode } from "react";
import { Provider } from "react-redux";
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { store as defaultStore } from "./store/store";
import theme from "./theme/theme";

interface AppProvidersProps {
  children: ReactNode;
  // El prerenderizado (Node) usa un almacén propio por página.
  store?: typeof defaultStore;
}

// Lo que envuelve a toda pantalla, en el navegador y al prerenderizar.
const AppProviders = ({
  children,
  store = defaultStore,
}: AppProvidersProps) => (
  <Provider store={store}>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  </Provider>
);

export default AppProviders;
