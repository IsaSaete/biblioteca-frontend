import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import InlineError from "../../../../components/ui/InlineError/InlineError";
import { useGetCollectionsQuery } from "../../../books/booksApi";
import { useGetStatsQuery } from "../../../home/homeApi";

interface StatColumnProps {
  label: string;
  // `undefined` mientras carga.
  value: number | undefined;
  to: string;
  // Una línea pequeña bajo el nombre, como «+8 en 30 días».
  note?: string;
}

// Una cifra: el número en la letra de los libros y su nombre debajo. Toda la
// columna lleva a donde se ve eso, así Perfil sirve también de atajo.
const StatColumn = ({ label, value, to, note }: StatColumnProps) => (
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
    {note && (
      <Typography
        component="span"
        color="primary"
        sx={{ fontSize: "0.6875rem", fontWeight: 500, lineHeight: 1.2 }}
      >
        {note}
      </Typography>
    )}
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

  return (
    <Box
      component="section"
      aria-label="Tu biblioteca en cifras"
      aria-busy={stats.isLoading}
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        mt: 2,
        "& > *:not(:last-child)": {
          borderRight: "1px solid",
          borderColor: "divider",
          borderRadius: 0,
        },
      }}
    >
      <StatColumn
        label="libros"
        value={stats.data?.books}
        to="/library"
        note={
          stats.data && stats.data.addedLast30Days > 0
            ? `+${stats.data.addedLast30Days} en 30 días`
            : undefined
        }
      />
      <StatColumn label="citas" value={stats.data?.quotes} to="/quotes" />
      <StatColumn
        label="colecciones"
        value={collections.data?.items.length}
        to="/collections"
      />
      <StatColumn
        label="favoritos"
        value={stats.data?.favorites}
        to="/library?favorite=true"
      />
    </Box>
  );
};

export default ProfileStats;
