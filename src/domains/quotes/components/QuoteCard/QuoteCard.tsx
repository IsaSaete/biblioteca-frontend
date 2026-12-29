import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import type { Quote } from "../../dto/Quote";
import QuoteActionsMenu from "../QuoteActionsMenu/QuoteActionsMenu";
import QuoteCardContent from "./QuoteCardContent";
import { quoteCardSx } from "./quoteCardSx";

interface QuoteCardProps {
  quote: Quote;
  // En la ficha la cita ya está dentro de su libro: no se repite la referencia.
  // Una cita sin libro muestra su fuente, si la tiene, en su lugar.
  showBook?: boolean;
  // Sin fondo ni esquinas propias, para vivir dentro de otra tarjeta.
  embedded?: boolean;
  // Lo buscado, para marcarlo (D-088).
  highlight?: string;
  // Sin «⋯»: la cita solo se lee y lleva a su detalle (Perfil).
  hideMenu?: boolean;
}

// Tarjeta de cita: el contenido (ver QuoteCardContent) dentro de un enlace a
// su detalle, donde está el texto completo, y el «⋯» con Compartir, Editar y
// Eliminar fuera del enlace (un botón dentro de un enlace no es válido).
const QuoteCard = ({
  quote,
  showBook = true,
  embedded = false,
  highlight,
  hideMenu = false,
}: QuoteCardProps) => (
  <Box sx={{ position: "relative", height: "100%" }}>
    <Link
      component={RouterLink}
      to={`/quotes/${quote.id}`}
      underline="none"
      color="inherit"
      sx={quoteCardSx(embedded)}
    >
      <QuoteCardContent
        quote={quote}
        showBook={showBook}
        reserveMenuSpace={!hideMenu}
        highlight={highlight}
      />
    </Link>
    {!hideMenu && (
      <QuoteActionsMenu
        quote={quote}
        sx={{ position: "absolute", bottom: "16px", right: "4px" }}
      />
    )}
  </Box>
);

export default QuoteCard;
