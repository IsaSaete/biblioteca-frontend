import Box from "@mui/material/Box";
import { useUsableCover } from "../../hooks/useUsableCover";

interface CollectionMosaicProps {
  // Hasta 4 portadas, la más reciente primero.
  coverUrls: string[];
}

const MAX_COVERS = 4;

// Una portada del mosaico. Si no queda ninguna imagen real, un hueco liso en
// lugar de enseñar el aviso del proveedor (`useUsableCover`).
const MosaicCover = ({ url }: { url: string | undefined }) => {
  const { src, onLoad, onError } = useUsableCover(url);

  if (src === undefined) {
    return (
      <Box
        component="span"
        sx={{ display: "block", bgcolor: "action.hover", minHeight: 0 }}
      />
    );
  }

  return (
    <Box
      component="img"
      src={src}
      alt=""
      loading="lazy"
      onLoad={onLoad}
      onError={onError}
      sx={{
        display: "block",
        width: "100%",
        height: "100%",
        objectFit: "cover",
        minHeight: 0,
      }}
    />
  );
};

// Las portadas de una colección en un mosaico 2×2 de rectángulos verticales: es
// la «carpeta». Siempre cabe en su tarjeta, sea cual sea el ancho. Con menos de
// cuatro libros, los huecos quedan lisos; sin ninguno, un hueco punteado (que la
// tarjeta puede tapar con un «＋ Añadir libros»). Es decorativo: el nombre y el
// recuento van aparte, en la tarjeta.
const CollectionMosaic = ({ coverUrls }: CollectionMosaicProps) => {
  if (coverUrls.length === 0) {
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
        bgcolor: "divider",
      }}
    >
      {Array.from({ length: MAX_COVERS }, (_, index) => (
        <MosaicCover key={index} url={coverUrls[index]} />
      ))}
    </Box>
  );
};

export default CollectionMosaic;
