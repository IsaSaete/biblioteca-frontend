import type { KeyboardEvent } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import Button from "../../../../components/ui/Button/Button";
import FloatingLabelInput from "../../../../components/ui/FloatingLabelInput/FloatingLabelInput";
import { capitalizeWords } from "../../utils/capitalizeFirst";
import ButtonBase from "@mui/material/ButtonBase";
import { TAG_CLIP_PATH } from "../TagList/TagList";

// Medidas de la etiqueta del editor: iguales a las de la ficha (11 px a la
// izquierda y 10 px de punta) para que midan lo mismo.
const TAG_PADDING = 11;
const TAG_TIP = 10;
const REMOVE_ICON = 12;

export const MAX_TAGS = 5;
const MAX_SUGGESTIONS = 6;

interface TagsEditorProps {
  tags: string[];
  // Etiquetas que el usuario ya usa en otros libros, de más a menos usadas.
  suggestions: string[];
  onChange: (tags: string[]) => void;
  // Lo escrito en «Añadir etiqueta», que vive en el formulario: así, al guardar,
  // se puede añadir lo que se dejó sin añadir.
  text: string;
  onTextChange: (text: string) => void;
  disabled?: boolean;
}

const sameTag = (a: string, b: string): boolean =>
  a.toLocaleLowerCase("es") === b.toLocaleLowerCase("es");

// Etiquetas propias (HU-22), dentro del formulario de «Datos de tu ejemplar»:
// hasta 5, sin repetidos (ignorando mayúsculas). Antes de escribir se sugieren
// las más usadas; al escribir se filtran por texto y se excluyen las que el
// libro ya tiene. Los cambios se guardan con el resto del formulario.
const TagsEditor = ({
  tags,
  suggestions,
  onChange,
  text,
  onTextChange,
  disabled = false,
}: TagsEditorProps) => {
  const isFull = tags.length >= MAX_TAGS;
  const query = text.trim().toLocaleLowerCase("es");
  const visibleSuggestions = suggestions
    .filter((suggestion) => !tags.some((tag) => sameTag(tag, suggestion)))
    .filter((suggestion) => suggestion.toLocaleLowerCase("es").includes(query))
    .slice(0, MAX_SUGGESTIONS);

  const addTag = (tag: string) => {
    const clean = tag.trim();

    if (
      clean &&
      !isFull &&
      !tags.some((existing) => sameTag(existing, clean))
    ) {
      onChange([...tags, clean]);
    }
    onTextChange("");
  };

  // Enter añade la etiqueta en vez de enviar todo el formulario.
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addTag(text);
    }
  };

  return (
    <Box
      role="group"
      aria-label="Etiquetas"
      sx={{ display: "grid", gap: 3, width: "100%" }}
    >
      <Typography
        component="h3"
        sx={{ fontSize: "0.875rem" }}
        color="text.secondary"
      >
        Etiquetas
      </Typography>
      {tags.length > 0 && (
        <Box
          component="ul"
          aria-label="Etiquetas del libro"
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px 10px",
            m: 0,
            p: 0,
          }}
        >
          {tags.map((tag) => (
            // El «✕» se pulsa en una zona de 44 px que sale de la etiqueta: por
            // eso el botón va fuera de la figura recortada (un recorte también
            // recorta lo que se puede tocar) y encima de la ✕ dibujada.
            <Box
              key={tag}
              component="li"
              sx={{ listStyle: "none", position: "relative", display: "flex" }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  py: "6px",
                  pl: `${TAG_PADDING}px`,
                  // Hasta la punta, lo mismo que a la izquierda: la ✕ queda a
                  // la misma distancia del texto que de la punta.
                  pr: `${TAG_PADDING + TAG_TIP}px`,
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  borderRadius: "3px 0 0 3px",
                  clipPath: TAG_CLIP_PATH,
                }}
              >
                <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                  {capitalizeWords(tag)}
                </Typography>
                <svg
                  width={REMOVE_ICON}
                  height={REMOVE_ICON}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </Box>
              <IconButton
                aria-label={`Quitar la etiqueta ${tag}`}
                disabled={disabled}
                onClick={() =>
                  onChange(tags.filter((existing) => existing !== tag))
                }
                sx={{
                  position: "absolute",
                  top: "50%",
                  // Centrado sobre la ✕ dibujada.
                  right: `${TAG_PADDING + TAG_TIP + REMOVE_ICON / 2 - 22}px`,
                  transform: "translateY(-50%)",
                  width: 44,
                  height: 44,
                  color: "primary.contrastText",
                  "&.Mui-focusVisible": {
                    outline: "2px solid",
                    outlineColor: "text.primary",
                  },
                }}
              />
            </Box>
          ))}
        </Box>
      )}
      {isFull ? (
        <Typography sx={{ fontSize: "0.875rem" }} color="text.secondary">
          Has llegado al máximo de {MAX_TAGS} etiquetas.
        </Typography>
      ) : (
        <>
          <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
            <FloatingLabelInput
              label="Añadir etiqueta"
              value={text}
              disabled={disabled}
              onChange={(event) => onTextChange(event.target.value)}
              onKeyDown={handleKeyDown}
            />
            <Button
              variant="neutral"
              disabled={disabled || !text.trim()}
              onClick={() => addTag(text)}
              sx={{ minHeight: 56 }}
            >
              Añadir
            </Button>
          </Box>
          {visibleSuggestions.length > 0 && (
            <Box
              role="group"
              aria-label="Etiquetas sugeridas"
              sx={{ display: "flex", flexWrap: "wrap", gap: "8px 10px" }}
            >
              {visibleSuggestions.map((suggestion) => (
                <ButtonBase
                  key={suggestion}
                  disabled={disabled}
                  onClick={() => addTag(suggestion)}
                  // La figura mide lo mismo que una etiqueta de la ficha; la zona
                  // táctil de 44 px sale de ella con un pseudo-elemento, sin
                  // ocupar sitio (y fuera del recorte de la figura).
                  sx={{
                    position: "relative",
                    "&::after": {
                      content: '""',
                      position: "absolute",
                      inset: "-7px 0",
                    },
                    "&.Mui-focusVisible .tag-shape": {
                      outline: "2px solid",
                      outlineColor: "primary.main",
                      outlineOffset: 1,
                    },
                  }}
                >
                  <Box
                    className="tag-shape"
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      py: "6px",
                      pl: `${TAG_PADDING}px`,
                      pr: `${TAG_PADDING + TAG_TIP + 3}px`,
                      fontSize: "0.8125rem",
                      fontWeight: 600,
                      bgcolor: "secondary.main",
                      color: "secondary.contrastText",
                      borderRadius: "3px 0 0 3px",
                      clipPath: TAG_CLIP_PATH,
                    }}
                  >
                    <span aria-hidden="true">+</span>
                    {capitalizeWords(suggestion)}
                  </Box>
                </ButtonBase>
              ))}
            </Box>
          )}
        </>
      )}
    </Box>
  );
};

export default TagsEditor;
