import { ReactElement } from "react";
import { useRouter } from "next/router";
import Layout from "@layout/index";
import { CotizadorPage } from "../features/quoter/pages/CotizadorPage";

const Cotizador = () => {
  const router = useRouter();
  return (
    <CotizadorPage
      onCreated={(id) => void router.replace(`/cotizador/${id}`)}
    />
  );
};

Cotizador.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Cotizador;
