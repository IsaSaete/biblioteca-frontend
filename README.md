# Glosa · frontend

[![Code Audit](https://github.com/IsaSaete/biblioteca-frontend/actions/workflows/audit.yml/badge.svg)](https://github.com/IsaSaete/biblioteca-frontend/actions/workflows/audit.yml)

**Glosa** es una biblioteca personal digital: cataloga los libros físicos que tienes escaneando su código de barras y guarda los pasajes que te importan fotografiándolos con el móvil.

🌐 **[glosaapp.com](https://glosaapp.com)**

Este repositorio es la aplicación web (PWA). La API está en [biblioteca-backend](https://github.com/IsaSaete/biblioteca-backend).

## Qué problema resuelve

Quien tiene una biblioteca en casa no suele tener una forma sencilla de saber qué libros posee, dónde están o a quién se los prestó, ni de guardar las frases que subraya sin acabar con notas sueltas en mil sitios. Glosa junta las dos cosas: un **catálogo** de tu colección real y un **cuaderno de citas** ligado a cada libro.

## Funcionalidades

**Tu biblioteca**

- **Añadir libros** escaneando el código de barras, escribiendo el ISBN, buscando por título o autor/a, o a mano. Los datos se completan solos desde Google Books y Open Library. Si una edición llega casi vacía, puedes elegir entre las fichas con el mismo título para rellenarla.
- **Tres vistas**: cuadrícula, lista y **Estantería**, con los libros de pie en baldas y el lomo del color de cada portada. Al tocar un libro sale de la balda y se abre para enseñar su portada y su contraportada.
- **Búsqueda, orden y filtros**: por título, autor o etiqueta; por favoritos, prestados, **género** (hasta tres) y **etiquetas** (hasta cinco). Los filtros viven en la URL, así que volver desde una ficha no los pierde.
- **Colecciones**: carpetas con nombre para ordenar la biblioteca; un libro está en una sola o en ninguna.
- **Lista de deseos** aparte, para los libros que aún no tienes, con sus notas. «Ya lo tengo» pasa el libro a tu biblioteca.

**Cada libro**

- **Ficha** con sus datos y los de **tu ejemplar**: colección, etiquetas, ubicación, formato, cómo lo conseguiste, fecha de adquisición y notas. Estado de lectura, favorito y **préstamo** (a quién, desde cuándo y «Ya me lo devolvió»).
- Un **editor único** para corregir los datos del libro (sin afectar a nadie más) y completar los de tu ejemplar.

**Tus citas**

- **Citas con la cámara**: haces una foto a la página, recortas el pasaje y el texto se lee **en tu dispositivo** (OCR con Tesseract.js). La foto nunca sale del móvil; solo se guarda el texto. La cámara ayuda a nivelar la foto, y una cita que sigue en otra página se completa con más fotos. También se pueden escribir a mano.
- **Búsqueda dentro de las citas**, con las coincidencias marcadas y un extracto cuando la palabra queda lejos del principio.
- **Compartir una cita como imagen** (tres plantillas y formato cuadrado o vertical, dibujada en el navegador) o como texto.

**Tu espacio**

- **Inicio** con los libros añadidos recientemente, las últimas citas, tus colecciones y tu lista de deseos.
- **Perfil** con tus cifras (libros, citas, colecciones y favoritos, y lo añadido en los últimos 30 días), una balda con tus últimos libros y tu foto, que se encuadra en el dispositivo antes de subirla.
- **Cuenta**: registro con verificación de correo, recuperación de contraseña, preferencias, **descarga de todos tus datos** en un archivo JSON y eliminación de la cuenta.

**En general**: tema claro y oscuro, diseño adaptable (móvil, tablet y escritorio), diseñada para cumplir WCAG AA y manejable con teclado e instalable como PWA.

## Privacidad

- La foto de una cita **nunca sale del dispositivo**: el texto se extrae en el navegador y solo se guarda el texto.
- Sin anuncios ni seguimiento de terceros. La sesión usa cookies que el JavaScript de la página no puede leer, con protección CSRF.
- Puedes descargar tus datos en un archivo o borrar la cuenta en cualquier momento.

## Stack

| Área        | Tecnología                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------ |
| Base        | React 19, TypeScript (estricto, sin `any`), Vite                                           |
| Interfaz    | MUI con tema propio                                                                        |
| Estado      | Redux Toolkit y RTK Query (servidor); React Router                                         |
| Formularios | react-hook-form y Zod                                                                      |
| Cámara      | `BarcodeDetector` nativo o `barcode-detector` (ZXing en WebAssembly); Tesseract.js         |
| Imágenes    | `<canvas>` del navegador (imagen de las citas, recorte de la foto): sin dependencias extra |
| Calidad     | Vitest, React Testing Library, MSW, vitest-axe, ESLint (con `jsx-a11y`), Prettier, Husky   |

## Requisitos

- Node.js 22 o superior y npm.
- La API en marcha. En local, [biblioteca-backend](https://github.com/IsaSaete/biblioteca-backend) en `http://localhost:4000`.

## Puesta en marcha

```bash
git clone https://github.com/IsaSaete/biblioteca-frontend.git
cd biblioteca-frontend
npm ci
cp .env.example .env
npm run dev
```

La aplicación queda en `http://localhost:5173`. Las llamadas a `/api` las reenvía el servidor de Vite al backend, así que el navegador siempre habla con un único origen (y las cookies de sesión funcionan igual que en producción).

### Variables de entorno

Las dos son opcionales (ver `.env.example`):

| Variable           | Para qué                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `API_PROXY_TARGET` | Backend al que apunta el proxy de Vite en desarrollo. Por defecto `http://localhost:4000`. |
| `VITE_API_URL`     | Solo para llamar a un backend en otro origen. Vacía, la API se usa en `/api`.              |

## Scripts

| Comando                     | Qué hace                                                        |
| --------------------------- | --------------------------------------------------------------- |
| `npm run dev`               | Servidor de desarrollo                                          |
| `npm run build`             | Compilación de producción                                       |
| `npm run preview`           | Sirve la compilación en local                                   |
| `npm run test`              | Tests (una vez) · `npm run test:watch` para el modo interactivo |
| `npm run lint` · `lint:fix` | ESLint                                                          |
| `npm run typecheck`         | Comprueba los tipos sin compilar                                |

## Estructura

```
src/
├── domains/      # Un directorio por dominio: auth, books, quotes, wishlist, home, profile, landing, legal
├── components/   # ui/ (compartidos) y navigation/
├── api/          # Cliente HTTP y renovación de sesión
├── store/        # Redux Toolkit
├── theme/        # Tema de MUI y tokens de diseño
└── router/       # Rutas y protección de las pantallas con sesión
```

Un componente vive en su dominio si pertenece a una sola entidad; si lo usan varios, va en `components/ui`.

## Calidad y testing

- Los tests usan **MSW** para simular la API (no se simula `fetch`) y consultas por rol y etiqueta, como las usaría una persona o un lector de pantalla.
- **Husky** ejecuta lint y formato antes de cada commit y valida el mensaje; GitHub Actions lanza lint, tests y build en cada PR.
- Accesibilidad: reglas automáticas (`vitest-axe`) en las pantallas de acceso, las legales, el FAQ, el detalle de cita y el diálogo de confirmación. El resto de pantallas aún no las tiene.

## Despliegue

Se publica en **Netlify** con dominio propio. En producción, Netlify reenvía `/api/*` al backend (alojado en Render), de modo que web y API comparten origen y las cookies de sesión no necesitan configuración cross-site. Cada PR genera una vista previa.

> El backend está en un plan gratuito que se duerme si no recibe tráfico: la primera petición tras un rato puede tardar unos segundos. La web lo despierta al cargar la página principal.

## Cómo contribuir

El proyecto sigue **Trunk Based Development**: ramas cortas `feature/`, `bugfix/` o `refactor/` creadas desde `main` actualizado, una PR por rama y commits pequeños, atómicos, en inglés e imperativos (máximo 72 caracteres).

## Licencia

© 2026 Isabel Sáenz. **Todos los derechos reservados.** El código se publica únicamente para que pueda consultarse como parte de un portfolio: no se concede permiso para usarlo, copiarlo, modificarlo ni distribuirlo, en todo o en parte, sin autorización expresa y por escrito de su autora.

---

Proyecto de portfolio de Isabel Sáenz ([@IsaSaete](https://github.com/IsaSaete)).
