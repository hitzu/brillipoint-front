import { ReactElement } from "react";
import Layout from "@layout/index";
import { CatalogProductFormPage } from "../../features/catalog/pages/CatalogProductFormPage";

const New = () => <CatalogProductFormPage id={null} />;

New.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default New;
