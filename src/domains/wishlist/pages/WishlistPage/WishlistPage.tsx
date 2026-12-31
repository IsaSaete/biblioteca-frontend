import { useState } from "react";
import { useSearchParams } from "react-router";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import type { SxProps, Theme } from "@mui/material/styles";
import AddBookModal from "../../../books/components/AddBookModal/AddBookModal";
import BackButton from "../../../../components/ui/BackButton/BackButton";
import Button from "../../../../components/ui/Button/Button";
import EmptyState from "../../../../components/ui/EmptyState/EmptyState";
import PageHeader from "../../../../components/ui/PageHeader/PageHeader";
import { formatCount } from "../../../../utils/formatCount";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import WishlistBooks from "../../components/WishlistBooks/WishlistBooks";
import WishlistCollections from "../../components/WishlistCollections/WishlistCollections";
import WishlistIcon from "../../components/WishlistIcon/WishlistIcon";
import WishlistToolbar from "../../components/WishlistToolbar/WishlistToolbar";
import { useWishlistSort } from "../../hooks/useWishlistSort";
import { useWishlistView } from "../../hooks/useWishlistView";
import { useGetWishlistQuery } from "../../wishlistApi";

// Selector de dos posiciones: una pista suave y la elegida en relieve. No
// comparte el aspecto de las pastillas de estado, que son otra cosa (un dato del
// libro, no cómo se mira la pantalla).
const segmentedSx: SxProps<Theme> = (theme) => ({
  my: 4,
  p: 1,
  gap: 1,
  borderRadius: "999px",
  bgcolor: "background.paper",
  "& .MuiToggleButtonGroup-grouped": {
    minHeight: 40,
    border: 0,
    borderRadius: "999px",
    color: "text.secondary",
    textTransform: "none",
    fontSize: "0.875rem",
    "&.Mui-selected, &.Mui-selected:hover": {
      bgcolor: "background.default",
      color: "text.primary",
      boxShadow: theme.shadows[1],
      ...theme.applyStyles("dark", { backgroundColor: theme.palette.divider }),
    },
  },
});

// Lista de deseos (HU-43, D-036, D-102): los libros que quieres tener, aparte de
// la biblioteca. Se ven todos («Libros», en cuadrícula o lista) o agrupados en
// carpetas («Colecciones»).
const WishlistPage = () => {
  useDocumentTitle("Lista de deseos");
  const [searchParams, setSearchParams] = useSearchParams();
  const [isAdding, setIsAdding] = useState(false);
  const { sort, setSort } = useWishlistSort();
  const { view, setView } = useWishlistView();
  const { data } = useGetWishlistQuery({ sort });
  const tab =
    searchParams.get("tab") === "collections" ? "collections" : "books";

  const changeTab = (next: "books" | "collections") =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        params.set("tab", next);
        return params;
      },
      { replace: true },
    );

  return (
    <Box component="main" sx={{ maxWidth: 960, mx: "auto", p: 4 }}>
      <Box sx={{ pt: "env(safe-area-inset-top)", mb: 2, ml: -2 }}>
        <BackButton fallbackTo="/home" />
      </Box>
      <PageHeader
        title="Lista de deseos"
        action={
          <Button
            onClick={() => setIsAdding(true)}
            sx={{ px: 4, borderRadius: "999px" }}
          >
            Añadir a la lista
          </Button>
        }
        meta={data ? formatCount(data.total, "libro", "libros") : undefined}
      />
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        aria-label="Cómo ver la lista"
        value={tab}
        onChange={(_event, value: "books" | "collections" | null) =>
          value && changeTab(value)
        }
        sx={segmentedSx}
      >
        <ToggleButton value="books">Libros</ToggleButton>
        <ToggleButton value="collections">Colecciones</ToggleButton>
      </ToggleButtonGroup>
      {tab === "collections" ? (
        <Box sx={{ mt: 4 }}>
          <WishlistCollections />
        </Box>
      ) : (
        <>
          {data && data.total > 0 && (
            <WishlistToolbar
              sort={sort}
              onSortChange={setSort}
              view={view}
              onViewChange={setView}
            />
          )}
          <WishlistBooks
            key={sort}
            params={{ sort }}
            view={view}
            emptyState={
              <EmptyState
                icon={<WishlistIcon size={48} />}
                title="Tu lista de deseos está vacía"
                description="Añade aquí los libros que quieres conseguir. Cuando los tengas, pásalos a tu biblioteca."
                action={
                  <Button onClick={() => setIsAdding(true)}>
                    Añadir a la lista
                  </Button>
                }
              />
            }
          />
        </>
      )}
      {isAdding && (
        <AddBookModal mode="wishlist" onClose={() => setIsAdding(false)} />
      )}
    </Box>
  );
};

export default WishlistPage;
