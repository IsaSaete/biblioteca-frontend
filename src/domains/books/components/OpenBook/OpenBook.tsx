import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link as RouterLink } from "react-router";
import Box from "@mui/material/Box";
import Fade from "@mui/material/Fade";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Modal from "@mui/material/Modal";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import Button from "../../../../components/ui/Button/Button";
import type { PillTone } from "../../../../components/ui/Pill/Pill";
import type { LibraryBook } from "../../dto/LibraryBook";
import { useSpineColors } from "../../hooks/useSpineColors";
import { buildColophon } from "../../utils/colophon";
import { SPINE_FONT_FAMILY } from "../../utils/measureText";
import { computeOpenBookPose } from "../../utils/openBookPose";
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
}

const OPEN_MS = 1000;
const CLOSE_MS = 700;
const FLIP_MS = 900;
const PERSPECTIVE = 1100;
// Tamaño de la letra de la contraportada en pantalla, sea cual sea la ampliación.
const BACK_FONT_PX = 12.5;
const DEFAULT_COVER_WIDTH = 160;
const COVER_WIDTH_MARGIN = 0.9;
const DEFAULT_CARD_HEIGHT = 190;

const statusColors: Record<PillTone, string> = {
  neutral: "text.secondary",
  accent: "primary.main",
  success: "success.main",
  danger: "error.main",
};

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
const OpenBook = ({ book, origin, depth, layout, onClosed }: OpenBookProps) => {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const colors = useSpineColors(book.spineColor, book.title);
  const [isOpen, setIsOpen] = useState(true);
  const [phase, setPhase] = useState<"rest" | "open">(
    reducedMotion ? "open" : "rest",
  );
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardHeight, setCardHeight] = useState(DEFAULT_CARD_HEIGHT);
  const [coverWidth, setCoverWidth] = useState(DEFAULT_COVER_WIDTH);
  const [viewport, setViewport] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  const [isSynopsisCut, setIsSynopsisCut] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const synopsisRef = useRef<HTMLDivElement>(null);

  const height = origin.height;
  const width = Math.round((height * 2) / 3);
  const authors = book.authors.join(", ");
  const { label, tone } = getStatusPresentation(book.status);
  const colophon = buildColophon(book);

  // Primero el libro está de lomo, en su balda; al siguiente fotograma se abre.
  useEffect(() => {
    if (reducedMotion) {
      return;
    }

    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => setPhase("open")),
    );

    return () => cancelAnimationFrame(frame);
  }, [reducedMotion]);

  useLayoutEffect(() => {
    const card = cardRef.current;

    if (!card) {
      return;
    }

    const measure = () => {
      setCardHeight(card.offsetHeight);
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };

    measure();
    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const synopsis = synopsisRef.current;

    setIsSynopsisCut(
      synopsis ? synopsis.scrollHeight > synopsis.clientHeight + 2 : false,
    );
  }, [isFlipped, viewport]);

  const requestClose = () => {
    setIsOpen(false);
    setPhase("rest");
    window.setTimeout(onClosed, reducedMotion ? 0 : CLOSE_MS);
  };

  const pose = computeOpenBookPose({
    width,
    height,
    origin,
    viewport,
    cardHeight,
    isFlipped,
    maxCoverWidth: coverWidth / COVER_WIDTH_MARGIN,
  });
  const transform = phase === "open" ? pose.transform : "rotateY(90deg)";
  const transition = reducedMotion
    ? "none"
    : phase === "rest" && !isOpen
      ? `transform ${CLOSE_MS}ms cubic-bezier(.5,0,.2,1)`
      : isFlipped || phase === "open"
        ? `transform ${isFlipped ? FLIP_MS : OPEN_MS}ms cubic-bezier(.22,.8,.22,1)`
        : "none";

  return (
    <Modal
      open={isOpen}
      onClose={requestClose}
      closeAfterTransition
      disableRestoreFocus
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
              left: pose.shadow.left,
              top: pose.shadow.top,
              width: pose.shadow.width,
              height: 26,
              borderRadius: "50%",
              background: "radial-gradient(rgba(0,0,0,.5), rgba(0,0,0,0) 70%)",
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
            }}
            style={{ transform, transition }}
          >
            <Box
              sx={{
                ...faceSx,
                inset: 0,
                transform: `translateZ(${depth / 2}px)`,
                "&::after": {
                  content: '""',
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(100deg, rgba(255,255,255,.28), rgba(255,255,255,0) 22%, rgba(0,0,0,0) 70%, rgba(0,0,0,.14))",
                },
              }}
            >
              <BookCover
                title={book.title}
                coverUrl={book.coverUrl}
                author={authors}
                spineColor={book.spineColor}
                size="small"
                decorative
                large
                priority
                onImageLoad={setCoverWidth}
              />
            </Box>
            <BackCover
              book={book}
              depth={depth}
              colophon={colophon}
              fontSize={BACK_FONT_PX / pose.scale}
              isCut={isSynopsisCut}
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
                    "linear-gradient(90deg, rgba(0,0,0,.18), rgba(255,255,255,.08), rgba(0,0,0,.2))",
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
          <Button
            variant="neutral"
            onClick={() => setIsFlipped((flipped) => !flipped)}
            startIcon={<FlipIcon />}
            sx={{
              position: "absolute",
              left: "50%",
              bottom: cardHeight + 28,
              transform: "translateX(-50%)",
              borderRadius: "999px",
              px: 4,
              boxShadow: 3,
            }}
          >
            {isFlipped ? "Ver portada" : "Ver contraportada"}
          </Button>
          <Box
            ref={cardRef}
            sx={{
              position: "absolute",
              left: "50%",
              bottom: "max(14px, env(safe-area-inset-bottom))",
              transform: "translateX(-50%)",
              width: "min(calc(100% - 28px), 440px)",
              bgcolor: "background.paper",
              color: "text.primary",
              borderRadius: "20px",
              p: 5,
              pt: 5,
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
              {[book.publisher, book.pageCount ? `${book.pageCount} págs.` : ""]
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
      </Fade>
    </Modal>
  );
};

interface BackCoverProps {
  book: LibraryBook;
  depth: number;
  colophon: string[];
  fontSize: number;
  isCut: boolean;
  synopsisRef: React.RefObject<HTMLDivElement | null>;
}

// La contraportada: la sinopsis arriba (o el aviso si no tiene) y, abajo y
// siempre en el mismo sitio, una línea con los datos del libro.
const BackCover = ({
  book,
  depth,
  colophon,
  fontSize,
  isCut,
  synopsisRef,
}: BackCoverProps) => (
  <Box
    sx={(theme) => {
      const { palette } = theme.vars ?? theme;

      return {
        ...faceSx,
        inset: 0,
        transform: `translateZ(${-depth / 2}px) rotateY(180deg)`,
        bgcolor: palette.landing?.pages ?? palette.background.paper,
        color: palette.landing?.onSpine1 ?? palette.text.primary,
      };
    }}
  >
    <Box
      sx={{
        height: "100%",
        p: "1.1em 1em",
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
              maskImage: isCut
                ? "linear-gradient(#000 82%, transparent)"
                : "none",
            }}
          >
            {book.synopsis}
          </Box>
          {isCut && (
            <Box component="span" sx={{ fontStyle: "italic", opacity: 0.7 }}>
              Sinopsis completa en la ficha ›
            </Box>
          )}
        </>
      ) : (
        <Box
          ref={synopsisRef}
          sx={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            fontStyle: "italic",
            opacity: 0.7,
          }}
        >
          Este libro no tiene sinopsis. Puedes añadirla desde la ficha ›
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
            fontSize: "0.8em",
            fontWeight: 600,
            letterSpacing: "0.03em",
            opacity: 0.75,
          }}
        >
          {colophon.map((part, index) => (
            <Box component="span" key={part} sx={{ whiteSpace: "nowrap" }}>
              {index > 0 && <span aria-hidden="true">· </span>}
              {part}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  </Box>
);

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
