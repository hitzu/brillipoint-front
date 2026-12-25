import { ReactElement } from "react";
import Layout from "@layout/index";
import { PromotionFormPage } from "../../../features/quoter/pages/PromotionFormPage";

const New = () => <PromotionFormPage id={null} />;

New.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default New;
