import { ReactElement } from "react";
import Layout from "@layout/index";
import { RuleGroupsPage } from "../features/operational-rules/pages/RuleGroupsPage";

const Page = () => <RuleGroupsPage />;

Page.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default Page;
