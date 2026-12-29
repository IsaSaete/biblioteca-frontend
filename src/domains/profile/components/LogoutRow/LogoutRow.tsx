import { useState } from "react";
import { useNavigate } from "react-router";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import { useLogoutMutation } from "../../../auth/authApi";
import SettingsGroup from "../SettingsGroup/SettingsGroup";
import SettingsRow from "../SettingsRow/SettingsRow";

const LogoutRow = () => {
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
    <Box sx={{ display: "grid", gap: 3 }}>
      <SettingsGroup>
        <SettingsRow
          label={isLoading ? "Cerrando sesión…" : "Cerrar sesión"}
          isAction
          onClick={handleLogout}
          disabled={isLoading}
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

export default LogoutRow;
