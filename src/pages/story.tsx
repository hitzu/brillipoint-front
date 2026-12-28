import type { ReactElement } from "react";
import NonLayout from "@layout/NonLayout";
import { StoryPage } from "../features/story/pages/StoryPage";
import { SharePreviewHead } from "../features/share-preview/SharePreviewHead";
import { SHARE_PREVIEWS } from "../features/share-preview/sharePreviews";

const Story = () => (
  <>
    <SharePreviewHead preview={SHARE_PREVIEWS.story} />
    <StoryPage />
  </>
);

Story.getLayout = (page: ReactElement) => <NonLayout>{page}</NonLayout>;

export default Story;
