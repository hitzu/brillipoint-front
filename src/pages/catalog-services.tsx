import { ReactElement } from "react";
import Layout from "@layout/index";
import { CatalogServicesPage } from "../features/catalog/pages/CatalogServicesPage";

const Catalog = () => <CatalogServicesPage />;

Catalog.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Catalog;
