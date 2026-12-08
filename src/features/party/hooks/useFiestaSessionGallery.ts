import { useCallback, useRef, useState } from "react";
import { getEventGalleryV2 } from "../../../api/services/partyPublicService";
import { GalleryResponse } from "../../../interfaces/eventGallery";

const SESSION_PAGE_SIZE = 16;

interface UseFiestaSessionGalleryOptions {
  pageToken: string | null;
  hasMore: boolean;
  nextCursor?: string | null;
  existingSessionTokens: string[];
  onPage: (page: GalleryResponse) => void;
}

export const useFiestaSessionGallery = (
  eventToken: string,
  options: UseFiestaSessionGalleryOptions,
) => {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const tokenRef = useRef(eventToken);
  tokenRef.current = eventToken;
  const generationRef = useRef(0);
  const cursorStateRef = useRef({
    eventToken,
    pageToken: options.pageToken,
    nextCursor: options.pageToken === eventToken ? options.nextCursor ?? null : null,
    hasMore: options.pageToken === eventToken && options.hasMore,
  });
  const inFlightRef = useRef<{
    token: string;
    promise: Promise<void>;
  } | null>(null);
  const [loadingToken, setLoadingToken] = useState<string | null>(null);
  const [errorToken, setErrorToken] = useState<string | null>(null);

  if (cursorStateRef.current.eventToken !== eventToken) {
    generationRef.current += 1;
    inFlightRef.current = null;
    cursorStateRef.current = {
      eventToken,
      pageToken: options.pageToken,
      nextCursor: options.pageToken === eventToken ? options.nextCursor ?? null : null,
      hasMore: options.pageToken === eventToken && options.hasMore,
    };
  } else if (cursorStateRef.current.pageToken !== options.pageToken) {
    cursorStateRef.current = {
      eventToken,
      pageToken: options.pageToken,
      nextCursor: options.pageToken === eventToken ? options.nextCursor ?? null : null,
      hasMore: options.pageToken === eventToken && options.hasMore,
    };
  }

  const loadMore = useCallback((): Promise<void> => {
    const token = eventToken;
    const cursorState = cursorStateRef.current;
    if (
      tokenRef.current !== token ||
      optionsRef.current.pageToken !== token ||
      cursorState.eventToken !== token ||
      cursorState.pageToken !== token
    ) return Promise.resolve();

    const request = inFlightRef.current;
    if (request?.token === token) return request.promise;
    if (!cursorState.hasMore || !cursorState.nextCursor) return Promise.resolve();

    const cursor = cursorState.nextCursor;
    const generation = generationRef.current;
    setLoadingToken(token);
    setErrorToken(null);

    const promise = getEventGalleryV2(token, {
      limit: SESSION_PAGE_SIZE,
      cursor,
    })
      .then((page) => {
        if (tokenRef.current !== token || generationRef.current !== generation) {
          return;
        }

        const seen = new Set(optionsRef.current.existingSessionTokens);
        const sessions = page.sessions.filter((session) => {
          if (seen.has(session.sessionToken)) return false;
          seen.add(session.sessionToken);
          return true;
        });
        optionsRef.current.onPage({ ...page, sessions });
        cursorStateRef.current = {
          eventToken: token,
          pageToken: token,
          nextCursor: page.nextCursor ?? null,
          hasMore: Boolean(page.hasMore && page.nextCursor),
        };
      })
      .catch(() => {
        if (tokenRef.current === token && generationRef.current === generation) {
          setErrorToken(token);
        }
      })
      .finally(() => {
        if (inFlightRef.current?.promise === promise) {
          inFlightRef.current = null;
        }
        if (tokenRef.current === token && generationRef.current === generation) {
          setLoadingToken((current) => current === token ? null : current);
        }
      });

    inFlightRef.current = { token, promise };
    return promise;
  }, [eventToken]);

  const pageIsReady =
    options.pageToken === eventToken &&
    cursorStateRef.current.eventToken === eventToken &&
    cursorStateRef.current.pageToken === eventToken;

  return {
    hasMore: pageIsReady && cursorStateRef.current.hasMore && Boolean(cursorStateRef.current.nextCursor),
    nextCursor: pageIsReady ? cursorStateRef.current.nextCursor : null,
    isLoadingMore: loadingToken === eventToken,
    error: errorToken === eventToken,
    loadMore,
  };
};
