import { ReactElement } from "react";
import { useRouter } from "next/router";
import Layout from "@layout/index";
import { CotizadorPage } from "../../features/quoter/pages/CotizadorPage";

const EditarCotizacion = () => {
  const { id } = useRouter().query;
  if (typeof id !== "string") return null;
  return <CotizadorPage key={id} quoteId={Number(id)} />;
};

EditarCotizacion.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default EditarCotizacion;
