import { useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { demoBooks } from "../../content/demoLibrary";
import { tagsContent } from "../../content/landingContent";
import {
  countBooks,
  describeSelection,
  matchesSelection,
  NO_DEMO_FILTERS,
} from "../../utils/demoFilters";
import type { DemoSelection } from "../../utils/demoFilters";
import LandingSection from "../LandingSection/LandingSection";
import PhoneMockup from "../PhoneMockup/PhoneMockup";
import SectionTitle from "../SectionTitle/SectionTitle";
import { visuallyHidden } from "../../../../utils/visuallyHidden";

// El estado de la demostración es local: no es del servidor ni de la app.
const TagsDemo = () => {
  const [selection, setSelection] = useState<DemoSelection>(NO_DEMO_FILTERS);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // `false` hasta el primer cambio: así no se anuncia nada al cargar la página.
  const [hasChanged, setHasChanged] = useState(false);
  const shown = demoBooks.filter((book) =>
    matchesSelection(book, selection),
  ).length;

  const changeSelection = (next: DemoSelection) => {
    setSelection(next);
    setHasChanged(true);
  };

  return (
    <LandingSection note={tagsContent.note}>
      <Box
        sx={(theme) => ({
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) 292px",
          columnGap: "clamp(24px, 4vw, 48px)",
          rowGap: 5,
          alignItems: "start",
          [theme.breakpoints.down("md")]: {
            gridTemplateColumns: "minmax(0, 1fr)",
            "& > :last-child": { mx: "auto" },
          },
        })}
      >
        <Box>
          <SectionTitle>{tagsContent.title}</SectionTitle>
          {tagsContent.blocks.map((block) => (
            <Box key={block.title} sx={{ mb: 5, maxWidth: "33em" }}>
              <Typography
                variant="landingDisplay"
                component="h3"
                sx={{ mb: 1, fontSize: "1.375rem" }}
              >
                {block.title}
              </Typography>
              <Typography
                variant="landingText"
                component="p"
                sx={{ color: "text.secondary" }}
              >
                {block.text}
              </Typography>
            </Box>
          ))}
          {/* El recuento ya se ve en el móvil de ejemplo: esto es solo para
              quien usa un lector de pantalla. */}
          <Box component="p" aria-live="polite" sx={visuallyHidden}>
            {hasChanged
              ? `Mostrando ${describeSelection(selection)}: ${countBooks(shown)}.`
              : ""}
          </Box>
        </Box>
        <PhoneMockup
          books={demoBooks}
          selection={selection}
          isSheetOpen={isSheetOpen}
          onSelectionChange={changeSelection}
          onSheetOpenChange={setIsSheetOpen}
        />
      </Box>
    </LandingSection>
  );
};

export default TagsDemo;
