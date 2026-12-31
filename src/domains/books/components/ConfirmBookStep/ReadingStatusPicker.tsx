import type { BookStatus } from "../../dto/BookStatus";
import StatusSelector from "../StatusSelector/StatusSelector";

interface ReadingStatusPickerProps {
  value: BookStatus;
  onChange: (status: BookStatus) => void;
}

// Estado de lectura al añadir el libro (HU-19): el mismo selector que la ficha.
const ReadingStatusPicker = ({ value, onChange }: ReadingStatusPickerProps) => (
  <StatusSelector status={value} onChange={onChange} />
);

export default ReadingStatusPicker;
