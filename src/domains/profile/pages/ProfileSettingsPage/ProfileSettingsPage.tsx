import { useState } from "react";
import { useNavigate } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import BackButton from "../../../../components/ui/BackButton/BackButton";
import PageHeader from "../../../../components/ui/PageHeader/PageHeader";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import { useLogoutMutation } from "../../../auth/authApi";
import ExportDataRow from "../../components/ExportDataRow/ExportDataRow";
import LibraryViewSelector from "../../components/LibraryViewSelector/LibraryViewSelector";
import SettingsGroup from "../../components/SettingsGroup/SettingsGroup";
import SettingsRow from "../../components/SettingsRow/SettingsRow";
import ThemeSelector from "../../components/ThemeSelector/ThemeSelector";

// Ajustes (D-032, D-089): lo que antes era toda la pantalla de Perfil —editar el
// perfil, preferencias, privacidad y datos, y cuenta—, ahora detrás de la rueda
// de Perfil para que Perfil se abra con las cifras. Solo lo que ya está
// implementado.
const ProfileSettingsPage = () => {
  useDocumentTitle("Ajustes");
  const navigate = useNavigate();
  const [logout, { isLoading }] = useLogoutMutation();
  const [hasFailed, setHasFailed] = useState(false);
  const handleLogout = async () => {
    setHasFailed(false);

    try {
      await logout().unwrap();
      // La marca avisa a la landing de que la sesión ya terminó: ella vacía la
      // caché cuando esta pantalla ya no está montada.
      await navigate("/", { replace: true, state: { signedOut: true } });
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <Box
      component="main"
      sx={{
        maxWidth: 480,
        mx: "auto",
        px: 4,
        pt: "calc(env(safe-area-inset-top) + 8px)",
        pb: 8,
        display: "grid",
        gap: 6,
      }}
    >
      <Box>
        <Box sx={{ ml: -2, mb: 2 }}>
          <BackButton fallbackTo="/profile" />
        </Box>
        <PageHeader title="Ajustes" />
      </Box>

      <SettingsGroup title="Perfil">
        <SettingsRow label="Editar perfil" to="/profile/edit" />
      </SettingsGroup>

      <SettingsGroup title="Preferencias">
        <LibraryViewSelector />
        <ThemeSelector />
      </SettingsGroup>

      <SettingsGroup title="Privacidad y datos">
        <SettingsRow label="Política de privacidad" to="/privacy" />
        <SettingsRow label="Términos de uso" to="/terms" />
        <ExportDataRow />
      </SettingsGroup>

      <SettingsGroup title="Cuenta">
        <SettingsRow
          label={isLoading ? "Cerrando sesión…" : "Cerrar sesión"}
          isAction
          onClick={handleLogout}
          disabled={isLoading}
        />
        <SettingsRow
          label="Eliminar cuenta"
          isAction
          isDanger
          onClick={() => void navigate("/profile/delete-account")}
        />
      </SettingsGroup>

      {hasFailed && (
        <Alert severity="error">
          No se pudo cerrar la sesión. Inténtalo de nuevo.
        </Alert>
      )}
    </Box>
  );
};

export default ProfileSettingsPage;
