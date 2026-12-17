import { useState } from "react";
import type { SyntheticEvent } from "react";
import {
  coverCandidates,
  isGoogleNotAvailable,
} from "../../books/utils/coverImageUrl";

interface UsableCover {
  // La mejor imagen que sirve; `undefined` si ya no queda ninguna.
  src: string | undefined;
  onLoad: (event: SyntheticEvent<HTMLImageElement>) => void;
  onError: () => void;
}

// Elige la imagen de una portada de la que solo se tiene la URL, igual que
// `BookCover`: se prueba de mejor a peor y se descarta el «image not available» de
// Google y el GIF vacío de Open Library. Si no queda ninguna, `src` es
// `undefined` y quien la pinta enseña un hueco liso, nunca el aviso del proveedor.
export const useUsableCover = (url: string | undefined): UsableCover => {
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const src =
    url === undefined
      ? undefined
      : coverCandidates(url).find(
          (candidate) => !failedUrls.includes(candidate),
        );
  const markAsFailed = (failed: string) =>
    setFailedUrls((urls) => (urls.includes(failed) ? urls : [...urls, failed]));

  return {
    src,
    onError: () => {
      if (src !== undefined) {
        markAsFailed(src);
      }
    },
    onLoad: (event) => {
      if (src === undefined || url === undefined) {
        return;
      }

      const { naturalWidth, naturalHeight } = event.currentTarget;

      if (
        naturalWidth <= 1 ||
        isGoogleNotAvailable(naturalWidth, naturalHeight, src !== url)
      ) {
        markAsFailed(src);
      }
    },
  };
};
