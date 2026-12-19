import { SessionResponse } from "../../../interfaces/eventGallery";
import { SessionItem, VideoPendingState } from "../types/session";

/** How often "Mis Fotos" asks the API for what arrived since the last look. */
export const LIVE_POLL_INTERVAL_MS = 4000;
/** Without anything new for this long, the page stops asking. */
export const LIVE_IDLE_LIMIT_MS = 5 * 60 * 1000;

/** Photos plus videos in a session response: it only ever grows. */
export const countArrivals = (session: SessionResponse | null | undefined) =>
  (Array.isArray(session?.photos) ? session.photos.length : 0) +
  (Array.isArray(session?.videos) ? session.videos.length : 0);

type PollClock = {
  now: number;
  /** When the page was opened (restarts on every reopen of the link). */
  openedAt: number;
  /** When the last photo or video arrived; `openedAt` if none has. */
  lastArrivalAt: number;
  expectsVideo: boolean;
  hasVideo: boolean;
};

/**
 * The video card gives up after the same limit, counted from opening the link,
 * so a late upload does not keep the page asking forever.
 */
export const resolveVideoPendingState = ({
  now,
  openedAt,
  expectsVideo,
  hasVideo,
}: Pick<PollClock, "now" | "openedAt" | "expectsVideo" | "hasVideo">): VideoPendingState | null => {
  if (!expectsVideo || hasVideo) return null;
  return now - openedAt >= LIVE_IDLE_LIMIT_MS ? "late" : "loading";
};

export const shouldKeepPolling = (clock: PollClock): boolean => {
  if (clock.now - clock.lastArrivalAt >= LIVE_IDLE_LIMIT_MS) return false;
  return resolveVideoPendingState(clock) !== "late";
};

/** Puts the video card where the video will land: after every photo. */
export const appendVideoPending = (
  items: SessionItem[],
  pendingState: VideoPendingState | null,
  alt: string,
): SessionItem[] => {
  if (!pendingState) return items;
  return [
    ...items,
    {
      type: "video-pending",
      src: "",
      originalSrc: "",
      alt,
      index: items.length,
      pendingState,
    },
  ];
};

const isVideoSlot = (item: SessionItem | undefined) =>
  item?.type === "video" || item?.type === "video-pending";

/** The slot the carousel opens on for `item=video`; `null` leaves it where it is. */
export const resolveVideoSlotIndex = (items: SessionItem[]): number | null => {
  const index = items.findIndex(isVideoSlot);
  return index === -1 ? null : index;
};

/**
 * What the guest is looking at must not move when something arrives. New photos
 * are appended before the video slot, so a guest sitting on the video card is
 * carried along with it; anyone else keeps their index.
 */
export const resolveActiveIndexAfterUpdate = (
  previousItems: SessionItem[],
  nextItems: SessionItem[],
  activeIndex: number,
): number => {
  if (previousItems[activeIndex]?.type !== "video-pending") return activeIndex;
  return resolveVideoSlotIndex(nextItems) ?? activeIndex;
};
