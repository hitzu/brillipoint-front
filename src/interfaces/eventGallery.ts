import { EventThemes } from "./eventThemes";
import type { EventGalleryVisibility } from "./events";

export const EVENT_ACCESS_STATUS = {
  ACTIVE: "active",
  COMPLETE: "complete",
  FINISHED: "finished",
  FINALIZED: "finalized",
} as const;

export type GalleryStatus =
  | typeof EVENT_ACCESS_STATUS.ACTIVE
  | typeof EVENT_ACCESS_STATUS.FINISHED
  | typeof EVENT_ACCESS_STATUS.FINALIZED;

export type SessionStatus = GalleryStatus | typeof EVENT_ACCESS_STATUS.COMPLETE;

export interface SessionPhoto {
  url: string;
  minimizedUrl?: string | null;
  position: number;
}

export interface SessionVideo {
  url: string;
  posterUrl: string;
  durationMs: number | null;
}

export interface SessionEventTheme extends EventThemes {
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export interface SessionEventData {
  honoreesNames: string;
  date: string;
  albumPhrase?: string;
  albumPhase?: string;
  eventToken?: string;
  eventType?: string;
  eventTheme?: SessionEventTheme;
  status?: GalleryStatus;
  /** Sent by GET /sessions/:sessionToken only; absent means "private". */
  galleryVisibility?: EventGalleryVisibility;
}

export interface SessionResponse {
  sessionToken: string;
  status: SessionStatus;
  /** Per-event number the photobooth assigned; null/absent for sessions created before it existed. */
  sessionNumber?: number | null;
  photos: SessionPhoto[];
  /** Present only when the session has a video; its absence means "no trace of video". */
  videos?: SessionVideo[];
  event: SessionEventData;
}

export interface GallerySessionItem {
  sessionToken: string;
  coverPhoto: string;
  photoCount: number;
  /** Optional API field; the gallery cover is always a photo, so the overview ignores it. */
  videos?: SessionVideo[];
  time?: string;
}

export interface GalleryResponse {
  event: SessionEventData;
  sessions: GallerySessionItem[];
  hasMore?: boolean;
  nextCursor?: string | null;
}

export interface SessionPreviewResponse {
  photos: SessionPhoto[];
}
