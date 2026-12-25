import { ReactElement } from "react";
import { useRouter } from "next/router";
import Layout from "@layout/index";
import { PromotionFormPage } from "../../../features/quoter/pages/PromotionFormPage";

const Edit = () => {
  const { id } = useRouter().query;
  if (typeof id !== "string") return null;
  return <PromotionFormPage key={id} id={Number(id)} />;
};

Edit.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Edit;
