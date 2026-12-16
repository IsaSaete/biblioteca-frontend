// Una colección del usuario (D-084): una carpeta con nombre. Un libro está en una
// sola o en ninguna.
export interface Collection {
  id: string;
  name: string;
  // Cuántos libros tiene.
  count: number;
  // Hasta 3 portadas de sus libros más recientes, para la carpeta.
  coverUrls: string[];
}
