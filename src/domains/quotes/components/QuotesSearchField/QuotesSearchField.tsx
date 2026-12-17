import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { useDebouncedValue } from "../../../domains/books/hooks/useDebouncedValue";
import { SearchIcon } from "./SearchIcon";

const SEARCH_DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;
const BAR_HEIGHT = 48;
export const QUOTES_SEARCH_LABEL = "Buscar en tus citas";

// El buscador en la pantalla Citas (D-088): no ofrece sugerencias, filtra la
// propia lista. Lo escrito vive en la URL (`?search=`), así que volver desde el
// detalle de una cita conserva la búsqueda. Con menos de 2 letras no se filtra.
const QuotesSearchField = () => {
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
      placeholder={QUOTES_SEARCH_LABEL}
      slotProps={{
        htmlInput: { "aria-label": QUOTES_SEARCH_LABEL },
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
