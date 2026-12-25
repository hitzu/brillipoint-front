import { ReactElement } from "react";
import { useRouter } from "next/router";
import Layout from "@layout/index";
import { OperationalRuleFormPage } from "../../features/operational-rules/pages/OperationalRuleFormPage";

const Edit = () => {
  const { id } = useRouter().query;
  if (typeof id !== "string") return null;
  return <OperationalRuleFormPage key={id} id={Number(id)} />;
};

Edit.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Edit;
