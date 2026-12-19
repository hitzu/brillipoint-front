import { useEffect, useRef, useState } from "react";
import { SessionResponse } from "../../../interfaces/eventGallery";
import { getEventGallerySessionV2 } from "../../../api/services/partyPublicService";
import {
  LIVE_POLL_INTERVAL_MS,
  countArrivals,
  resolveVideoPendingState,
  shouldKeepPolling,
} from "../utils/liveSession";
import { VideoPendingState } from "../types/session";

type Params = {
  sessionToken: string;
  /** Turns on once the first load finished (with or without items). */
  enabled: boolean;
  /** The link asked for the video (`item=video`). */
  expectsVideo: boolean;
  /** How many photos and videos the page already shows. */
  knownCount: number;
  hasVideo: boolean;
  /** Called with the full session whenever it holds more than the page shows. */
  onSession: (session: SessionResponse) => void;
};

/**
 * Keeps asking the API for new photos and the video after the first load, so
 * "Mis Fotos" fills in by itself. It stops after 5 minutes without anything new
 * (each arrival restarts the count) and, for the video card, 5 minutes after
 * the link was opened. A failed request is skipped: the next tick tries again.
 */
export const useSessionLiveUpdates = ({
  sessionToken,
  enabled,
  expectsVideo,
  knownCount,
  hasVideo,
  onSession,
}: Params) => {
  const [isPolling, setIsPolling] = useState(false);
  const [videoPendingState, setVideoPendingState] =
    useState<VideoPendingState | null>(null);
  const latest = useRef({ knownCount, hasVideo, onSession });
  latest.current = { knownCount, hasVideo, onSession };

  useEffect(() => {
    if (!enabled || !sessionToken) return;

    const openedAt = Date.now();
    let lastArrivalAt = openedAt;
    let seenCount = latest.current.knownCount;
    let inFlight = false;
    let stopped = false;

    const clockAt = (now: number) => ({
      now,
      openedAt,
      lastArrivalAt,
      expectsVideo,
      hasVideo: latest.current.hasVideo,
    });

    setIsPolling(true);
    setVideoPendingState(resolveVideoPendingState(clockAt(openedAt)));

    const stop = () => {
      stopped = true;
      clearInterval(interval);
      setIsPolling(false);
    };

    const tick = async () => {
      const now = Date.now();
      setVideoPendingState(resolveVideoPendingState(clockAt(now)));
      if (!shouldKeepPolling(clockAt(now))) {
        stop();
        return;
      }
      if (inFlight || (typeof document !== "undefined" && document.hidden)) {
        return;
      }

      inFlight = true;
      try {
        const session = await getEventGallerySessionV2(sessionToken);
        if (stopped) return;
        const arrivals = countArrivals(session);
        if (arrivals > seenCount) {
          seenCount = arrivals;
          lastArrivalAt = Date.now();
          latest.current.onSession(session);
        }
      } catch {
        // The next tick tries again; the page keeps what it already shows.
      } finally {
        inFlight = false;
      }
    };

    const interval = setInterval(tick, LIVE_POLL_INTERVAL_MS);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, [enabled, sessionToken, expectsVideo]);

  // The card leaves as soon as the video is in the list, without waiting for a tick.
  return {
    isPolling,
    videoPendingState: hasVideo ? null : videoPendingState,
  };
};
