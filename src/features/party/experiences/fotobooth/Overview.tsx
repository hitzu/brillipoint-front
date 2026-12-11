import React, { useEffect, useRef, useState } from "react";
import styles from "@assets/css/fotobooth-overview.module.css";
import { SocialCta, SocialPlatform } from "../../components/SocialCta";
import {
  GallerySessionItem,
  SessionEventData,
} from "../../../../interfaces/eventGallery";
import { OverviewProps } from "../types";
import { buildThemeVars } from "../../utils/themeVars";
import LanguageToggle from "../../components/LanguageToggle";
import { useT } from "../../i18n/LocaleProvider";
import { formatOverviewDate } from "../../utils/formatOverviewDate";
import { AnalyticsAction } from "../../../../interfaces";
import { trackEvent } from "../../../../api/services/eventAnalyticsService";
import SessionPreviewCard from "./SessionPreviewCard";
import { fitEventHeading } from "../../utils/fitEventHeading";

// ─── Icons (solo los que usa Overview directamente) ──────────────────────────

const IconShare = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
);

const IconChevronDown = () => (
  <svg
    width="40"
    height="40"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const IconCamera = () => (
  <svg
    width="32"
    height="32"
    viewBox="0 0 24 24"
    fill="none"
    stroke="var(--ep-primary-btn-bg, rgba(17,24,39,0.3))"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

const IconCheck = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#22c55e"
    strokeWidth="3"
  >
    <polyline points="20,6 9,17 4,12" />
  </svg>
);

// ─── Mirror ornament (empty state asset) ──────────────────────────────────────

const MirrorOrnament = () => (
  <div className={styles.mirrorFrame}>
    <div className={styles.mirrorOval}>
      <div className={styles.mirrorShine} />
    </div>
    <span className={styles.mirrorSparkle} style={{ top: 8, left: 10 }}>
      ✦
    </span>
    <span
      className={styles.mirrorSparkle}
      style={{ top: 8, right: 10, animationDelay: "0.6s" }}
    >
      ✦
    </span>
    <span
      className={styles.mirrorSparkle}
      style={{ bottom: 18, left: 6, animationDelay: "1.1s" }}
    >
      ✦
    </span>
    <span
      className={styles.mirrorSparkle}
      style={{ bottom: 18, right: 6, animationDelay: "0.3s" }}
    >
      ✦
    </span>
    <div className={styles.mirrorCam}>
      <IconCamera />
    </div>
    <div className={styles.mirrorBase} />
    <div className={styles.mirrorStand} />
  </div>
);

// ─── Helpers ─────────────────────────────────────────────────────────────────

const getAlbumPhrase = (eventData: SessionEventData | null) =>
  eventData?.albumPhrase || eventData?.albumPhase || "";

// ─── Overview ─────────────────────────────────────────────────────────────────

const FotoBoothOverview = ({
  eventToken,
  sessions,
  eventData,
  source,
  onSelectSession,
  onShare,
  onViewAllPhotos,
  isViewAllPhotosLoading = false,
  theme,
  socialCta,
  hasMoreSessions = false,
  isLoadingMoreSessions = false,
  hasMoreSessionsError = false,
  onLoadMoreSessions,
}: OverviewProps) => {
  const { locale, t } = useT();
  const isEmpty = sessions.length === 0;
  const coverUrls = sessions
    .map((s) => s.coverPhoto)
    .filter(Boolean) as string[];
  const heroCoverUrls = coverUrls.slice(0, 10);
  const slideCount = Math.max(heroCoverUrls.length, 1);

  const [activeSlide, setActiveSlide] = useState(0);
  const [activeSessionToken, setActiveSessionToken] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    const heading = headingRef.current;
    if (!heading) return;
    const fit = () => fitEventHeading(heading);
    fit();

    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    if (heading.parentElement) observer?.observe(heading.parentElement);
    window.addEventListener("resize", fit);
    document.fonts?.addEventListener("loadingdone", fit);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", fit);
      document.fonts?.removeEventListener("loadingdone", fit);
      heading.style.removeProperty("font-size");
    };
  }, [isEmpty, eventData?.honoreesNames, locale, theme]);

  useEffect(() => {
    if (heroCoverUrls.length <= 1) return;
    const interval = setInterval(
      () => setActiveSlide((s) => (s + 1) % slideCount),
      3200,
    );
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slideCount]);

  useEffect(() => {
    if (
      activeSessionToken &&
      !sessions.some((session) => session.sessionToken === activeSessionToken)
    ) {
      setActiveSessionToken(null);
    }
  }, [activeSessionToken, sessions]);

  useEffect(() => {
    if (
      !hasMoreSessions ||
      isLoadingMoreSessions ||
      hasMoreSessionsError ||
      !onLoadMoreSessions ||
      !loadMoreSentinelRef.current ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void onLoadMoreSessions();
        }
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(loadMoreSentinelRef.current);
    return () => observer.disconnect();
  }, [
    hasMoreSessions,
    hasMoreSessionsError,
    isLoadingMoreSessions,
    onLoadMoreSessions,
  ]);

  const handleShare = async () => {
    await onShare();
    trackEvent(AnalyticsAction.SHARE_CONFIRM_EXECUTED, eventToken, {
      metadata: {
        source,
        surface: "gallery_overview",
      },
    });
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  const handleVerFotos = () => {
    trackEvent(AnalyticsAction.GALLERY_CTA_CLICKED, eventToken, {
      metadata: {
        source,
        surface: "gallery_overview",
      },
    });
    document.getElementById("sesiones")?.scrollIntoView({ behavior: "smooth" });
  };

  const dateLabel = formatOverviewDate(locale, eventData?.date);
  const albumPhrase = getAlbumPhrase(eventData);
  const honoreeNames = eventData?.honoreesNames;
  const hasHonoreeNames = Boolean(honoreeNames);
  const heading = honoreeNames || t("overview.welcome");

  const handleSessionClick = (
    session: GallerySessionItem,
    sessionIndex: number,
  ) => {
    trackEvent(AnalyticsAction.GALLERY_SESSION_CLICK, eventToken, {
      sessionId: session.sessionToken,
      metadata: {
        source,
        sessionIndex,
        photoCount: session.photoCount,
      },
    });
    onSelectSession(session.sessionToken);
  };

  const handleGalleryWaClick = () => {
    trackEvent(AnalyticsAction.CTA_WA_GALLERY, eventToken, {
      metadata: {
        source,
        surface: "gallery_overview",
      },
    });
  };

  const handleGallerySocialClick = (platform: SocialPlatform) => {
    trackEvent(AnalyticsAction.FIESTA_SOCIAL_CLICKED, eventToken, {
      surface: "fiesta_page",
      metadata: {
        source,
        platform,
      },
    });
  };

  const socialCtaBlock = (
    <SocialCta
      viewModel={socialCta ?? null}
      variant="page"
      onPrimaryActionClick={handleGalleryWaClick}
      onSocialClick={handleGallerySocialClick}
    />
  );

  return (
    <div className={styles.page} style={theme ? buildThemeVars(theme) : undefined}>
      <LanguageToggle variant="floating" />
      {!isEmpty && (
        <section className={styles.mirrorHero}>
          {heroCoverUrls.length > 0 ? (
            heroCoverUrls.map((url, i) => (
              <div
                key={i}
                className={styles.mirrorSlide}
                style={{ opacity: i === activeSlide ? 1 : 0 }}
              >
                <img src={url} alt="" className={styles.mirrorHeroImg} />
              </div>
            ))
          ) : (
            <div className={styles.mirrorSlide} style={{ opacity: 1 }}>
              <div className={styles.carouselPlaceholder} />
            </div>
          )}
          <div className={styles.mirrorScrim} />
          <div className={styles.mirrorHeroContent}>
            {albumPhrase && (
              <p className={styles.mirrorPhrase}>{albumPhrase}</p>
            )}
            <h1
              ref={headingRef}
              className={
                hasHonoreeNames
                  ? styles.mirrorName
                  : `${styles.mirrorName} ${styles.mirrorWelcome}`
              }
            >
              {heading}
            </h1>
            {dateLabel && <p className={styles.mirrorDate}>{dateLabel}</p>}
          </div>
          <button
            type="button"
            className={styles.mirrorScrollHint}
            onClick={handleVerFotos}
            aria-label={t("overview.scrollHint")}
          >
            <IconChevronDown />
          </button>
        </section>
      )}

      {/* Body: empty state or sessions grid */}
      <div className={styles.pageBody} id="sesiones">
        {!isEmpty && <div className={styles.sectionDivider} />}

        {isEmpty ? (
          <div className={styles.emptyState}>
            <MirrorOrnament />
            {/* <p className={styles.emptyTitle}>¡La noche apenas empieza!</p> */}
            <div className={styles.emptyEventInfo}>
              {albumPhrase && (
                <p className={styles.emptyTitle}>{albumPhrase}</p>
              )}
              <h1
                ref={headingRef}
                className={
                  hasHonoreeNames
                    ? styles.emptyEventName
                    : `${styles.emptyEventName} ${styles.emptyEventWelcome}`
                }
              >
                {heading}
              </h1>
              {dateLabel && (
                <p className={styles.emptyEventDate}>{dateLabel}</p>
              )}
            </div>
            <p className={styles.emptySub}>{t("overview.emptySubtitle")}</p>
            <div className={styles.emptyDots}>
              <div className={styles.emptyDot} />
              <div className={styles.emptyDot} />
              <div className={styles.emptyDot} />
            </div>
          </div>
        ) : (
          <>
            {socialCtaBlock}

            {onViewAllPhotos && (
              <button
                type="button"
                className={styles.viewAllBtn}
                onClick={onViewAllPhotos}
                disabled={isViewAllPhotosLoading}
                aria-busy={isViewAllPhotosLoading}
              >
                {isViewAllPhotosLoading
                  ? t("overview.loadingPhotos")
                  : t("overview.viewAllPhotos")}
              </button>
            )}
            <div className={styles.sessionsGrid}>
              {sessions.map((session, sessionIndex) => (
                <SessionPreviewCard
                  key={`${eventToken}:${session.sessionToken}`}
                  session={session}
                  eventToken={eventToken}
                  active={activeSessionToken === session.sessionToken}
                  labels={{
                    previous: t("overview.previousSessionPhoto"),
                    next: t("overview.nextSessionPhoto"),
                    loading: t("overview.loadingPhotos"),
                    retry: t("overview.retrySessions"),
                    openSession: t("overview.openSession"),
                    photoPosition: (current, total) =>
                      t("overview.sessionPhotoPosition", { current, total }),
                  }}
                  onActivate={setActiveSessionToken}
                  onSelect={() => handleSessionClick(session, sessionIndex)}
                />
              ))}
            </div>
            {hasMoreSessions && (
              <div className={styles.sessionsPagination}>
                <div
                  ref={loadMoreSentinelRef}
                  className={styles.sessionsPaginationSentinel}
                  aria-hidden="true"
                />
                {hasMoreSessionsError && (
                  <p className={styles.sessionsPaginationError} role="alert">
                    {t("overview.sessionsLoadError")}
                  </p>
                )}
                {isLoadingMoreSessions && (
                  <p className={styles.sessionsPaginationStatus} role="status">
                    {t("overview.loadingSessions")}
                  </p>
                )}
                <button
                  type="button"
                  className={styles.sessionsPaginationButton}
                  onClick={() => void onLoadMoreSessions?.()}
                  disabled={isLoadingMoreSessions}
                  aria-busy={isLoadingMoreSessions}
                >
                  {hasMoreSessionsError
                    ? t("overview.retrySessions")
                    : t("overview.loadMoreSessions")}
                </button>
              </div>
            )}
          </>
        )}

        {isEmpty && (
          <div className={styles.emptyActions}>
            <button className={styles.btnSecondary} onClick={handleShare}>
              <IconShare />
              {t("overview.shareLink")}
            </button>
            <div
              className={`${styles.shareToast} ${showToast ? styles.shareToastVisible : ""}`}
            >
              <IconCheck />
              {t("overview.linkCopied")}
            </div>
          </div>
        )}

        {isEmpty && socialCtaBlock}
      </div>
    </div>
  );
};

export default FotoBoothOverview;
