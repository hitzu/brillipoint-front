import { ReactElement } from "react";
import { useRouter } from "next/router";
import Layout from "@layout/index";
import { ContractNotFound, ContractPage } from "../../features/contracts";

const ContractRoute = () => {
  const { isReady, query } = useRouter();
  if (!isReady) return null;

  const id = Number(query.id);
  if (!Number.isInteger(id) || id <= 0) return <ContractNotFound />;
  return <ContractPage key={id} contractId={id} />;
};

ContractRoute.getLayout = (page: ReactElement) => {
  return <Layout>{page}</Layout>;
};

export default ContractRoute;
