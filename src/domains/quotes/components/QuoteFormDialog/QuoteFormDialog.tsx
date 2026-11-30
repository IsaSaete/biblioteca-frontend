import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";
import Button from "../../../../components/ui/Button/Button";
import FullScreenModal from "../../../../components/ui/FullScreenModal/FullScreenModal";
import OptionList from "../../../../components/ui/OptionList/OptionList";
import { visuallyHidden } from "../../../../utils/visuallyHidden";
import { useHasCamera } from "../../../books/hooks/useHasCamera";
import type { Quote } from "../../dto/Quote";
import { fileToCanvas } from "../../ocr/fileToCanvas";
import { recognizeText } from "../../ocr/recognizeText";
import CameraCapture from "../CameraCapture/CameraCapture";
import CameraIcon from "../CameraIcon/CameraIcon";
import ImageCropper from "../ImageCropper/ImageCropper";
import { joinQuoteText } from "../../utils/joinQuoteText";
import type { QuoteFormValues } from "../../utils/quoteSchema";
import QuoteForm from "../QuoteForm/QuoteForm";

interface QuoteFormDialogProps {
  // Sin `ejemplarId` ni `bookTitle`, una cita sin libro.
  ejemplarId?: string;
  bookTitle?: string;
  // Si se informa, el diálogo edita esa cita en vez de crear una nueva.
  quote?: Quote;
  onClose: () => void;
}

type Step =
  | { name: "choose"; notice?: string }
  | { name: "scan"; notice?: string }
  // `source`: de dónde viene la foto, que decide a dónde se vuelve al repetirla.
  | { name: "crop"; image: HTMLCanvasElement; source: "camera" | "file" }
  | {
      name: "reading";
      image: HTMLCanvasElement;
      source: "camera" | "file";
    }
  // `values`: lo que ya había en el formulario si se vuelve de añadir otra foto.
  | {
      name: "review";
      text: string;
      origin: "manual" | "ocr";
      values?: QuoteFormValues;
      // Se acaba de añadir el texto de otra foto: se avisa de dónde ha ido.
      addedPhoto?: boolean;
    };

// La cita que se está continuando con otra foto: lo que había en el formulario
// y de dónde venía el texto.
interface Continuing {
  values: QuoteFormValues;
  origin: "manual" | "ocr";
}

const TITLE_ID = "quote-form-title";

const NO_TEXT_NOTICE =
  "No hemos encontrado texto en la foto. Prueba con más luz y más cerca del texto.";
const NO_TEXT_IN_FILE_NOTICE =
  "No hemos encontrado texto en la foto. Prueba con otra o recorta solo el texto.";
const FILE_FAILED_NOTICE =
  "No pudimos abrir esa foto. Prueba con otra o escribe la cita a mano.";
const READ_FAILED_NOTICE =
  "No se pudo leer el texto. Inténtalo de nuevo o escribe la cita a mano.";

interface ReadingStepProps {
  image: HTMLCanvasElement;
  onRead: (text: string) => void;
  onFail: (notice: string) => void;
  onCancel: () => void;
}

// Lectura de la foto con OCR en el propio dispositivo (HU-24). La foto solo
// existe aquí: se descarta al terminar o al cancelar, nunca se guarda ni se sube.
const ReadingStep = ({ image, onRead, onFail, onCancel }: ReadingStepProps) => {
  const [progress, setProgress] = useState(0);
  // Los avisos al padre van por ref: si cambian entre renders no deben relanzar
  // una lectura que ya está en marcha.
  const callbacks = useRef({ onRead, onFail });

  useEffect(() => {
    callbacks.current = { onRead, onFail };
  }, [onRead, onFail]);

  useEffect(() => {
    let isCancelled = false;

    recognizeText(image, {
      onProgress: (value) => !isCancelled && setProgress(value),
    })
      .then((text) => {
        if (isCancelled) {
          return;
        }
        if (text === "") {
          callbacks.current.onFail(NO_TEXT_NOTICE);
        } else {
          callbacks.current.onRead(text);
        }
      })
      .catch(
        () => !isCancelled && callbacks.current.onFail(READ_FAILED_NOTICE),
      );

    return () => {
      isCancelled = true;
    };
  }, [image]);

  return (
    <Box sx={{ display: "grid", gap: 4 }}>
      <LinearProgress
        variant="determinate"
        value={Math.round(progress * 100)}
        aria-label="Progreso de la lectura"
      />
      <Typography
        role="status"
        color="text.secondary"
        sx={{ textAlign: "center" }}
      >
        Leyendo el texto…
      </Typography>
      <Button variant="text" fullWidth onClick={onCancel}>
        Cancelar
      </Button>
    </Box>
  );
};

