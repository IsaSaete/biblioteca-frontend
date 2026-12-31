import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import { useGetCollectionsQuery } from "../../../books/booksApi";
import { useGetStatsQuery } from "../../../home/homeApi";
import { getRecentActivity } from "../../utils/formatRecentActivity";

interface StatColumnProps {
  label: string;
  // `undefined` mientras carga.
  value: number | undefined;
  to: string;
}

// Una cifra: el número en la letra de los libros y su nombre debajo. Toda la
// columna lleva a donde se ve eso, así Perfil sirve también de atajo.
const StatColumn = ({ label, value, to }: StatColumnProps) => (
  <ButtonBase
    component={RouterLink}
    to={to}
    sx={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 0.5,
      minHeight: 72,
      px: 1,
      borderRadius: 1.5,
      "&.Mui-focusVisible": {
        outline: "2px solid",
        outlineColor: "primary.main",
        outlineOffset: -2,
      },
    }}
  >
    <Typography
      component="span"
      sx={{
        fontFamily: '"Lora", Georgia, serif',
        fontSize: "1.75rem",
        fontWeight: 600,
        lineHeight: 1.1,
      }}
    >
      {value === undefined ? <Skeleton sx={{ width: 32 }} /> : value}
    </Typography>
    <Typography component="span" color="text.secondary" variant="caption">
      {label}
    </Typography>
  </ButtonBase>
);

// Tu biblioteca en cifras (HU-35, D-089, D-092): lo que antes estaba al final de Inicio,
// ahora en Perfil, en cuatro columnas separadas por filetes y con el número en
// Lora. Cada una lleva a su sitio. Las colecciones salen de su propia consulta (el
// contrato de las cifras no las incluye).
const ProfileStats = () => {
  const stats = useGetStatsQuery();
  const collections = useGetCollectionsQuery();

  if (stats.isError) {
    return (
      <InlineError
        message="No hemos podido cargar tus cifras."
        onRetry={() => void stats.refetch()}
      />
    );
  }

  const recentActivity = stats.data
    ? getRecentActivity(
        stats.data.addedLast30Days,
        // Un servidor sin el campo (aún sin actualizar) no da línea.
        stats.data.quotesAddedLast30Days ?? 0,
      )
    : [];

  return (
    <Box
      component="section"
      aria-label="Tu biblioteca en cifras"
      aria-busy={stats.isLoading}
      sx={{ mt: 2 }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          "& > *:not(:last-child)": {
            borderRight: "1px solid",
            borderColor: "divider",
            borderRadius: 0,
          },
        }}
      >
        <StatColumn label="libros" value={stats.data?.books} to="/library" />
        <StatColumn label="citas" value={stats.data?.quotes} to="/quotes" />
        <StatColumn
          label="colecciones"
          value={collections.data?.items.length}
          to="/library?tab=collections"
        />
        <StatColumn
          label="favoritos"
          value={stats.data?.favorites}
          to="/library?favorite=true"
        />
      </Box>
      {recentActivity.length > 0 && (
        // Un filete cierra el bloque de cifras; debajo, el rótulo a la
        // izquierda y lo añadido a la derecha (D-098).
        <Box
          sx={{
            mt: 3,
            px: 4,
            pt: 3,
            borderTop: "1px solid",
            borderColor: "divider",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 3,
          }}
        >
          <Typography color="text.secondary" sx={{ fontSize: "0.8125rem" }}>
            Últimos 30 días
          </Typography>
          <Box sx={{ display: "flex", gap: 5 }}>
            {recentActivity.map(({ amount, noun }) => (
              <Typography key={noun} sx={{ fontSize: "0.875rem" }}>
                <Box
                  component="span"
                  sx={{
                    color: "primary.main",
                    fontWeight: 500,
                    fontSize: "0.9375rem",
                  }}
                >
                  {amount}
                </Box>{" "}
                {noun}
              </Typography>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default ProfileStats;
