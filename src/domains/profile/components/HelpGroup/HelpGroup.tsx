import { useState } from "react";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { legalContact } from "../../../legal/content/legalContact";
import SettingsGroup from "../SettingsGroup/SettingsGroup";
import SettingsRow from "../SettingsRow/SettingsRow";
import ShareAppRow from "../ShareAppRow/ShareAppRow";

// «Ayuda», plegada: en Perfil ocupa una sola fila hasta que se necesita.
const HelpGroup = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <SettingsGroup>
      <ButtonBase
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        sx={{
          width: "100%",
          minHeight: 56,
          px: 4,
          justifyContent: "space-between",
          "&.Mui-focusVisible": { outlineOffset: -2 },
        }}
      >
        <Typography>Ayuda</Typography>
        <Typography
          component="span"
          color="text.secondary"
          sx={{ display: "flex" }}
        >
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
            style={{ transform: isOpen ? "rotate(180deg)" : "none" }}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </Typography>
      </ButtonBase>
      {isOpen && <SettingsRow label="Preguntas frecuentes" to="/faq" />}
      {isOpen && (
        <SettingsRow label="Contacto" href={`mailto:${legalContact.email}`} />
      )}
      {isOpen && <ShareAppRow />}
    </SettingsGroup>
  );
};

export default HelpGroup;
