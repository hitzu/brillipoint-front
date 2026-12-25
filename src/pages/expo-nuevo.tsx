import type { ReactElement } from "react";
import NonLayout from "@layout/NonLayout";
import { ExpoSalePage } from "../features/expo-bebe/pages/ExpoSalePage";

const ExpoNuevo = () => <ExpoSalePage />;

ExpoNuevo.getLayout = (page: ReactElement) => <NonLayout>{page}</NonLayout>;

export default ExpoNuevo;
