import { ComponentType } from "react";
import { GallerySessionItem, SessionEventData, SessionPhoto } from "../../../interfaces/eventGallery";
import { SessionItem } from "../types/session";
import { GallerySource } from "../utils/sourceTracking";
import { EventPageTheme } from "../types/eventPageTheme";
import { SocialCtaViewModel } from "../theme/buildSocialCtaViewModel";
import { RewardPromoViewModel } from "../theme/buildRewardPromoViewModel";
import { ThemeDecorations, ThemeImages } from "../types/themeContract";

export interface SplashProps {
  honoreesNames?: string;
  date?: string;
  isReady?: boolean;
  stepLabel?: string;
  onComplete: () => void;
  duration?: number;
  /** Gate before starting the completion timer — splash waits while this is false. */
  canFinish?: boolean;
  theme?: EventPageTheme;
  /** Typed image slots (T5) — `background` and `cover` render on the splash screen. */
  images?: ThemeImages;
  /** Decoration toggles (T5) — gates the confetti shown while the splash is active. */
  decorations?: ThemeDecorations;
}

export interface CarouselProps {
  photos: SessionPhoto[];
  items?: SessionItem[];
  eventData: SessionEventData;
  eventToken?: string;
  sessionToken?: string;
  /** Shown in the header so a guest can quote it at the print booth; hidden when absent. */
  sessionNumber?: number | null;
  source?: GallerySource;
  theme?: EventPageTheme;
  socialCta?: SocialCtaViewModel | null;
  /** `undefined`/`null` hides the gift button and gift modal. */
  rewardPromo?: RewardPromoViewModel | null;
}

export interface OverviewProps {
  eventToken: string;
  sessions: GallerySessionItem[];
  eventData: SessionEventData | null;
  source: GallerySource;
  onSelectSession: (token: string) => void;
  onShare: () => void | Promise<void>;
  onViewAllPhotos?: () => void | Promise<void>;
  isViewAllPhotosLoading?: boolean;
  theme?: EventPageTheme;
  socialCta?: SocialCtaViewModel | null;
  hasMoreSessions?: boolean;
  isLoadingMoreSessions?: boolean;
  hasMoreSessionsError?: boolean;
  onLoadMoreSessions?: () => void | Promise<void>;
}

export interface ExperienceConfig {
  Splash: ComponentType<SplashProps>;
  Carousel: ComponentType<CarouselProps>;
  Overview: ComponentType<OverviewProps>;
}
