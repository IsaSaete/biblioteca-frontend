import { coverCandidates, isGoogleNotAvailable } from "./coverImageUrl";

// Una imagen solo se puede dibujar en el lienzo y exportar si su servidor lo
// permite (CORS). Open Library lo permite; Google Books, no.
const loadImage = (url: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    // La marca evita reutilizar de la caché la respuesta que pidió la página sin
    // CORS, que el lienzo rechazaría.
    const source = new URL(url);
    source.searchParams.set("share", "1");
    image.src = source.toString();
  });

// La mejor portada que se puede dibujar, o `null` si no hay ninguna.
export const loadShareCover = async (
  coverUrl: string | undefined,
): Promise<HTMLImageElement | null> => {
  if (coverUrl === undefined) {
    return null;
  }

  for (const candidate of coverCandidates(coverUrl, { large: true })) {
    const image = await loadImage(candidate);

    if (
      image &&
      image.naturalWidth > 1 &&
      !isGoogleNotAvailable(
        image.naturalWidth,
        image.naturalHeight,
        candidate !== coverUrl,
      )
    ) {
      return image;
    }
  }

  return null;
};
