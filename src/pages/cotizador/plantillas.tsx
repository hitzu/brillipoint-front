import { ReactElement } from "react";
import Layout from "@layout/index";
import { TemplatesPage } from "../../features/quoter/pages/TemplatesPage";

const Plantillas = () => <TemplatesPage />;

Plantillas.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Plantillas;
