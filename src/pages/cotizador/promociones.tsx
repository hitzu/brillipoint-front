import { ReactElement } from "react";
import Layout from "@layout/index";
import { PromotionsPage } from "../../features/quoter/pages/PromotionsPage";

const Promociones = () => <PromotionsPage />;

Promociones.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Promociones;
