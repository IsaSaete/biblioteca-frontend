import { useId } from "react";
import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

interface SettingsGroupProps {
  // Sin título, el grupo es solo la tarjeta (Cerrar sesión).
  title?: string;
  // Cada hijo es una tarjeta con su propio fondo y borde (los campos de
  // formulario), en vez de filas dentro de una tarjeta común.
  separate?: boolean;
  children: ReactNode;
}

// Tarjeta de superficie con sus filas separadas por una línea fina. El título,
// si lo hay, va fuera, encima.
const SettingsGroup = ({
  title,
  separate = false,
  children,
}: SettingsGroupProps) => {
  const titleId = useId();

  return (
    <Box component="section" aria-labelledby={title ? titleId : undefined}>
      {title && (
        <Typography
          id={titleId}
          component="h2"
          color="text.secondary"
          sx={{ px: 4, mb: 2, fontSize: "0.875rem", fontWeight: 500 }}
        >
          {title}
        </Typography>
      )}
      <Box
        sx={
          separate
            ? { display: "grid", gap: 3 }
            : {
                bgcolor: "background.paper",
                borderRadius: 1.5,
                overflow: "hidden",
                // `&&` sube la especificidad: sin ella, el `border: 0` de ButtonBase
                // (SettingsRow) se come la línea.
                "&& > * + *": { borderTop: 1, borderColor: "secondary.main" },
              }
        }
      >
        {children}
      </Box>
    </Box>
  );
};

export default SettingsGroup;
