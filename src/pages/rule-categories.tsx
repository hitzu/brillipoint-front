import { ReactElement } from "react";
import Layout from "@layout/index";
import { RuleCategoriesPage } from "../features/operational-rules/pages/RuleCategoriesPage";

const Page = () => <RuleCategoriesPage />;

Page.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Page;
