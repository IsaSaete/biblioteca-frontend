import { useNavigate } from "react-router";
import Box from "@mui/material/Box";
import BackButton from "../../../../components/ui/BackButton/BackButton";
import PageHeader from "../../../../components/ui/PageHeader/PageHeader";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import ExportDataRow from "../../components/ExportDataRow/ExportDataRow";
import LibraryViewSelector from "../../components/LibraryViewSelector/LibraryViewSelector";
import SettingsGroup from "../../components/SettingsGroup/SettingsGroup";
import SettingsRow from "../../components/SettingsRow/SettingsRow";
import ThemeSelector from "../../components/ThemeSelector/ThemeSelector";

// Ajustes (D-032, D-089): lo que antes era toda la pantalla de Perfil —editar el
// perfil, preferencias, privacidad y datos, y eliminar la cuenta—, ahora detrás de la rueda
// de Perfil para que Perfil se abra con las cifras. Solo lo que ya está
// implementado.
const ProfileSettingsPage = () => {
  useDocumentTitle("Ajustes");
  const navigate = useNavigate();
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
          label="Eliminar cuenta"
          isAction
          isDanger
          onClick={() => void navigate("/profile/delete-account")}
        />
      </SettingsGroup>
    </Box>
  );
};

export default ProfileSettingsPage;
