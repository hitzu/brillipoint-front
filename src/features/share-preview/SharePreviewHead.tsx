import Head from "next/head";
import { SHARE_IMAGE_HEIGHT, SHARE_IMAGE_WIDTH, type SharePreview } from "./sharePreviews";

/**
 * Tags that WhatsApp and other apps read to draw a link's card. Render it in
 * the route file, outside any loading or error branch: crawlers only see the
 * server HTML. The browser tab `<title>` stays with each page.
 */
export const SharePreviewHead = ({ preview }: { preview: SharePreview }) => (
  <Head>
    <meta name="description" content={preview.description} />
    <meta key="og:type" property="og:type" content="website" />
    <meta key="og:site_name" property="og:site_name" content="Brillipoint" />
    <meta key="og:title" property="og:title" content={preview.title} />
    <meta key="og:description" property="og:description" content={preview.description} />
    <meta key="og:image" property="og:image" content={preview.imageUrl} />
    <meta key="og:image:width" property="og:image:width" content={String(SHARE_IMAGE_WIDTH)} />
    <meta key="og:image:height" property="og:image:height" content={String(SHARE_IMAGE_HEIGHT)} />
    <meta name="twitter:card" content="summary_large_image" />
  </Head>
);
