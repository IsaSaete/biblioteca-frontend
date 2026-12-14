import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Link as RouterLink, useNavigate } from "react-router";
import Box from "@mui/material/Box";
import Fade from "@mui/material/Fade";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Modal from "@mui/material/Modal";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { keyframes, useTheme } from "@mui/material/styles";
import Button from "../../../../components/ui/Button/Button";
import type { PillTone } from "../../../../components/ui/Pill/Pill";
import type { LibraryBook } from "../../dto/LibraryBook";
import { useSpineColors } from "../../hooks/useSpineColors";
import { buildColophon } from "../../utils/colophon";
import { SPINE_FONT_FAMILY } from "../../utils/measureText";
import {
  computeOpenBookPose,
  OPEN_DEPTH,
  PERSPECTIVE,
} from "../../utils/openBookPose";
import { getStatusPresentation } from "../../utils/statusOptions";
import type { SpineTitleLayout } from "../../utils/spineTitle";
import BookCover from "../BookCover/BookCover";
import type { SpineOrigin } from "../ShelfSpine/ShelfSpine";

interface OpenBookProps {
  book: LibraryBook;
  origin: SpineOrigin;
  // Grosor del lomo y cómo lleva escrito el título.
  depth: number;
  layout: SpineTitleLayout;
  // Cuando el libro ya está de vuelta en su balda.
  onClosed: () => void;
  // Cuando la portada está lista y el libro empieza a salir del lomo.
  onReady?: () => void;
}

const OPEN_MS = 1000;
const CLOSE_MS = 700;
const FLIP_MS = 900;
// Tamaño de la letra de la contraportada en pantalla, sea cual sea la ampliación.
const BACK_FONT_PX = 11;
const BACK_LINE_HEIGHT = 1.4;
const BACK_FONT_MIN_PX = 8.5;
// Ancho visto del libro a partir del cual la letra llega a su tamaño completo.
const BACK_REFERENCE_WIDTH = 210;
const DEFAULT_COVER_WIDTH = 160;
const COVER_WIDTH_MARGIN = 0.9;
const DEFAULT_CARD_HEIGHT = 190;
// Si la portada tarda más que esto, el libro se abre igualmente.
const COVER_WAIT_MS = 2500;
// En escritorio el libro se coloca en una columna centrada, para que no crezca
// con la ventana. No se dibuja: el fondo es el velo desenfocado.
const COLUMN_MAX_WIDTH = 760;
const COLUMN_MAX_HEIGHT = 860;
const COLUMN_MARGIN = 24;
const STACK_OFFSET = 18;
const STACK_GAP = 14;

const statusColors: Record<PillTone, string> = {
  neutral: "text.secondary",
  accent: "primary.main",
  success: "success.main",
  danger: "error.main",
};

// Al girar, el libro se oscurece cuando está de canto, como al pasar por la
// sombra: da sensación de volumen y de giro, no de espejo.
const flipShade = keyframes`
  0% { opacity: 0; }
  50% { opacity: 0.55; }
  100% { opacity: 0; }
`;

const HINGE_GROOVE =
  "linear-gradient(90deg, rgba(0,0,0,.16) 0, rgba(255,255,255,.12) 2.2%, rgba(0,0,0,.08) 5%, rgba(255,255,255,.04) 8%, rgba(255,255,255,0) 13%)";

const faceSx = {
  position: "absolute",
  overflow: "hidden",
  backfaceVisibility: "hidden",
} as const;

