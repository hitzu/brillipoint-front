import { ReactElement } from "react";
import { useRouter } from "next/router";
import MisFotosPage from "../../features/party/pages/MisFotosPage";
import NonLayout from "@layout/NonLayout";
import { SharePreviewHead } from "../../features/share-preview/SharePreviewHead";
import { SHARE_PREVIEWS } from "../../features/share-preview/sharePreviews";

const MisFotosRoute = () => {
  const { sessionToken } = useRouter().query;
  return (
    <>
      <SharePreviewHead preview={SHARE_PREVIEWS.photos} />
      <MisFotosPage sessionToken={sessionToken as string} />
    </>
  );
};

MisFotosRoute.getLayout = (page: ReactElement) => (
  <NonLayout>{page}</NonLayout>
);

export default MisFotosRoute;
