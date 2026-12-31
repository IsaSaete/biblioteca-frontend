import Box from "@mui/material/Box";
import { useUsableCover } from "../../hooks/useUsableCover";

interface CollectionMosaicProps {
  // Hasta 4 portadas, la más reciente primero.
  coverUrls: string[];
  // Cuántos libros tiene: distingue un hueco sin libro de un libro cuya portada
  // falta o aún está cargando.
  count: number;
}

const MAX_COVERS = 4;

const BookIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19" />
  </svg>
);

// El hueco de un libro: un icono de libro y, encima, su portada cuando llega. Si
// no queda ninguna imagen real, se queda el icono en lugar del aviso del
// proveedor (`useUsableCover`).
const MosaicCover = ({ url }: { url: string | undefined }) => {
  const { src, onLoad, onError } = useUsableCover(url);

  return (
    <Box
      component="span"
      data-slot="book"
      sx={{
        position: "relative",
        display: "grid",
        placeItems: "center",
        minHeight: 0,
        color: "text.secondary",
        bgcolor: "action.selected",
      }}
    >
      <BookIcon />
      {src !== undefined && (
        <Box
          component="img"
          src={src}
          alt=""
          loading="lazy"
          onLoad={onLoad}
          onError={onError}
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      )}
    </Box>
  );
};

// Un hueco sin libro: liso, con contorno punteado, para que no parezca una
// portada que no ha cargado.
const EmptySlot = () => (
  <Box
    component="span"
    data-slot="empty"
    sx={{
      minHeight: 0,
      bgcolor: "background.paper",
      border: "1.5px dashed",
      borderColor: "divider",
    }}
  />
);

// Las portadas de una colección en un mosaico 2×2 de rectángulos verticales: es
// la «carpeta». Siempre cabe en su tarjeta, sea cual sea el ancho. Sin libros, un
// hueco punteado (que la tarjeta puede tapar con un «＋ Añadir libros»). Es
// decorativo: el nombre y el recuento van aparte, en la tarjeta.
const CollectionMosaic = ({ coverUrls, count }: CollectionMosaicProps) => {
  if (count === 0) {
    return (
      <Box
        aria-hidden="true"
        sx={{
          aspectRatio: "3 / 4",
          borderRadius: 1.5,
          border: "1.5px dashed",
          borderColor: "divider",
        }}
      />
    );
  }

  return (
    <Box
      aria-hidden="true"
      sx={{
        aspectRatio: "3 / 4",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gridTemplateRows: "1fr 1fr",
        gap: "4px",
        borderRadius: 1.5,
        overflow: "hidden",
      }}
    >
      {Array.from({ length: MAX_COVERS }, (_, index) =>
        index < count ? (
          <MosaicCover key={index} url={coverUrls[index]} />
        ) : (
          <EmptySlot key={index} />
        ),
      )}
    </Box>
  );
};

export default CollectionMosaic;
