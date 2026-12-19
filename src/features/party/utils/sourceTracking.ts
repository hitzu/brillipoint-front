import type { NextRouter } from "next/router";

export type GallerySource =
  | "qr_fiesta"
  | "qr_inspiracion"
  | "qr_session"
  | "qr_printed"
  | "fiesta_to_session"
  | "session_to_fiesta"
  | "admin_page"
  | "home_search"
  | "direct";

const KNOWN_SOURCES: ReadonlySet<GallerySource> = new Set<GallerySource>([
  "qr_fiesta",
  "qr_inspiracion",
  "qr_session",
  "qr_printed",
  "fiesta_to_session",
  "session_to_fiesta",
  "admin_page",
  "home_search",
  "direct",
]);

export const resolveGallerySource = (
  value?: string | string[],
): GallerySource => {
  const normalizedValue = Array.isArray(value) ? value[0] : value;

  if (normalizedValue && KNOWN_SOURCES.has(normalizedValue as GallerySource)) {
    return normalizedValue as GallerySource;
  }

  return "direct";
};

export const appendSourceToPath = (path: string, source: GallerySource) => {
  const [pathWithoutHash, hash = ""] = path.split("#");
  const [pathname, search = ""] = pathWithoutHash.split("?");
  const params = new URLSearchParams(search);

  params.set("source", source);

  const queryString = params.toString();
  return `${pathname}${queryString ? `?${queryString}` : ""}${hash ? `#${hash}` : ""}`;
};

const getSearchParamFromAsPath = (asPath: string | undefined, key: string) => {
  if (!asPath) return undefined;

  const [, searchWithHash = ""] = asPath.split("?");
  if (!searchWithHash) return undefined;

  const [search = ""] = searchWithHash.split("#");
  return new URLSearchParams(search).get(key) || undefined;
};

export const readSourceFromRouter = (
  router: Pick<NextRouter, "query"> & Partial<Pick<NextRouter, "asPath">>,
): GallerySource =>
  resolveGallerySource(
    router.query.source || getSearchParamFromAsPath(router.asPath, "source"),
  );

/** `item=video` in the link: the QR of the video screen asks to open on the video. */
export const readExpectsVideoFromRouter = (
  router: Pick<NextRouter, "query"> & Partial<Pick<NextRouter, "asPath">>,
): boolean => {
  const raw = router.query.item || getSearchParamFromAsPath(router.asPath, "item");
  return (Array.isArray(raw) ? raw[0] : raw) === "video";
};
