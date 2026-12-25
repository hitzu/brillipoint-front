import { ReactElement } from "react";
import Layout from "@layout/index";
import { RuleGroupFormPage } from "../../features/operational-rules/pages/RuleGroupFormPage";

const New = () => <RuleGroupFormPage id={null} />;

New.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default New;
