import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { SearchIcon } from "../../../../components/navigation/TopBar/SearchIcon";
import { useDebouncedValue } from "../../../books/hooks/useDebouncedValue";

const SEARCH_DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;
const BAR_HEIGHT = 48;

interface QuotesSearchFieldProps {
  // Qué se busca: «Buscar en tus citas», «Buscar en las citas de este libro»…
  label: string;
}

// Un buscador que no ofrece sugerencias: filtra la propia lista de citas (D-088),
// en la pantalla Citas (desde la barra superior) y en las citas de un libro. Lo escrito vive en la URL (`?search=`), así que volver desde el
// detalle de una cita conserva la búsqueda. Con menos de 2 letras no se filtra.
const QuotesSearchField = ({ label }: QuotesSearchFieldProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") ?? "";
  const [query, setQuery] = useState(urlSearch);
  const debounced = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const next = debounced.length >= MIN_QUERY_LENGTH ? debounced : "";

  useEffect(() => {
    if (next === urlSearch) {
      return;
    }

    setSearchParams(
      (params) => {
        const updated = new URLSearchParams(params);

        if (next) {
          updated.set("search", next);
        } else {
          updated.delete("search");
        }

        return updated;
      },
      { replace: true },
    );
  }, [next, urlSearch, setSearchParams]);

  return (
    <TextField
      fullWidth
      type="search"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      placeholder={label}
      slotProps={{
        htmlInput: { "aria-label": label },
        input: {
          sx: {
            borderRadius: "999px",
            height: BAR_HEIGHT,
            "& .MuiInputBase-input": { py: 0, height: "100%" },
          },
          startAdornment: (
            <InputAdornment position="start" sx={{ color: "text.secondary" }}>
              <SearchIcon />
            </InputAdornment>
          ),
        },
      }}
    />
  );
};

export default QuotesSearchField;
