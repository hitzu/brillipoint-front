/** `loading`: the clip is still on its way; `late`: it took too long, the same link will show it later. */
export type VideoPendingState = "loading" | "late";

export type SessionItem = {
  /** `video-pending` is the card that holds the video's place until it arrives: it has no media. */
  type: "photo" | "video" | "video-pending";
  /** Only on `video-pending`. */
  pendingState?: VideoPendingState;
  /** Display URL — coalesced (`minimizedUrl || url`). Never hides a photo. For a video, the .mp4. */
  src: string;
  /** Video only: the poster image shown before playback. */
  posterSrc?: string;
  /** Always the original, full-quality URL. Use for downloads/share/export. */
  originalSrc: string;
  alt: string;
  index: number;
  photoPosition?: number;
};

export type EffectName = "original" | "confetti" | "hearts";

export type ExportVariant = "original" | "polaroid";
