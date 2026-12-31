import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { formatCount } from "../../../../utils/formatCount";
import CollectionMosaic from "../CollectionMosaic/CollectionMosaic";

interface CollectionCardProps {
  to: string;
  name: string;
  count: number;
  coverUrls: string[];
  // «Sin colección»: contorno rayado en lugar de fondo, para distinguirla de las
  // colecciones de verdad.
  isDashed?: boolean;
  // Abre el menú de la colección (renombrar, eliminar). Sin él, no hay botón.
  onMenu?: (anchor: HTMLElement) => void;
  // Si la colección está vacía, un «＋ Añadir libros» sobre el hueco.
  onAddBooks?: () => void;
}

const MoreIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);

const PlusIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

// Una colección en la pantalla de colecciones: su mosaico de portadas, el nombre y
// cuántos libros tiene, en su propia tarjeta para que dos colecciones no se
// toquen. Lleva a los libros de esa colección. El menú ⋯ y el «＋ Añadir libros»
// son botones hermanos de la tarjeta, no hijos: un botón dentro de un enlace no
// es válido.
const CollectionCard = ({
  to,
  name,
  count,
  coverUrls,
  isDashed = false,
  onMenu,
  onAddBooks,
}: CollectionCardProps) => (
  <Box sx={{ position: "relative" }}>
    <ButtonBase
      component={RouterLink}
      to={to}
      sx={{
        display: "block",
        width: "100%",
        px: 2.5,
        pt: 3,
        pb: 3,
        borderRadius: 2,
        textAlign: "left",
        overflow: "hidden",
        bgcolor: isDashed ? "transparent" : "background.paper",
        border: isDashed ? "1.5px dashed" : "none",
        borderColor: "divider",
        "&.Mui-focusVisible": {
          outline: "2px solid",
          outlineColor: "primary.main",
          outlineOffset: 2,
        },
      }}
    >
      <CollectionMosaic coverUrls={coverUrls} count={count} />
      <Box sx={{ mt: 2.5, px: 0.5 }}>
        <Typography
          component="span"
          sx={{
            display: "block",
            fontSize: "0.875rem",
            fontWeight: 600,
            overflowWrap: "anywhere",
            // Sitio para el botón ⋯ de la esquina.
            pr: onMenu ? 6 : 0,
          }}
        >
          {name}
        </Typography>
        <Typography
          component="span"
          color="text.secondary"
          sx={{ display: "block", fontSize: "0.75rem" }}
        >
          {formatCount(count, "libro", "libros")}
        </Typography>
      </Box>
    </ButtonBase>
    {onMenu && (
      <IconButton
        aria-label={`Opciones de ${name}`}
        aria-haspopup="dialog"
        onClick={(event) => onMenu(event.currentTarget)}
        sx={{
          position: "absolute",
          right: 4,
          bottom: 4,
          width: 44,
          height: 44,
          color: "text.secondary",
        }}
      >
        <MoreIcon />
      </IconButton>
    )}
    {onAddBooks && count === 0 && (
      <ButtonBase
        aria-label={`Añadir libros a ${name}`}
        onClick={onAddBooks}
        sx={{
          position: "absolute",
          top: 12,
          left: 10,
          right: 10,
          aspectRatio: "3 / 4",
          flexDirection: "column",
          gap: 1,
          borderRadius: 1.5,
          border: "1.5px dashed",
          borderColor: "divider",
          bgcolor: "background.paper",
          color: "primary.main",
          fontSize: "0.75rem",
          fontWeight: 600,
          "&.Mui-focusVisible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: 2,
          },
        }}
      >
        <PlusIcon />
        Añadir libros
      </ButtonBase>
    )}
  </Box>
);

export default CollectionCard;
