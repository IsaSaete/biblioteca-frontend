import Box from "@mui/material/Box";
import { useDocumentTitle } from "../../../../hooks/useDocumentTitle";
import { visuallyHidden } from "../../../../utils/visuallyHidden";
import CollectionsSection from "../../components/CollectionsSection/CollectionsSection";
import LatestQuotesSection from "../../components/LatestQuotesSection/LatestQuotesSection";
import RecentBooksSection from "../../components/RecentBooksSection/RecentBooksSection";
import ShakeSuggestion from "../../components/ShakeSuggestion/ShakeSuggestion";
import StatsSection from "../../components/StatsSection/StatsSection";

// Inicio (HU-32, 34 y 35): libros recientes, colecciones (si hay), últimas citas
// y tres cifras, en una sola columna. Cada sección carga y falla por su cuenta.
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
      <CollectionsSection />
      <LatestQuotesSection />
      <StatsSection />
      <ShakeSuggestion />
    </Box>
  );
};

export default HomePage;
