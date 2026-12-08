import React, { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { getEventGallerySessionPreview } from "../../../../api/services/partyPublicService";
import { GallerySessionItem } from "../../../../interfaces/eventGallery";
import styles from "@assets/css/fotobooth-overview.module.css";

export interface SessionPreviewLabels {
  previous: string;
  next: string;
  loading: string;
  retry: string;
  openSession: string;
  photoPosition: (current: number, total: number) => string;
}

interface SessionPreviewCardProps {
  session: GallerySessionItem;
  eventToken: string;
  active: boolean;
  labels: SessionPreviewLabels;
  onActivate: (sessionToken: string) => void;
  onSelect: (sessionToken: string) => void;
}

const SessionPreviewCard = ({
  session,
  eventToken,
  active,
  labels,
  onActivate,
  onSelect,
}: SessionPreviewCardProps) => {
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const requestedTokenRef = useRef<string | null>(null);
  const pendingDirectionRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressClickRef = useRef(false);

  const fetchPreview = useCallback(async () => {
    if (requestedTokenRef.current === session.sessionToken) return;
    requestedTokenRef.current = session.sessionToken;
    setIsLoading(true);
    setHasError(false);
    try {
      const response = await getEventGallerySessionPreview(session.sessionToken);
      const seenUrls = new Set([session.coverPhoto]);
      const orderedUrls = response.photos
        .slice()
        .sort((left, right) => left.position - right.position)
        .filter((photo) => photo.url !== session.coverPhoto)
        .map((photo) => photo.minimizedUrl)
        .filter(
          (url): url is string =>
            typeof url === "string" && url.length > 0 && !seenUrls.has(url),
        )
        .filter((url) => {
          if (seenUrls.has(url)) return false;
          seenUrls.add(url);
          return true;
        });
      setPhotoUrls([session.coverPhoto, ...orderedUrls]);
      const pendingDirection = pendingDirectionRef.current;
      setCurrentIndex(
        pendingDirection && orderedUrls.length > 0
          ? pendingDirection > 0 ? 1 : orderedUrls.length
          : 0,
      );
      pendingDirectionRef.current = null;
    } catch {
      requestedTokenRef.current = null;
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [session.sessionToken]);

  useEffect(() => {
    if (active) void fetchPreview();
  }, [active, fetchPreview]);

  const activate = (direction: number) => {
    if (session.photoCount <= 1) return;
    if (!active) {
      pendingDirectionRef.current = direction;
      onActivate(session.sessionToken);
      return;
    }
    if (photoUrls.length <= 1) return;
    setCurrentIndex((index) => (index + direction + photoUrls.length) % photoUrls.length);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    suppressClickRef.current = false;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    suppressClickRef.current = true;
    activate(deltaX < 0 ? 1 : -1);
  };

  const currentPhotoUrl = photoUrls[currentIndex];
  const currentUrl = active ? currentPhotoUrl || session.coverPhoto : session.coverPhoto;
  const nextUrl = photoUrls.length > 1 ? photoUrls[(currentIndex + 1) % photoUrls.length] : null;

  useEffect(() => {
    if (!active || !nextUrl || nextUrl === currentUrl || nextUrl === session.coverPhoto) return;
    const nextImage = new Image();
    nextImage.decoding = "async";
    nextImage.src = nextUrl;
  }, [active, currentUrl, nextUrl, session.coverPhoto]);

  return (
    <div
      className={styles.sessionPreviewCard}
      data-session-preview
      data-event-token={eventToken}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { pointerStartRef.current = null; }}
    >
      <button
        type="button"
        className={styles.sessionCard}
        aria-label={labels.openSession}
        onClick={() => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          onSelect(session.sessionToken);
        }}
      >
        {currentUrl ? (
          <img
            src={currentUrl}
            alt={active && photoUrls.length > 1 ? labels.photoPosition(currentIndex + 1, photoUrls.length) : ""}
            className={styles.sessionCover}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className={styles.sessionPlaceholder} />
        )}
        <div className={styles.collectionBadge} aria-hidden="true">
          <span>{session.photoCount}</span>
        </div>
        <div className={styles.sessionGradient} />
        {session.time && <div className={styles.sessionTime}>{session.time}</div>}
      </button>

      {session.photoCount > 1 && (
        <div className={styles.sessionPreviewControls}>
          <button
            type="button"
            className={styles.sessionPreviewControl}
            aria-label={labels.previous}
            onClick={() => activate(-1)}
          >
            ‹
          </button>
          <button
            type="button"
            className={styles.sessionPreviewControl}
            aria-label={labels.next}
            onClick={() => activate(1)}
          >
            ›
          </button>
        </div>
      )}

      {isLoading && <span className={styles.sessionPreviewStatus} role="status">{labels.loading}</span>}
      {active && hasError && (
        <button
          type="button"
          className={styles.sessionPreviewRetry}
          onClick={() => void fetchPreview()}
        >
          {labels.retry}
        </button>
      )}
    </div>
  );
};

export default SessionPreviewCard;
