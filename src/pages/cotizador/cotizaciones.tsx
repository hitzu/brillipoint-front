import { ReactElement } from "react";
import Layout from "@layout/index";
import { QuotesPage } from "../../features/quoter/pages/QuotesPage";

const Cotizaciones = () => <QuotesPage />;

Cotizaciones.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Cotizaciones;
