import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import QuoteCard from "../../../quotes/components/QuoteCard/QuoteCard";
import { useGetQuotesQuery } from "../../../quotes/quotesApi";

// La última cita guardada. Sin citas, o mientras no llegan, no ocupa sitio.
const LatestQuote = () => {
  const { data } = useGetQuotesQuery();
  const quote = data?.items[0];

  if (!quote) {
    return null;
  }

  return (
    <Box component="section" aria-labelledby="latest-quote-title">
      <Typography
        id="latest-quote-title"
        component="h2"
        color="text.secondary"
        sx={{ px: 4, mb: 2, fontSize: "0.875rem", fontWeight: 500 }}
      >
        Tu última cita
      </Typography>
      {/* La tarjeta ocupa el 100 % de su contenedor: este le da solo el alto de
          la cita, para que no se salga y pise lo de debajo. */}
      <Box>
        <QuoteCard quote={quote} hideMenu />
      </Box>
    </Box>
  );
};

export default LatestQuote;
