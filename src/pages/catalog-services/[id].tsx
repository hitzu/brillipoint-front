import { ReactElement } from "react";
import { useRouter } from "next/router";
import Layout from "@layout/index";
import { CatalogServiceFormPage } from "../../features/catalog/pages/CatalogServiceFormPage";

const Edit = () => {
  const { id } = useRouter().query;
  if (typeof id !== "string") return null;
  return <CatalogServiceFormPage key={id} id={Number(id)} />;
};

Edit.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Edit;
