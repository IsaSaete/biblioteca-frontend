import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { formatCount } from "../../../../utils/formatCount";
import { useGetCollectionsQuery } from "../../../books/booksApi";
import CollectionIcon from "../CollectionIcon/CollectionIcon";

const ChevronIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 5l7 7-7 7" />
  </svg>
);

// Acceso a las colecciones desde la cabecera de Biblioteca (D-084), bajo «Lista
// de deseos»: una fila-tarjeta con icono, nombre, cuántas hay y flecha. Sin
// ninguna, invita a crear la primera. Las colecciones no son una vista más de
// la biblioteca: son una forma de organizar los libros.
const CollectionsLink = () => {
  const { data } = useGetCollectionsQuery();
  const detail = data
    ? data.items.length === 0
      ? "Crea tu primera colección"
      : formatCount(data.items.length, "colección", "colecciones")
    : undefined;

  return (
    <ButtonBase
      component={RouterLink}
      to="/collections"
      sx={{
        width: "100%",
        minHeight: 56,
        px: 4,
        gap: 3,
        mb: 4,
        justifyContent: "flex-start",
        textAlign: "left",
        bgcolor: "background.paper",
        borderRadius: 1.5,
      }}
    >
      <Box component="span" sx={{ display: "flex", color: "primary.main" }}>
        <CollectionIcon />
      </Box>
      <Box component="span" sx={{ flexGrow: 1 }}>
        <Typography component="span" sx={{ display: "block" }}>
          Colecciones
        </Typography>
        {detail && (
          <Typography
            component="span"
            color="text.secondary"
            sx={{ display: "block", fontSize: "0.75rem" }}
          >
            {detail}
          </Typography>
        )}
      </Box>
      <Box component="span" sx={{ display: "flex", color: "text.secondary" }}>
        <ChevronIcon />
      </Box>
    </ButtonBase>
  );
};

export default CollectionsLink;