// El libro abierto de la estantería (D-082): sale del lomo, se acerca y se abre
// hacia el usuario con el lomo en primer plano, sobre un velo. Debajo, una
// tarjeta con su título, autor, estado y «Ver ficha»; y bajo el libro, el botón
// de dar la vuelta, siempre presente. Se cierra con la ✕, Esc o tocando fuera.
// Con `prefers-reduced-motion` aparece abierto al instante, sin giro.
const OpenBook = ({
  book,
  origin,
  depth,
  layout,
  onClosed,
  onReady,
}: OpenBookProps) => {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const colors = useSpineColors(book.spineColor, book.title);
  const [isOpen, setIsOpen] = useState(true);
  const [phase, setPhase] = useState<"rest" | "open">(
    reducedMotion ? "open" : "rest",
  );
  const [isFlipped, setIsFlipped] = useState(false);
  const [flipCount, setFlipCount] = useState(0);
  const [cardHeight, setCardHeight] = useState(DEFAULT_CARD_HEIGHT);
  const [coverWidth, setCoverWidth] = useState(DEFAULT_COVER_WIDTH);
  const [viewport, setViewport] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const [isCoverReady, setIsCoverReady] = useState(false);
  // Líneas de sinopsis que caben (0 si cabe entera): el resto se corta con «…».
  const [synopsisLines, setSynopsisLines] = useState(0);
  const navigate = useNavigate();
  // El bloque del botón y la tarjeta está en un portal: no existe todavía al
  // montar el componente, así que se guarda cuando aparece.
  const [stack, setStack] = useState<HTMLDivElement | null>(null);
  const synopsisRef = useRef<HTMLDivElement>(null);

  const height = origin.height;
  const width = Math.round((height * 2) / 3);
  const authors = book.authors.join(", ");
  const { label, tone } = getStatusPresentation(book.status);
  const colophon = buildColophon(book);

  const markCoverReady = useCallback(() => setIsCoverReady(true), []);

  // Si la portada no llega, no se deja al usuario esperando con el lomo.
  useEffect(() => {
    const timer = window.setTimeout(markCoverReady, COVER_WAIT_MS);

    return () => window.clearTimeout(timer);
  }, [markCoverReady]);

  useEffect(() => {
    if (isCoverReady) {
      onReady?.();
    }
  }, [isCoverReady, onReady]);

  // Primero el libro está de lomo, en su balda; cuando la portada está lista,
  // al siguiente fotograma se abre.
  useEffect(() => {
    if (reducedMotion || !isCoverReady) {
      return;
    }

    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => setPhase("open")),
    );

    return () => cancelAnimationFrame(frame);
  }, [reducedMotion, isCoverReady]);

  useLayoutEffect(() => {
    if (!stack) {
      return;
    }

    // Mide el botón y la tarjeta juntos, y vuelve a medir si crecen.
    const measure = () => {
      setCardHeight(stack.offsetHeight);
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };

    measure();
    window.addEventListener("resize", measure);
    const observer =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure);

    observer?.observe(stack);

    return () => {
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [stack]);

  const requestClose = () => {
    setIsOpen(false);
    setPhase("rest");
    window.setTimeout(onClosed, reducedMotion ? 0 : CLOSE_MS);
  };

  const column = isDesktop
    ? {
        width: Math.min(viewport.width - COLUMN_MARGIN * 2, COLUMN_MAX_WIDTH),
        height: Math.min(
          viewport.height - COLUMN_MARGIN * 2,
          COLUMN_MAX_HEIGHT,
        ),
      }
    : null;
  const bounds = column
    ? {
        ...column,
        x: (viewport.width - column.width) / 2,
        y: (viewport.height - column.height) / 2,
      }
    : undefined;
  const bottomOffset = bounds
    ? viewport.height - bounds.y - bounds.height + STACK_OFFSET
    : STACK_OFFSET;
  const stackWidth = column ? `${column.width}px - 40px` : "100% - 28px";
  // Todo aparece a la vez: la portada ya está cargada.
  const shown = isCoverReady ? 1 : 0;
  const fade = reducedMotion ? "none" : "opacity .45s";

  const pose = computeOpenBookPose({
    width,
    height,
    origin,
    viewport,
    bounds,
    cardHeight,
    isFlipped,
    maxCoverWidth: coverWidth / COVER_WIDTH_MARGIN,
  });
  // La letra de la contraportada se encoge con el libro: en un libro pequeño,
  // una letra grande ocuparía demasiado.
  const seenWidth =
    width * pose.scale * (PERSPECTIVE / (PERSPECTIVE - OPEN_DEPTH));
  const backFontPx = Math.min(
    BACK_FONT_PX,
    Math.max(
      BACK_FONT_MIN_PX,
      (BACK_FONT_PX * seenWidth) / BACK_REFERENCE_WIDTH,
    ),
  );
  const backFontSize = backFontPx / pose.scale;

  // Mide cuántas líneas de sinopsis caben en la contraportada. Se mide sin el
  // recorte, para saber si el texto entero cabe o no.
  useEffect(() => {
    const synopsis = synopsisRef.current;

    if (!synopsis || !book.synopsis) {
      setSynopsisLines(0);

      return;
    }

    synopsis.style.display = "block";
    synopsis.style.setProperty("-webkit-line-clamp", "unset");
    const isCut = synopsis.scrollHeight > synopsis.clientHeight + 2;
    const lines = Math.floor(
      synopsis.clientHeight / (backFontSize * BACK_LINE_HEIGHT),
    );

    synopsis.style.removeProperty("display");
    synopsis.style.removeProperty("-webkit-line-clamp");
    setSynopsisLines(isCut ? Math.max(1, lines) : 0);
  }, [book.synopsis, isFlipped, viewport, backFontSize]);

  // Con `addSynopsis`, la ficha se abre ya con el editor en la sinopsis.
  const goToBook = (addSynopsis = false) => {
    requestClose();
    void navigate(
      `/library/${book.id}`,
      addSynopsis ? { state: { addSynopsis: true } } : undefined,
    );
  };

  const transform = phase === "open" ? pose.transform : "rotateY(90deg)";
  const transition = reducedMotion
    ? "none"
    : phase === "rest" && !isOpen
      ? `transform ${CLOSE_MS}ms cubic-bezier(.5,0,.2,1)`
      : isFlipped || phase === "open"
        ? `transform ${isFlipped ? FLIP_MS : OPEN_MS}ms cubic-bezier(.4,.1,.2,1)`
        : "none";

  return (
    <Modal
      open={isOpen}
      onClose={requestClose}
      closeAfterTransition
      disableRestoreFocus
      slotProps={{ backdrop: { invisible: true } }}
    >
      <Fade
        in={isOpen}
        timeout={{ enter: 0, exit: reducedMotion ? 0 : CLOSE_MS }}
      >
        <Box
          role="dialog"
          aria-modal="true"
          aria-labelledby="open-book-title"
          sx={{
            position: "fixed",
            inset: 0,
            perspective: PERSPECTIVE,
            outline: "none",
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              requestClose();
            }
          }}
        >
          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              inset: 0,
              bgcolor: "rgba(10,8,6,.72)",
              backdropFilter: "blur(10px) saturate(.9)",
              opacity: phase === "open" ? 1 : 0,
              transition: reducedMotion ? "none" : "opacity .5s",
              pointerEvents: "none",
            }}
          />
          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              left: pose.shadow.left,
              top: pose.shadow.top,
              width: pose.shadow.width,
              height: 14,
              borderRadius: "50%",
              background: "radial-gradient(rgba(0,0,0,.55), rgba(0,0,0,0) 68%)",
              filter: "blur(5px)",
              opacity: phase === "open" ? 1 : 0,
              transition: reducedMotion ? "none" : "opacity .6s",
              pointerEvents: "none",
            }}
          />
          <Box
            aria-hidden="true"
            data-testid="open-book"
            sx={{
              position: "absolute",
              left: origin.x,
              top: origin.y - height / 2,
              width,
              height,
              transformStyle: "preserve-3d",
              transformOrigin: "0 50%",
              pointerEvents: "none",
              opacity: shown,
            }}
            style={{ transform, transition }}
          >
            <Box
              sx={{
                ...faceSx,
                inset: 0,
                transform: `translateZ(${depth / 2}px)`,
                // La ranura de la tapa junto al lomo y un brillo suave: la unión se
                // ve curva, como en un libro real.
                "&::after": {
                  content: '""',
                  position: "absolute",
                  inset: 0,
                  background: `${HINGE_GROOVE}, linear-gradient(100deg, rgba(255,255,255,.2), rgba(255,255,255,0) 24%, rgba(0,0,0,0) 70%, rgba(0,0,0,.14))`,
                },
              }}
            >
              <FlipShade flipCount={flipCount} />
              <BookCover
                title={book.title}
                coverUrl={book.coverUrl}
                author={authors}
                spineColor={book.spineColor}
                size="small"
                decorative
                large
                priority
                square
                onImageLoad={setCoverWidth}
                onSettled={markCoverReady}
              />
            </Box>
            <BackCover
              flipCount={flipCount}
              spineColor={colors.background}
              book={book}
              depth={depth}
              colophon={colophon}
              fontSize={backFontSize}
              synopsisLines={synopsisLines}
              onGoToBook={() => goToBook()}
              onAddSynopsis={() => goToBook(true)}
              synopsisRef={synopsisRef}
            />
            <Box
              sx={{
                ...faceSx,
                top: 0,
                left: -depth / 2,
                width: depth,
                height,
                bgcolor: colors.background,
                color: colors.text,
                transform: "rotateY(-90deg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                "&::after": {
                  content: '""',
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(90deg, rgba(0,0,0,.34), rgba(255,255,255,.16) 32%, rgba(255,255,255,.05) 62%, rgba(0,0,0,.3))",
                },
              }}
            >
              <Box
                component="span"
                sx={{
                  writingMode: "vertical-rl",
                  transform: "rotate(180deg)",
                  whiteSpace: "pre",
                  textAlign: "center",
                  lineHeight: 1.15,
                  maxHeight: "80%",
                  overflow: "hidden",
                  fontFamily: SPINE_FONT_FAMILY,
                  fontWeight: 500,
                  fontSize: layout.fontSize + 0.5,
                }}
              >
                {layout.lines.join("\n")}
              </Box>
            </Box>
            <Box
              sx={(theme) => {
                const { palette } = theme.vars ?? theme;
                const pages = palette.landing?.pages ?? palette.secondary.main;
                const ink = palette.landing?.onSpine1 ?? "#000";

                return {
                  ...faceSx,
                  top: 0,
                  left: width - depth / 2,
                  width: depth,
                  height,
                  transform: "rotateY(90deg)",
                  background: `repeating-linear-gradient(to bottom, ${pages} 0 1.5px, color-mix(in srgb, ${pages} 78%, ${ink}) 1.5px 3px)`,
                  borderLeft: "2px solid",
                  borderRight: "2px solid",
                  borderColor: colors.background,
                  "&::after": {
                    content: '""',
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(90deg, rgba(0,0,0,.28), rgba(0,0,0,.04) 50%, rgba(0,0,0,.2))",
                  },
                };
              }}
            />
          </Box>
          <Box
            ref={setStack}
            sx={{
              position: "absolute",
              left: "50%",
              bottom: `max(${bottomOffset}px, env(safe-area-inset-bottom))`,
              transform: "translateX(-50%)",
              width: `min(calc(${stackWidth}), 440px)`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: `${STACK_GAP}px`,
              opacity: shown,
              transition: fade,
            }}
          >
            <Button
              variant="neutral"
              onClick={() => {
                setIsFlipped((flipped) => !flipped);
                setFlipCount((count) => count + 1);
              }}
              startIcon={<FlipIcon />}
              sx={{ borderRadius: "999px", px: 4, boxShadow: 3 }}
            >
              {isFlipped ? "Ver portada" : "Ver contraportada"}
            </Button>
            <Box
              sx={{
                position: "relative",
                width: "100%",
                bgcolor: "background.paper",
                color: "text.primary",
                borderRadius: "20px",
                p: 5,
                boxShadow: "0 12px 36px rgba(0,0,0,.35)",
              }}
            >
              <IconButton
                aria-label="Cerrar"
                onClick={requestClose}
                sx={{
                  position: "absolute",
                  top: 8,
                  right: 8,
                  width: 44,
                  height: 44,
                }}
              >
                <CloseIcon />
              </IconButton>
              <Typography
                id="open-book-title"
                component="h2"
                sx={{
                  pr: 11,
                  fontWeight: 700,
                  fontSize: "1.3rem",
                  lineHeight: 1.22,
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: 2,
                  overflow: "hidden",
                  overflowWrap: "anywhere",
                }}
              >
                {book.title}
              </Typography>
              {authors && (
                <Typography sx={{ mt: 1, fontSize: "1rem" }}>
                  {authors}
                </Typography>
              )}
              <Box
                sx={{
                  mt: 3,
                  mb: 4,
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "6px 10px",
                  fontSize: "0.8125rem",
                  color: "text.secondary",
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 1.5,
                    px: 2.5,
                    py: "3px",
                    borderRadius: "999px",
                    fontWeight: 600,
                    color: statusColors[tone],
                    boxShadow: "inset 0 0 0 1.5px currentColor",
                  }}
                >
                  <Box
                    component="span"
                    aria-hidden="true"
                    sx={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      bgcolor: "currentColor",
                    }}
                  />
                  {label}
                </Box>
                {book.favorite && (
                  <Box
                    component="span"
                    sx={{ color: "primary.main", fontWeight: 600 }}
                  >
                    ★ Favorito
                  </Box>
                )}
                {[
                  book.publisher,
                  book.pageCount ? `${book.pageCount} págs.` : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Box>
              <Link
                component={RouterLink}
                to={`/library/${book.id}`}
                underline="none"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: 48,
                  borderRadius: 2,
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  fontSize: "1rem",
                  fontWeight: 500,
                  "&:hover": { bgcolor: "primary.dark" },
                  "&.Mui-focusVisible, &:focus-visible": {
                    outline: "2px solid",
                    outlineColor: "text.primary",
                    outlineOffset: 2,
                  },
                }}
              >
                Ver ficha
              </Link>
            </Box>
          </Box>
        </Box>
      </Fade>
    </Modal>
  );
};

