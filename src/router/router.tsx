import { Navigate } from "react-router";
import AppLayout from "../components/navigation/AppLayout/AppLayout";
import LoginPage from "../domains/auth/pages/LoginPage/LoginPage";
import ForgotPasswordPage from "../domains/auth/pages/ForgotPasswordPage/ForgotPasswordPage";
import RegisterPage from "../domains/auth/pages/RegisterPage/RegisterPage";
import ResetPasswordPage from "../domains/auth/pages/ResetPasswordPage/ResetPasswordPage";
import LandingPage from "../domains/landing/pages/LandingPage/LandingPage";
import HomePage from "../domains/home/pages/HomePage/HomePage";
import LibraryPage from "../domains/books/pages/LibraryPage/LibraryPage";
import QuotesPage from "../domains/quotes/pages/QuotesPage/QuotesPage";
import ProfilePage from "../domains/profile/pages/ProfilePage/ProfilePage";
import AppLoading from "../pages/AppLoading/AppLoading";
import ErrorPage from "../pages/ErrorPage/ErrorPage";
import RequireAuth from "./RequireAuth/RequireAuth";

// La landing, el login y el registro son las páginas de entrada y van en el
// bundle principal; el resto de rutas públicas se descarga solo cuando se
// visita. La landing pesa unos 12 KB comprimidos: descargarla aparte obligaba a
// un viaje de red más, después del bundle principal y antes del primer pintado.
export const routes = [
  // La landing se pinta sin esperar al backend: la sesión se comprueba en
  // segundo plano dentro de la propia página (no usa RequireAuth).
  { path: "/", element: <LandingPage /> },
  // Acceso, registro y recuperar contraseña: un diálogo sobre la landing.
  {
    lazy: async () => ({
      Component: (await import("./LandingBehindAuth/LandingBehindAuth"))
        .default,
    }),
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
    ],
  },
  {
    path: "/verify-email",
    lazy: async () => ({
      Component: (
        await import("../domains/auth/pages/VerifyEmailPage/VerifyEmailPage")
      ).default,
    }),
  },
  {
    path: "/confirm-email-change",
    lazy: async () => ({
      Component: (
        await import("../domains/auth/pages/ConfirmEmailChangePage/ConfirmEmailChangePage")
      ).default,
    }),
  },
  { path: "/reset-password", element: <ResetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        path: "/onboarding",
        lazy: async () => ({
          Component: (
            await import("../domains/auth/pages/OnboardingPage/OnboardingPage")
          ).default,
        }),
      },
      {
        element: <AppLayout />,
        children: [
          { path: "/home", element: <HomePage /> },
          { path: "/library", element: <LibraryPage /> },
          { path: "/quotes", element: <QuotesPage /> },
          // Ajustes (D-089): detrás de la rueda de Perfil; sin barra superior.
          {
            path: "/profile/settings",
            lazy: async () => ({
              Component: (
                await import("../domains/profile/pages/ProfileSettingsPage/ProfileSettingsPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          {
            path: "/profile",
            element: <ProfilePage />,
            handle: { topBar: false },
          },
          // Ficha de libro: pantalla de detalle, con la barra de navegación (D-087).
          {
            path: "/library/:bookId",
            lazy: async () => ({
              Component: (
                await import("../domains/books/pages/BookDetailPage/BookDetailPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          // Citas del libro: pantalla de detalle, con la barra de navegación (D-087).
          {
            path: "/library/:bookId/quotes",
            lazy: async () => ({
              Component: (
                await import("../domains/quotes/pages/BookQuotesPage/BookQuotesPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          // Detalle de cita: pantalla de detalle, con la barra de navegación (D-087).
          {
            path: "/quotes/:quoteId",
            lazy: async () => ({
              Component: (
                await import("../domains/quotes/pages/QuoteDetailPage/QuoteDetailPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          // Deseados: pantalla de detalle, con la barra de navegación (D-087).
          {
            path: "/wishlist",
            lazy: async () => ({
              Component: (
                await import("../domains/wishlist/pages/WishlistPage/WishlistPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          {
            path: "/wishlist/collections/:collectionId",
            lazy: async () => ({
              Component: (
                await import("../domains/wishlist/pages/WishlistCollectionPage/WishlistCollectionPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          // Colecciones y los libros de una colección (D-084): pantallas de detalle,
          // con la barra de navegación (D-087).
          // Las colecciones son una pestaña de Biblioteca; la dirección antigua
          // sigue valiendo para quien la tenga guardada.
          {
            path: "/collections",
            element: <Navigate to="/library?tab=collections" replace />,
          },
          {
            path: "/collections/:collectionId",
            lazy: async () => ({
              Component: (
                await import("../domains/collections/pages/CollectionPage/CollectionPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          // Editar perfil y sus pasos: pantallas de detalle, con la barra de navegación (D-087).
          {
            path: "/profile/edit",
            lazy: async () => ({
              Component: (
                await import("../domains/profile/pages/EditProfilePage/EditProfilePage")
              ).default,
            }),
            handle: { topBar: false },
          },
          {
            path: "/profile/edit/email",
            lazy: async () => ({
              Component: (
                await import("../domains/profile/pages/ChangeEmailPage/ChangeEmailPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          {
            path: "/profile/edit/password",
            lazy: async () => ({
              Component: (
                await import("../domains/profile/pages/ChangePasswordPage/ChangePasswordPage")
              ).default,
            }),
            handle: { topBar: false },
          },
          {
            path: "/profile/delete-account",
            lazy: async () => ({
              Component: (
                await import("../domains/profile/pages/DeleteAccountPage/DeleteAccountPage")
              ).default,
            }),
            handle: { topBar: false },
          },
        ],
      },
    ],
  },
  {
    path: "/terms",
    lazy: async () => ({
      Component: (await import("../domains/legal/pages/TermsPage/TermsPage"))
        .default,
    }),
  },
  {
    path: "/privacy",
    lazy: async () => ({
      Component: (
        await import("../domains/legal/pages/PrivacyPage/PrivacyPage")
      ).default,
    }),
  },
  {
    path: "/faq",
    lazy: async () => ({
      Component: (await import("../domains/landing/pages/FaqPage/FaqPage"))
        .default,
    }),
  },
  {
    path: "*",
    lazy: async () => ({
      Component: (await import("../pages/NotFoundPage/NotFoundPage")).default,
    }),
  },
];

// Una ruta raíz sin ruta propia: su `errorElement` recoge los fallos de cualquier
// pantalla (al pintarla o al descargarla) y enseña la pantalla de error en lugar
// de una en blanco. `routes` se mantiene tal cual para los tests de cada pantalla.
//
// `HydrateFallback` es lo que se ve si la primera pantalla aún se está
// descargando; sin él, React Router enseña una página en blanco y avisa por la
// consola.
export const appRoutes = [
  {
    errorElement: <ErrorPage />,
    HydrateFallback: AppLoading,
    children: routes,
  },
];
