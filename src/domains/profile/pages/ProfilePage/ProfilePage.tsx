import { useNavigate } from "react-router";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { useMeQuery } from "../../../auth/authApi";
import EmailVerificationNotice from "../../components/EmailVerificationNotice/EmailVerificationNotice";
import ChangeableAvatar from "../../components/ChangeableAvatar/ChangeableAvatar";
import ProfileShelf from "../../components/ProfileShelf/ProfileShelf";
import ProfileStats from "../../components/ProfileStats/ProfileStats";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";

const GearIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);

// Perfil (D-089): quién eres (con la foto, que se cambia desde aquí) y tu
// biblioteca: una balda con los lomos de tus libros y sus cifras. Los ajustes —editar el
// perfil, tema, privacidad, cuenta— están detrás de la rueda de arriba, en su
// propia pantalla (`ProfileSettingsPage`).
const ProfilePage = () => {
  useDocumentTitle("Perfil");
  const navigate = useNavigate();
  const { data } = useMeQuery();

  return (
    <Box
      component="main"
      sx={{
        maxWidth: 480,
        mx: "auto",
        px: 4,
        pt: "calc(env(safe-area-inset-top) + 32px)",
        pb: 8,
        display: "grid",
        gap: 6,
      }}
    >
      <Box sx={{ display: "grid", justifyItems: "center", gap: 3 }}>
        {/* La rueda comparte fila con la foto: su trazo queda a la altura del
            borde superior de la foto y alineado con el borde derecho de las
            tarjetas (la caja táctil de 44 px sobresale por arriba y por la
            derecha, donde el trazo deja ese margen vacío). */}
        <Box
          sx={{
            position: "relative",
            display: "flex",
            justifyContent: "center",
            width: "100%",
          }}
        >
          <ChangeableAvatar
            name={data?.user.name ?? ""}
            avatarUrl={data?.user.avatarUrl}
            size={104}
          />
          <IconButton
            aria-label="Ajustes"
            title="Ajustes"
            onClick={() => void navigate("/profile/settings")}
            sx={{
              position: "absolute",
              top: -14,
              right: -12,
              width: 44,
              height: 44,
              color: "text.secondary",
            }}
          >
            <GearIcon />
          </IconButton>
        </Box>
        <Box sx={{ minWidth: 0, maxWidth: "100%", textAlign: "center" }}>
          <Typography variant="h6" component="h1" noWrap>
            {data?.user.name}
          </Typography>
          <Typography
            color="text.secondary"
            noWrap
            sx={{ fontSize: "0.8125rem" }}
          >
            {data?.user.email}
          </Typography>
        </Box>
      </Box>

      <EmailVerificationNotice />

      <Box sx={{ display: "grid", gap: 1 }}>
        <ProfileShelf />
        <ProfileStats />
      </Box>
    </Box>
  );
};

export default ProfilePage;