const headings: Record<Step["name"], { title: string; subtitle?: string }> = {
  choose: { title: "Añade una cita", subtitle: "Elige cómo quieres añadirla" },
  scan: {
    title: "Escanea la cita",
    subtitle: "La foto se lee en tu dispositivo y no se guarda.",
  },
  crop: {
    title: "Recorta el texto",
    subtitle: "La foto se lee en tu dispositivo y no se guarda.",
  },
  reading: { title: "Leyendo la foto" },
  review: { title: "Escribe una cita" },
};

const UploadIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="M17 8l-5-5-5 5" />
    <path d="M12 3v12" />
  </svg>
);

const PencilIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </svg>
);

// Añadir una cita al libro ya elegido —escaneando con la cámara (HU-24, HU-25)
// o escribiéndola (HU-26)— o editar una existente (HU-30). El texto reconocido
// nunca se guarda sin que el usuario lo revise.
const QuoteFormDialog = ({
  ejemplarId,
  bookTitle,
  quote,
  onClose,
}: QuoteFormDialogProps) => {
  const hasCamera = useHasCamera();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>(
    quote
      ? { name: "review", text: quote.text, origin: "manual" }
      : { name: "choose" },
  );
  const [continuing, setContinuing] = useState<Continuing>();

  // Deja la foto extra y vuelve a la cita tal como estaba.
  const backToQuote = () => {
    if (!continuing) {
      return;
    }

    setStep({
      name: "review",
      text: continuing.values.text,
      origin: continuing.origin,
      values: continuing.values,
    });
    setContinuing(undefined);
  };

  // Qué hay detrás de «Atrás» en cada paso (no hay en elegir ni al editar; al
  // seguir una cita con otra foto, elegir vuelve a la cita).
  const goBack =
    step.name === "choose" && continuing
      ? backToQuote
      : step.name === "scan" || (step.name === "review" && !quote)
        ? () => setStep({ name: "choose" })
        : step.name === "crop"
          ? () =>
              setStep(
                step.source === "file" ? { name: "choose" } : { name: "scan" },
              )
          : undefined;

  const heading = quote
    ? { title: "Edita la cita" }
    : step.name === "choose" && continuing
      ? {
          title: "Sigue con la cita",
          subtitle: "Haz o sube otra foto con el resto del texto.",
        }
      : step.name === "review" && step.origin === "ocr"
        ? {
            title: "Revisa el texto",
            subtitle:
              "Puede tener errores, sobre todo con subrayado o poca luz: corrígelo antes de guardar.",
          }
        : headings[step.name];

  // La foto elegida se lee, se recorta y se descarta: nunca sale del dispositivo.
  const handleFile = (file: File | undefined) => {
    if (!file) {
      return;
    }

    fileToCanvas(file).then(
      (image) => setStep({ name: "crop", image, source: "file" }),
      () => setStep({ name: "choose", notice: FILE_FAILED_NOTICE }),
    );
  };

  const renderStep = () => {
    switch (step.name) {
      case "choose":
        return (
          <Box sx={{ display: "grid", gap: 4 }}>
            {step.notice && <Alert severity="warning">{step.notice}</Alert>}
            <OptionList
              options={[
                // La cámara solo si la hay; «Subir una foto» siempre: sirve en
                // escritorio y también en el móvil (galería, o sin permiso de
                // cámara).
                ...(hasCamera
                  ? [
                      {
                        icon: <CameraIcon />,
                        label: "Escanear con la cámara",
                        onClick: () => setStep({ name: "scan" }),
                      },
                    ]
                  : []),
                {
                  icon: <UploadIcon />,
                  label: "Subir una foto",
                  onClick: () => fileInputRef.current?.click(),
                },
                // Al seguir una cita ya empezada, escribir a mano no tiene sentido:
                // para eso se vuelve a la cita (flecha de atrás).
                ...(continuing
                  ? []
                  : [
                      {
                        icon: <PencilIcon />,
                        label: "Escribir manualmente",
                        onClick: () =>
                          setStep({
                            name: "review",
                            text: "",
                            origin: "manual",
                          }),
                      },
                    ]),
              ]}
            />
          </Box>
        );
      case "scan":
        return (
          <Box sx={{ display: "grid", gap: 4 }}>
            {step.notice && <Alert severity="warning">{step.notice}</Alert>}
            <CameraCapture
              onCapture={(image) =>
                setStep({ name: "crop", image, source: "camera" })
              }
              onWrite={() =>
                continuing
                  ? backToQuote()
                  : setStep({ name: "review", text: "", origin: "manual" })
              }
            />
          </Box>
        );
      case "crop":
        return (
          <ImageCropper
            image={step.image}
            onConfirm={(image) =>
              setStep({ name: "reading", image, source: step.source })
            }
            onRetake={() =>
              setStep(
                step.source === "file" ? { name: "choose" } : { name: "scan" },
              )
            }
            retakeLabel={
              step.source === "file" ? "Elegir otra foto" : undefined
            }
          />
        );
      case "reading":
        return (
          <ReadingStep
            image={step.image}
            onRead={(text) => {
              // Si sigue una cita, el texto nuevo va a continuación del anterior.
              setStep({
                name: "review",
                text: continuing
                  ? joinQuoteText(continuing.values.text, text)
                  : text,
                origin: "ocr",
                ...(continuing && {
                  values: continuing.values,
                  addedPhoto: true,
                }),
              });
              setContinuing(undefined);
            }}
            onFail={(notice) =>
              setStep(
                step.source === "file"
                  ? {
                      name: "choose",
                      notice:
                        notice === NO_TEXT_NOTICE
                          ? NO_TEXT_IN_FILE_NOTICE
                          : notice,
                    }
                  : { name: "scan", notice },
              )
            }
            onCancel={() =>
              setStep(
                step.source === "file" ? { name: "choose" } : { name: "scan" },
              )
            }
          />
        );
      case "review":
        return (
          <Box sx={{ display: "grid", gap: 4 }}>
            {step.addedPhoto && (
              <Alert severity="success" role="status">
                Hemos añadido el texto de la otra foto al final. Revísalo antes
                de guardar.
              </Alert>
            )}
            <QuoteForm
              ejemplarId={ejemplarId}
              quote={quote}
              initialText={step.text}
              origin={step.origin}
              initialValues={step.values && { ...step.values, text: step.text }}
              onContinueWithPhoto={(values) => {
                setContinuing({ values, origin: step.origin });
                setStep({ name: "choose" });
              }}
              onClose={onClose}
            />
          </Box>
        );
    }
  };

  return (
    <FullScreenModal titleId={TITLE_ID} onClose={onClose} onBack={goBack}>
      <Box sx={{ display: "grid", gap: 5, pt: 4 }}>
        <Box sx={{ textAlign: "center" }}>
          {/* En el visor, el título solo lo oyen los lectores de pantalla: así
              el botón «Capturar» sube y se ve sin hacer scroll. */}
          <Typography
            id={TITLE_ID}
            variant="h6"
            component="h2"
            sx={step.name === "scan" ? visuallyHidden : undefined}
          >
            {heading.title}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, fontSize: "1rem" }}>
            {"subtitle" in heading && heading.subtitle
              ? heading.subtitle
              : (bookTitle ?? "Cita sin libro")}
          </Typography>
          {"subtitle" in heading && heading.subtitle && bookTitle && (
            <Typography color="text.secondary" sx={{ mt: 1, fontSize: "1rem" }}>
              {bookTitle}
            </Typography>
          )}
        </Box>
        {renderStep()}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          aria-label="Elegir una foto"
          onChange={(event) => {
            handleFile(event.target.files?.[0]);
            // Permite volver a elegir el mismo archivo.
            event.target.value = "";
          }}
        />
      </Box>
    </FullScreenModal>
  );
};

export default QuoteFormDialog;
