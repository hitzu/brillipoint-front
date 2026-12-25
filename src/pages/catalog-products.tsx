import { ReactElement } from "react";
import Layout from "@layout/index";
import { CatalogProductsPage } from "../features/catalog/pages/CatalogProductsPage";

const Catalog = () => <CatalogProductsPage />;

Catalog.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Catalog;
