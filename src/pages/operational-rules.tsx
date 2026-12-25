import { ReactElement } from "react";
import Layout from "@layout/index";
import { OperationalRulesPage } from "../features/operational-rules/pages/OperationalRulesPage";

const Page = () => <OperationalRulesPage />;

Page.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Page;
