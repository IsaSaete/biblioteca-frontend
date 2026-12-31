import Box from "@mui/material/Box";
import Snackbar from "@mui/material/Snackbar";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { Outlet, useMatches, useNavigate, useSearchParams } from "react-router";
import AddBookModal from "../../../domains/books/components/AddBookModal/AddBookModal";
import { useShakeActivation } from "../../../domains/home/hooks/useShakeActivation";
import BottomNav, { BOTTOM_NAV_HEIGHT } from "../BottomNav/BottomNav";
import {
  ADD_BOOK_MODAL,
  ADD_BOOK_SCAN_STEP,
  ADD_BOOK_STEP_PARAM,
} from "../addBookModal";
import { mainNavItems } from "../navItems";
import Sidebar from "../Sidebar/Sidebar";
import TopBar from "../TopBar/TopBar";

// Estructura de las pantallas con sesión: barra inferior en móvil y tablet,
// rail lateral desde 1024px (pantallas-y-flujos.md, «Reglas de adaptación»).
const AppLayout = () => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const navigate = useNavigate();
  const { handleNavTap, notice, clearNotice } = useShakeActivation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAddBookOpen = searchParams.get("modal") === ADD_BOOK_MODAL;
  const initialStep =
    searchParams.get(ADD_BOOK_STEP_PARAM) === ADD_BOOK_SCAN_STEP
      ? ADD_BOOK_SCAN_STEP
      : undefined;
  // Perfil no lleva barra superior: no hay libros que buscar ni añadir.
  const hasTopBar = useMatches().every(
    (match) =>
      (match.handle as { topBar?: boolean } | undefined)?.topBar !== false,
  );

  const closeAddBook = () =>
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        next.delete("modal");
        next.delete(ADD_BOOK_STEP_PARAM);
        return next;
      },
      { replace: true },
    );

  return (
    <Box sx={{ display: "flex" }}>
      {isDesktop && <Sidebar items={mainNavItems} />}
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          // Nada de lo de dentro puede ensanchar la página; `clip` no crea un
          // contenedor con scroll, así que no afecta a lo fijo (`sticky`).
          overflowX: "clip",
          pb: isDesktop
            ? 0
            : `calc(${BOTTOM_NAV_HEIGHT}px + env(safe-area-inset-bottom))`,
        }}
      >
        {hasTopBar && <TopBar />}
        <Outlet />
      </Box>
      {!isDesktop && (
        <BottomNav items={mainNavItems} onItemTap={handleNavTap} />
      )}
      <Snackbar
        open={notice !== null}
        autoHideDuration={5000}
        onClose={clearNotice}
        message={notice}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      />
      {isAddBookOpen && (
        <AddBookModal
          initialStep={initialStep}
          onClose={closeAddBook}
          // La ficha reemplaza a la pantalla con el modal abierto: al volver se
          // llega a donde estaba la persona, no al formulario de añadir.
          onAdded={(bookId) =>
            void navigate(`/library/${bookId}`, { replace: true })
          }
          // Lo mismo con la lista de deseos: se lleva a ella para ver el libro.
          onAddedToWishlist={() =>
            void navigate("/wishlist", { replace: true })
          }
        />
      )}
    </Box>
  );
};

export default AppLayout;
