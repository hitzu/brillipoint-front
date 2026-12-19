import assert from "node:assert/strict";
import test from "node:test";
import { SessionResponse } from "../../../../interfaces/eventGallery";
import { SessionItem } from "../../types/session";
import {
  LIVE_IDLE_LIMIT_MS,
  appendVideoPending,
  countArrivals,
  resolveActiveIndexAfterUpdate,
  resolveVideoPendingState,
  resolveVideoSlotIndex,
  shouldKeepPolling,
} from "../liveSession";

const photo = (index: number): SessionItem => ({
  type: "photo",
  src: `p${index}`,
  originalSrc: `p${index}`,
  alt: "",
  index,
});
const video = (index: number): SessionItem => ({
  type: "video",
  src: "v",
  originalSrc: "v",
  alt: "",
  index,
});

const clock = (overrides: Partial<Parameters<typeof shouldKeepPolling>[0]> = {}) => ({
  now: 1_000,
  openedAt: 0,
  lastArrivalAt: 0,
  expectsVideo: false,
  hasVideo: false,
  ...overrides,
});

test("countArrivals adds photos and videos and tolerates a missing videos field", () => {
  const session = { photos: [{}, {}], videos: [{}] } as unknown as SessionResponse;
  assert.equal(countArrivals(session), 3);
  assert.equal(countArrivals({ photos: [{}] } as unknown as SessionResponse), 1);
  assert.equal(countArrivals(null), 0);
});

test("keeps polling until 5 minutes pass without anything new", () => {
  assert.equal(shouldKeepPolling(clock({ now: LIVE_IDLE_LIMIT_MS - 1 })), true);
  assert.equal(shouldKeepPolling(clock({ now: LIVE_IDLE_LIMIT_MS })), false);
});

test("an arrival restarts the count", () => {
  const lastArrivalAt = LIVE_IDLE_LIMIT_MS - 1000;
  assert.equal(
    shouldKeepPolling(clock({ now: LIVE_IDLE_LIMIT_MS + 60_000, lastArrivalAt })),
    true,
  );
});

test("the video card is loading, then late after 5 minutes from opening the link", () => {
  const base = { openedAt: 0, expectsVideo: true, hasVideo: false };
  assert.equal(resolveVideoPendingState({ ...base, now: 1000 }), "loading");
  assert.equal(resolveVideoPendingState({ ...base, now: LIVE_IDLE_LIMIT_MS }), "late");
});

test("no card without item=video or once the video is there", () => {
  assert.equal(
    resolveVideoPendingState({ now: 1000, openedAt: 0, expectsVideo: false, hasVideo: false }),
    null,
  );
  assert.equal(
    resolveVideoPendingState({ now: 1000, openedAt: 0, expectsVideo: true, hasVideo: true }),
    null,
  );
});

test("a late video card stops polling even if a photo just arrived", () => {
  assert.equal(
    shouldKeepPolling(
      clock({
        now: LIVE_IDLE_LIMIT_MS + 1,
        lastArrivalAt: LIVE_IDLE_LIMIT_MS,
        expectsVideo: true,
      }),
    ),
    false,
  );
});

test("appendVideoPending adds the card after the photos only when there is a state", () => {
  const items = [photo(0), photo(1)];
  assert.equal(appendVideoPending(items, null, "alt"), items);
  const withCard = appendVideoPending(items, "loading", "alt");
  assert.equal(withCard.length, 3);
  assert.equal(withCard[2].type, "video-pending");
  assert.equal(withCard[2].index, 2);
  assert.equal(withCard[2].pendingState, "loading");
});

test("resolveVideoSlotIndex finds the video or its card, null when neither", () => {
  assert.equal(resolveVideoSlotIndex([photo(0), video(1)]), 1);
  assert.equal(resolveVideoSlotIndex(appendVideoPending([photo(0)], "loading", "a")), 1);
  assert.equal(resolveVideoSlotIndex([photo(0)]), null);
});

test("a guest viewing a photo keeps their index when more arrive", () => {
  const before = appendVideoPending([photo(0)], "loading", "a");
  const after = appendVideoPending([photo(0), photo(1)], "loading", "a");
  assert.equal(resolveActiveIndexAfterUpdate(before, after, 0), 0);
});

test("a guest on the video card follows it when a photo arrives and when the video replaces it", () => {
  const before = appendVideoPending([photo(0)], "loading", "a");
  const withPhoto = appendVideoPending([photo(0), photo(1)], "loading", "a");
  assert.equal(resolveActiveIndexAfterUpdate(before, withPhoto, 1), 2);
  assert.equal(resolveActiveIndexAfterUpdate(withPhoto, [photo(0), photo(1), video(2)], 2), 2);
});
