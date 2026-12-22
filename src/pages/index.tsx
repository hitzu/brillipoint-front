import type { ReactElement } from "react";
import NonLayout from "@layout/NonLayout";
import { HomePage } from "../features/home/pages/HomePage";

const Home = () => <HomePage />;

Home.getLayout = (page: ReactElement) => <NonLayout>{page}</NonLayout>;

export default Home;
