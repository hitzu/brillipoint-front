import { ReactElement } from "react";
import Layout from "@layout/index";
import { CatalogServiceFormPage } from "../../features/catalog/pages/CatalogServiceFormPage";

const New = () => <CatalogServiceFormPage id={null} />;

New.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default New;
