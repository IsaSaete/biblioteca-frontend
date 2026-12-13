import { useEffect, useRef, useState } from "react";

// Avisa una sola vez de que el elemento ha entrado en pantalla y deja de
// observarlo. Sin `IntersectionObserver` (navegadores muy antiguos) se da por
// visto, para que el contenido nunca se quede a medias.
export const useOnceInView = <T extends Element>(threshold = 0.4) => {
  const ref = useRef<T>(null);
  // Al prerenderizar (Node) no hay `window`: se parte de «no visto», igual que en
  // un navegador moderno, para que el HTML del servidor y el primer pintado
  // coincidan.
  const [seen, setSeen] = useState(
    () => typeof window !== "undefined" && !("IntersectionObserver" in window),
  );

  useEffect(() => {
    const element = ref.current;

    if (!element || !("IntersectionObserver" in window)) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [threshold]);

  return { ref, seen };
};
