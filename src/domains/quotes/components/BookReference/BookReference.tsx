import Box from "@mui/material/Box";
import Highlighted from "../../../../components/ui/Highlighted/Highlighted";
import { referenceLineSx } from "./referenceLineSx";

interface BookReferenceProps {
  title: string;
  authors: string[];
  // Lo buscado, para marcarlo (D-088).
  highlight?: string;
}

// El libro de una cita en dos niveles: el autor arriba, con su nombre completo
// (sin invertir: separar el apellido falla con los compuestos), y debajo el
// título en cursiva. Varios autores van separados por comas en la misma línea.
// Aunque falte el autor, su línea se reserva.
const BookReference = ({ title, authors, highlight }: BookReferenceProps) => (
  <Box sx={{ minWidth: 0 }}>
    <Box sx={{ ...referenceLineSx, fontWeight: 500 }}>
      <Highlighted text={authors.join(", ")} query={highlight} />
    </Box>
    <Box component="em" sx={{ ...referenceLineSx, display: "block" }}>
      <Highlighted text={title} query={highlight} />
    </Box>
  </Box>
);

export default BookReference;
