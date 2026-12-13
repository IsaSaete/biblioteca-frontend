import Box from "@mui/material/Box";
import { useOnVisible } from "../../../hooks/useOnVisible";

interface LoadMoreSentinelProps {
  onVisible: () => void;
  // Dentro de una lista es un `li`; suelto, un `div`.
  as?: "li" | "div";
}

// Elemento invisible al final de una lista con scroll infinito: al entrar en
// pantalla pide la siguiente tanda. Ocupa toda la fila de la cuadrícula.
const LoadMoreSentinel = ({ onVisible, as = "li" }: LoadMoreSentinelProps) => {
  const ref = useOnVisible(onVisible);

  return (
    <Box
      component={as}
      ref={ref}
      aria-hidden="true"
      sx={{ gridColumn: "1 / -1", height: 1 }}
    />
  );
};

export default LoadMoreSentinel;
