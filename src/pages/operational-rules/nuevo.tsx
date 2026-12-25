import { ReactElement } from "react";
import Layout from "@layout/index";
import { OperationalRuleFormPage } from "../../features/operational-rules/pages/OperationalRuleFormPage";

const New = () => <OperationalRuleFormPage id={null} />;

New.getLayout = (page: ReactElement) => <Layout>{page}</Layout>;

export default New;
