import { useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import Button from "../../../../components/ui/Button/Button";
import type { Loan } from "../../dto/Ejemplar";
import { capitalizeName } from "../../utils/capitalizeFirst";
import { formatLoanDate } from "../../utils/formatLoanDate";
import LoanDialog from "../LoanDialog/LoanDialog";

interface LoanSectionProps {
  loan?: Loan;
  isPending: boolean;
  hasFailed: boolean;
  // Devuelven `true` si el servidor aceptó el cambio.
  onSave: (borrowerName: string) => Promise<boolean>;
  onReturn: () => Promise<boolean>;
}

// La tarjeta con quién tiene el libro (dos líneas de texto) mide 60 px; sin
// prestar, el botón mide lo que el selector de estado (50 px).
const cardSx = {
  width: "100%",
  minHeight: 60,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  px: 3.5,
  // 12 px, como «Editar colección» y el selector de estado: el mismo radio
  // para todo lo que se ve junto en la ficha.
  borderRadius: 1.5,
  bgcolor: "background.paper",
  textAlign: "left",
} as const;

// Préstamo en la ficha (D-049). Es una función ocasional: sin prestar, una
// tarjeta «Prestar este libro»; prestado, la misma tarjeta con quién lo tiene y
// desde cuándo (tocar el nombre lo corrige) y «Ya me lo devolvió».
const LoanSection = ({
  loan,
  isPending,
  hasFailed,
  onSave,
  onReturn,
}: LoanSectionProps) => {
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = async (borrowerName: string) => {
    if (await onSave(borrowerName)) {
      setIsEditing(false);
    }
  };

  return (
    <Box sx={{ width: "100%", display: "grid", justifyItems: "center" }}>
      {loan ? (
        <Box
          sx={{
            ...cardSx,
            flexWrap: "wrap",
            gap: "0 12px",
            py: 1,
          }}
        >
          <ButtonBase
            aria-label={`Cambiar nombre (${capitalizeName(loan.borrowerName)})`}
            disabled={isPending}
            onClick={() => setIsEditing(true)}
            sx={{
              display: "block",
              minHeight: 44,
              py: 1,
              textAlign: "left",
              overflowWrap: "anywhere",
            }}
          >
            <Typography sx={{ fontSize: "0.875rem" }}>
              Prestado a <strong>{capitalizeName(loan.borrowerName)}</strong>
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: "0.75rem" }}>
              Desde el {formatLoanDate(loan.lentAt)}
            </Typography>
          </ButtonBase>
          <Button
            variant="text"
            disabled={isPending}
            onClick={() => void onReturn()}
            sx={{ px: 1, fontSize: "0.875rem", fontWeight: 600 }}
          >
            Ya me lo devolvió
          </Button>
        </Box>
      ) : (
        <ButtonBase
          aria-haspopup="dialog"
          onClick={() => setIsEditing(true)}
          // Como «Editar colección»: una acción opcional, con texto terracota
          // y contorno discontinuo, sin relleno.
          sx={{
            ...cardSx,
            // Misma altura que el selector de estado (44 px de segmento y 3 de
            // margen por lado): se ven uno bajo otro.
            minHeight: 50,
            justifyContent: "center",
            gap: 2.5,
            bgcolor: "transparent",
            border: "1.5px dashed",
            borderColor: "divider",
            color: "primary.main",
            fontSize: "0.875rem",
            fontWeight: 600,
          }}
        >
          <LendIcon />
          Prestar este libro
        </ButtonBase>
      )}
      <LoanDialog
        open={isEditing}
        title={loan ? "Cambiar nombre" : "Prestar este libro"}
        initialName={loan?.borrowerName}
        isPending={isPending}
        hasFailed={hasFailed}
        onSave={(borrowerName) => void handleSave(borrowerName)}
        onCancel={() => setIsEditing(false)}
      />
    </Box>
  );
};

// Dos flechas en sentidos opuestos: algo que va y vuelve.
const LendIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" />
  </svg>
);

export default LoanSection;