interface BackCoverProps {
  book: LibraryBook;
  flipCount: number;
  spineColor: string;
  depth: number;
  colophon: string[];
  fontSize: number;
  // Líneas de sinopsis que caben; 0 si cabe entera.
  synopsisLines: number;
  onGoToBook: () => void;
  onAddSynopsis: () => void;
  synopsisRef: React.RefObject<HTMLDivElement | null>;
}

// La contraportada: la sinopsis arriba (o el aviso si no tiene) y, abajo y
// siempre en el mismo sitio, una línea con los datos del libro.
const BackCover = ({
  book,
  flipCount,
  spineColor,
  depth,
  colophon,
  fontSize,
  synopsisLines,
  onGoToBook,
  onAddSynopsis,
  synopsisRef,
}: BackCoverProps) => (
  <Box
    sx={(theme) => {
      const { palette } = theme.vars ?? theme;

      return {
        ...faceSx,
        inset: 0,
        transform: `translateZ(${-depth / 2}px) rotateY(180deg)`,
        // El papel de las hojas con un toque del color del libro.
        bgcolor: `color-mix(in srgb, ${spineColor} 15%, ${palette.landing?.pages ?? palette.background.paper})`,
        color: palette.landing?.onSpine1 ?? palette.text.primary,
        "&::after": {
          content: '""',
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          // La unión con el lomo queda a la derecha al verse por detrás.
          background: HINGE_GROOVE.replace("90deg", "270deg"),
        },
      };
    }}
  >
    <FlipShade flipCount={flipCount} />
    <Box
      sx={{
        height: "100%",
        p: "1.4em 1.5em",
        display: "flex",
        flexDirection: "column",
        gap: "0.6em",
        fontFamily: '"Lora", Georgia, serif',
        fontSize: `${fontSize}px`,
        lineHeight: 1.4,
      }}
    >
      {book.synopsis ? (
        <>
          <Box
            ref={synopsisRef}
            sx={{
              flex: 1,
              overflow: "hidden",
              ...(synopsisLines > 0 && {
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: synopsisLines,
              }),
            }}
          >
            {book.synopsis}
          </Box>
          {synopsisLines > 0 && (
            <GoToBookNote onClick={onGoToBook}>
              Ver la sinopsis completa en la ficha ›
            </GoToBookNote>
          )}
        </>
      ) : (
        <Box
          ref={synopsisRef}
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.8em",
            textAlign: "center",
          }}
        >
          <Box sx={{ fontStyle: "italic", opacity: 0.7 }}>
            Este libro no tiene sinopsis.
          </Box>
          <GoToBookNote onClick={onAddSynopsis}>
            Añádela desde la ficha ›
          </GoToBookNote>
        </Box>
      )}
      {colophon.length > 0 && (
        <Box
          component="p"
          sx={{
            m: 0,
            pt: "0.8em",
            borderTop: "1px solid",
            borderColor: "divider",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "0 0.6em",
            textAlign: "center",
            fontFamily: "Inter, system-ui, sans-serif",
            fontSize: "0.7em",
            fontWeight: 600,
            letterSpacing: "0.03em",
            opacity: 0.75,
          }}
        >
          {colophon.map((part, index) => (
            <Box
              component="span"
              key={part}
              sx={{ maxWidth: "100%", overflowWrap: "anywhere" }}
            >
              {index > 0 && <span aria-hidden="true">· </span>}
              {part}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  </Box>
);

// Aviso de que hay más en la ficha: con otra letra y color que la sinopsis, para
// que se vea que no es parte del texto. Tocarlo lleva a la ficha; para teclado
// y lectores de pantalla está «Ver ficha» en la tarjeta, por eso no es un enlace
// aparte (el libro entero es decorativo).
const GoToBookNote = ({
  onClick,
  children,
}: {
  onClick: () => void;
  children: string;
}) => (
  <Box
    component="span"
    onClick={onClick}
    sx={{
      alignSelf: "center",
      pointerEvents: "auto",
      cursor: "pointer",
      fontFamily: "Inter, system-ui, sans-serif",
      fontSize: "0.82em",
      fontWeight: 600,
      letterSpacing: "0.02em",
      color: "primary.dark",
      textDecoration: "underline",
      textUnderlineOffset: "0.2em",
    }}
  >
    {children}
  </Box>
);

const FlipShade = ({ flipCount }: { flipCount: number }) =>
  flipCount > 0 ? (
    <Box
      key={flipCount}
      aria-hidden="true"
      sx={{
        position: "absolute",
        inset: 0,
        bgcolor: "#000",
        opacity: 0,
        pointerEvents: "none",
        zIndex: 2,
        animation: `${flipShade} ${FLIP_MS}ms ease-in-out`,
        "@media (prefers-reduced-motion: reduce)": { animation: "none" },
      }}
    />
  ) : null;

const FlipIcon = () => (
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
    <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5" />
  </svg>
);

const CloseIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export default OpenBook;
