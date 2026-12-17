import Box from "@mui/material/Box";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import { visuallyHidden } from "../../../../utils/visuallyHidden";
import CollectionsSection from "../../components/CollectionsSection/CollectionsSection";
import LatestQuotesSection from "../../components/LatestQuotesSection/LatestQuotesSection";
import RecentBooksSection from "../../components/RecentBooksSection/RecentBooksSection";
import WishlistSection from "../../components/WishlistSection/WishlistSection";
import ShakeSuggestion from "../../components/ShakeSuggestion/ShakeSuggestion";

// Inicio (HU-32 y 34, D-089): libros recientes, últimas citas, colecciones y la
// lista de deseos (si tiene algo), en una sola columna. Las cifras están ahora en
// Perfil. Cada sección carga y falla por su cuenta.
const HomePage = () => {
  useDocumentTitle("Inicio");

  return (
    <Box
      component="main"
      sx={{
        maxWidth: 960,
        mx: "auto",
        p: 4,
        pt: 8,
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <Box component="h1" sx={visuallyHidden}>
        Inicio
      </Box>
      <RecentBooksSection />
      <LatestQuotesSection />
      <CollectionsSection />
      <WishlistSection />
      <ShakeSuggestion />
    </Box>
  );
};

export default HomePage;
