import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Slider from "@mui/material/Slider";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import Button from "../../../../components/ui/Button/Button";
import {
  getCoverCrop,
  getMinZoom,
  getRotatedSize,
  getZoom,
  MAX_ZOOM,
  moveCrop,
  paintCrop,
  zoomCrop,
} from "../../utils/avatarImage";
import type { AvatarSource, CoverCrop, Framing } from "../../utils/avatarImage";

interface AvatarCropperProps {
  source: AvatarSource;
  isSaving: boolean;
  onConfirm: (framing: Framing) => void;
  onCancel: () => void;
}

// Lado del lienzo de la vista previa, en píxeles reales (se ve más pequeño).
const PREVIEW_SIZE = 480;
// Cada pulsación de flecha mueve el 5 % del lado del encuadre.
const KEY_STEP = 0.05;

const ARROW_DIRECTION: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const ICON_BUTTON_SX = { width: 44, height: 44 };

// Icono de trazo, decorativo: el nombre lo pone el botón o el control.
const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

interface Drag {
  pointerX: number;
  pointerY: number;
  crop: CoverCrop;
}

// Encuadre de la foto de perfil (HU-36): la persona ve cómo quedará dentro del
// círculo, la mueve arrastrando (o con las flechas), la acerca o aleja con el
// zoom y la gira de 90° en 90°. Lo guardado es el cuadrado que se ve.
const AvatarCropper = ({
  source,
  isSaving,
  onConfirm,
  onCancel,
}: AvatarCropperProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [turns, setTurns] = useState(0);
  // El encuadre se expresa en la foto ya girada.
  const bounds = getRotatedSize(source, turns);
  const [crop, setCrop] = useState<CoverCrop>(() =>
    getCoverCrop(source.width, source.height),
  );
  const [drag, setDrag] = useState<Drag | null>(null);
  const theme = useTheme();
  // El mismo fondo suave que el avatar con iniciales. El lienzo no entiende
  // `var(--…)`, así que se lee el valor ya resuelto para el modo claro/oscuro.
  const [background] = useState(
    () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--mui-palette-secondary-main")
        .trim() || theme.palette.secondary.main,
  );

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");

    if (context) {
      paintCrop(context, source, { crop, turns, background }, PREVIEW_SIZE);
    }
  }, [source, crop, turns, background]);

  // `direction` es 1 para girar a la derecha y 3 (−1 módulo 4) a la izquierda.
  const handleRotate = (direction: 1 | 3) => {
    const next = (turns + direction) % 4;
    const size = getRotatedSize(source, next);

    setTurns(next);
    setCrop(getCoverCrop(size.width, size.height));
  };

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ pointerX: event.clientX, pointerY: event.clientY, crop });
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const width = event.currentTarget.getBoundingClientRect().width;

    if (!drag || width === 0) {
      return;
    }

    // Arrastrar a la derecha mueve la foto a la derecha: el encuadre, a la
    // izquierda. Los píxeles de pantalla se pasan a píxeles de la imagen.
    const scale = drag.crop.size / width;
    setCrop(
      moveCrop(
        drag.crop,
        -(event.clientX - drag.pointerX) * scale,
        -(event.clientY - drag.pointerY) * scale,
        bounds,
      ),
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const direction = ARROW_DIRECTION[event.key];

    if (!direction) {
      return;
    }

    event.preventDefault();
    setCrop((current) =>
      moveCrop(
        current,
        direction[0] * current.size * KEY_STEP,
        direction[1] * current.size * KEY_STEP,
        bounds,
      ),
    );
  };

  const zoom = getZoom(crop, bounds);

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <Box
        role="group"
        tabIndex={0}
        aria-label="Encuadre de la foto"
        aria-describedby="avatar-cropper-help"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDrag(null)}
        onPointerCancel={() => setDrag(null)}
        onKeyDown={handleKeyDown}
        sx={{
          // Como mucho 280 px, y en pantallas bajas se encoge: el resto del
          // diálogo (cabecera, título, controles y botones) ocupa unos 460 px y
          // todo debe caber sin scroll.
          width: "min(280px, 100%, max(120px, calc(100dvh - 460px)))",
          aspectRatio: "1",
          mx: "auto",
          borderRadius: "50%",
          position: "relative",
          overflow: "hidden",
          bgcolor: "secondary.main",
          touchAction: "none",
          cursor: drag ? "grabbing" : "grab",
          "&:focus-visible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: 2,
          },
        }}
      >
        {/* Solo para lectores de pantalla. Va dentro del círculo (posicionado y
            con `overflow: hidden`): fuera, el texto oculto en absoluto se salía
            del diálogo y provocaba scroll. */}
        <Typography
          id="avatar-cropper-help"
          sx={{
            position: "absolute",
            width: 1,
            height: 1,
            m: "-1px",
            overflow: "hidden",
            clip: "rect(0 0 0 0)",
            whiteSpace: "nowrap",
          }}
        >
          Muévela con las flechas del teclado.
        </Typography>
        <Box
          component="canvas"
          ref={canvasRef}
          width={PREVIEW_SIZE}
          height={PREVIEW_SIZE}
          aria-hidden="true"
          sx={{ display: "block", width: "100%", height: "100%" }}
        />
      </Box>

      <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
        <IconButton
          aria-label="Girar a la izquierda"
          disabled={isSaving}
          onClick={() => handleRotate(3)}
          sx={ICON_BUTTON_SX}
        >
          <Icon>
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </Icon>
        </IconButton>
        <IconButton
          aria-label="Girar a la derecha"
          disabled={isSaving}
          onClick={() => handleRotate(1)}
          sx={ICON_BUTTON_SX}
        >
          <Icon>
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </Icon>
        </IconButton>
      </Box>

      {/* Lupas en los extremos: «−» aleja y «+» acerca. */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 3, px: 1 }}>
        <Box sx={{ color: "text.secondary", display: "flex" }}>
          <Icon>
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3M8 11h6" />
          </Icon>
        </Box>
        <Slider
          aria-label="Zoom"
          min={getMinZoom(bounds)}
          max={MAX_ZOOM}
          step={0.05}
          value={zoom}
          getAriaValueText={(value) => `${Math.round(value * 100)} %`}
          onChange={(_event, value) =>
            setCrop((current) => zoomCrop(current, value, bounds))
          }
          // El pulgar sobresale medio ancho en los extremos: el margen lo deja
          // dentro de la fila para que no cree scroll horizontal.
          sx={{ flex: 1, minWidth: 0, mx: 1.5 }}
        />
        <Box sx={{ color: "text.secondary", display: "flex" }}>
          <Icon>
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3M8 11h6M11 8v6" />
          </Icon>
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 3 }}>
        <Button variant="text" disabled={isSaving} onClick={onCancel}>
          Cancelar
        </Button>
        <Button
          disabled={isSaving}
          onClick={() => onConfirm({ crop, turns, background })}
        >
          {isSaving ? "Guardando…" : "Guardar foto"}
        </Button>
      </Box>
    </Box>
  );
};

export default AvatarCropper;
