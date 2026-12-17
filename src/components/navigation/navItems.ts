import type { ComponentType } from "react";
import { HomeIcon, LibraryIcon, ProfileIcon, QuotesIcon } from "./NavIcons";

export interface NavItem {
  id: string;
  label: string;
  to: string;
  // Las rutas que pertenecen a esta sección: con cualquiera de ellas (o una
  // que cuelgue de ella, como `/library/:id`), la sección es la actual. Así la
  // lista de deseos y las colecciones marcan «Biblioteca», y la edición del
  // perfil marca «Perfil».
  activePaths: string[];
  Icon: ComponentType;
}

// Solo las secciones que ya existen: el botón marcapáginas central ("Añadir
// libro") se incorpora cuando esté construido, para no mostrar nunca una
// función sin implementar.
export const mainNavItems: NavItem[] = [
  {
    id: "home",
    label: "Inicio",
    to: "/home",
    activePaths: ["/home"],
    Icon: HomeIcon,
  },
  {
    id: "library",
    label: "Biblioteca",
    to: "/library",
    activePaths: ["/library", "/collections", "/wishlist"],
    Icon: LibraryIcon,
  },
  {
    id: "quotes",
    label: "Citas",
    to: "/quotes",
    activePaths: ["/quotes"],
    Icon: QuotesIcon,
  },
  {
    id: "profile",
    label: "Perfil",
    to: "/profile",
    activePaths: ["/profile"],
    Icon: ProfileIcon,
  },
];
