import NonLayout from "@layout/NonLayout";
import { useRouter } from "next/router";
import React, { ReactElement } from "react";
import InspirationPublicPage from "../../features/party/pages/InspirationPublicPage";
import { SharePreviewHead } from "../../features/share-preview/SharePreviewHead";
import { SHARE_PREVIEWS } from "../../features/share-preview/sharePreviews";

const InspirationTokenPage = () => {
  const router = useRouter();
  const rawToken = router.query.token;
  const eventToken = Array.isArray(rawToken) ? rawToken[0] : rawToken;

  return (
    <>
      <SharePreviewHead preview={SHARE_PREVIEWS.inspiration} />
      <InspirationPublicPage eventToken={eventToken} />
    </>
  );
};

InspirationTokenPage.getLayout = (page: ReactElement) => (
  <NonLayout>{page}</NonLayout>
);

export default InspirationTokenPage;
