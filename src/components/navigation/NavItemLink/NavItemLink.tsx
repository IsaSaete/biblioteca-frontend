import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { Link as RouterLink, useLocation } from "react-router";
import type { NavItem } from "../navItems";

interface NavItemLinkProps {
  item: NavItem;
  placement: "bottom" | "side";
  onClick?: () => void;
}

// Icono sobre etiqueta. El estado activo se marca con el icono y un indicador
// en terracota (contraste suficiente para elementos gráficos, 3:1), pero la
// etiqueta usa el color de texto: el terracota claro no llega a 4,5:1 sobre
// la superficie para texto pequeño.
const NavItemLink = ({ item, placement, onClick }: NavItemLinkProps) => {
  const { pathname } = useLocation();
  const isActive = item.activePaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  return (
    <ButtonBase
      component={RouterLink}
      to={item.to}
      className={isActive ? "active" : undefined}
      aria-current={isActive ? "page" : undefined}
      onClick={onClick}
      sx={{
        position: "relative",
        flex: placement === "bottom" ? 1 : undefined,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
        minWidth: 44,
        minHeight: 56,
        px: 2,
        py: 2,
        color: "text.secondary",
        "& .nav-label": { color: "inherit" },
        // La barra llega al borde de la pantalla: el contorno de foco va por dentro.
        "&.Mui-focusVisible": { outlineOffset: -2 },
        "&.active": { color: "primary.main" },
        "&.active .nav-label": { color: "text.primary" },
        "&.active::before": {
          content: '""',
          position: "absolute",
          borderRadius: "999px",
          backgroundColor: "primary.main",
          ...(placement === "bottom"
            ? { top: 0, left: "30%", right: "30%", height: 3 }
            : { left: 0, top: "25%", bottom: "25%", width: 3 }),
        },
      }}
    >
      <item.Icon />
      <Typography
        className="nav-label"
        component="span"
        sx={{ fontSize: "0.75rem", lineHeight: 1.3, fontWeight: 500 }}
      >
        {item.label}
      </Typography>
    </ButtonBase>
  );
};

export default NavItemLink;
