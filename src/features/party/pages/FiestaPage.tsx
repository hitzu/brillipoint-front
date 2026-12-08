import React, { useEffect, useRef, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { getExperience } from "../experiences";
import {
  GallerySessionItem,
  SessionEventData,
} from "../../../interfaces/eventGallery";
import { AnalyticsAction, EventPhoto } from "../../../interfaces";
import { trackEvent } from "../../../api/services/eventAnalyticsService";
import {
  buildDownloadFilename,
  downloadPhoto,
  sharePhoto,
  shareUrl,
} from "../utils/mediaActions";
import styles from "@assets/css/fotobooth-overview.module.css";
import {
  getEventGalleryV2,
  getPublicPhotosByEventToken,
} from "../../../api/services/partyPublicService";
import { formatSplashDate } from "../utils/formatSplashDate";
import { maskHiddenEventIdentity } from "../utils/maskHiddenEventIdentity";
import { isExpiredEventStatus } from "../utils/eventStatus";
import { preloadImages } from "../utils/preloadImages";
import { buildThemeVars } from "../utils/themeVars";
import { useEventTheme } from "../hooks/useEventTheme";
import { useFiestaSessionGallery } from "../hooks/useFiestaSessionGallery";
import { isFreshThemeCacheEnabled } from "../utils/freshThemeCache";
import { useSocialCtaViewModel } from "../hooks/useSocialCtaViewModel";
import { useRewardPromoViewModel } from "../hooks/useRewardPromoViewModel";
import {
  appendSourceToPath,
  readSourceFromRouter,
} from "../utils/sourceTracking";
import PhotoViewerLightbox from "../components/PhotoViewerLightbox";
import { EventExpiredPage } from "./EventExpiredPage";
import { useT, withLocaleProvider } from "../i18n/LocaleProvider";
import type { TranslationKey } from "../i18n/types";

const SPLASH_DURATION_MS = 3200;
const CRITICAL_COVER_COUNT = 10;

const getQueryValue = (value?: string | string[]) =>
  Array.isArray(value) ? value[0] : value;

const isRoutePlaceholder = (value: string) =>
  value.startsWith("[") && value.endsWith("]");

const getFiestaTokenFromPath = (asPath: string) => {
  const [pathname = ""] = asPath.split("?");
  const segments = pathname.split("/").filter(Boolean);
  const fiestaIndex = segments.findIndex((segment) => segment === "fiesta");

  if (fiestaIndex === -1) return undefined;

  const token = segments[fiestaIndex + 1];
  if (!token || isRoutePlaceholder(token)) return undefined;

  return decodeURIComponent(token);
};

// ─── Page ────────────────────────────────────────────────────────────────────

function FiestaPage({ eventToken }: { eventToken?: string }) {
  const { locale, t } = useT();
  const router = useRouter();

  const [showSplash, setShowSplash] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<GallerySessionItem[]>([]);
  const [galleryPage, setGalleryPage] = useState<{
    pageToken: string | null;
    nextCursor: string | null;
    hasMore: boolean;
  }>({ pageToken: null, nextCursor: null, hasMore: false });
  const [eventData, setEventData] = useState<SessionEventData | null>(null);
  const [isEmpty, setIsEmpty] = useState(false);
  const [error, setError] = useState(false);
  const [isExpired, setIsExpired] = useState(false);
  const [splashStep, setSplashStep] = useState<TranslationKey>(
    "fiesta.splash.preparing",
  );
  const [allPhotos, setAllPhotos] = useState<EventPhoto[]>([]);
  const [allPhotosLoading, setAllPhotosLoading] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const hasTrackedGalleryOpened = useRef(false);
  const galleryRequestId = useRef(0);
  const source = readSourceFromRouter(router);
  const resolvedEventToken =
    eventToken ||
    getQueryValue(router.query.eventToken) ||
    getFiestaTokenFromPath(router.asPath);
  const galleryTokenRef = useRef<string | undefined>(resolvedEventToken);
  galleryTokenRef.current = resolvedEventToken;
  const freshTheme = isFreshThemeCacheEnabled(
    router.isReady,
    router.query.cache,
  );

  const sessionGallery = useFiestaSessionGallery(resolvedEventToken || "", {
    pageToken: galleryPage.pageToken,
    hasMore: galleryPage.hasMore,
    nextCursor: galleryPage.nextCursor,
    existingSessionTokens: sessions.map((session) => session.sessionToken),
    onPage: (page) => {
      setSessions((current) => {
        const seen = new Set(current.map((session) => session.sessionToken));
        return current.concat(
          page.sessions.filter((session) => {
            if (seen.has(session.sessionToken)) return false;
            seen.add(session.sessionToken);
            return true;
          }),
        );
      });
      if (page.sessions.length > 0) setIsEmpty(false);
    },
  });

  const preloadGalleryCovers = async (
    gallerySessions: GallerySessionItem[],
  ) => {
    const coverUrls = gallerySessions
      .map((session) => session.coverPhoto)
      .filter(Boolean);
    const criticalCoverUrls = coverUrls.slice(0, CRITICAL_COVER_COUNT);

    if (criticalCoverUrls.length > 0) {
      setSplashStep("fiesta.splash.revealing");
      await preloadImages(criticalCoverUrls);
    }
  };

  const fetchGallery = async () => {
    if (!resolvedEventToken) return;
    const requestId = ++galleryRequestId.current;
    const requestToken = resolvedEventToken;

    try {
      setSplashStep("fiesta.splash.findingPhotos");
      const data = await getEventGalleryV2(resolvedEventToken, { limit: 16 });
      if (
        requestId !== galleryRequestId.current ||
        galleryTokenRef.current !== requestToken
      ) return;
      setEventData(maskHiddenEventIdentity(data.event));

      if (isExpiredEventStatus(data.event.status)) {
        setSessions([]);
        setGalleryPage({ pageToken: requestToken, nextCursor: null, hasMore: false });
        setIsEmpty(false);
        setIsExpired(true);
        setError(false);
        setLoading(false);
        return;
      }

      setIsExpired(false);
      setSessions(data.sessions);
      setIsEmpty(data.sessions.length === 0);
      setGalleryPage({
        pageToken: requestToken,
        nextCursor: data.nextCursor ?? null,
        hasMore: Boolean(data.hasMore && data.nextCursor),
      });
      setError(false);

      setSplashStep("fiesta.splash.arranging");
      await preloadGalleryCovers(data.sessions);
      if (
        requestId === galleryRequestId.current &&
        galleryTokenRef.current === requestToken
      ) setLoading(false);
    } catch {
      if (
        requestId === galleryRequestId.current &&
        galleryTokenRef.current === requestToken
      ) {
        setError(true);
        setLoading(false);
      }
    }
  };

  // Theme travels in its own request, separate from the gallery (different
  // cache lifecycle — the gallery keeps loading in the background after the
  // splash ends, the splash only waits on the theme).
  const { eventTheme, pageTheme, status: themeStatus } =
    useEventTheme(router.isReady ? resolvedEventToken : undefined, freshTheme);
  const themeReady = themeStatus !== "default";
  const socialCta = useSocialCtaViewModel(eventTheme);
  const rewardPromo = useRewardPromoViewModel(eventTheme);

  useEffect(() => {
    if (!resolvedEventToken) return;
    fetchGallery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedEventToken]);

  // Polling cuando no hay sesiones aún
  useEffect(() => {
    if (!isEmpty) return;
    const interval = setInterval(fetchGallery, 4000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEmpty]);

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    await shareUrl(
      url,
      eventData?.honoreesNames || t("fiesta.fallbackEventName"),
    );
  };

  const handleViewAllPhotos = async () => {
    if (!eventData?.eventToken || allPhotosLoading) return;

    trackEvent(
      AnalyticsAction.ALL_PHOTOS_GALLERY_GRID_OPENED,
      eventData.eventToken,
      {
        metadata: {
          source,
          surface: "gallery_overview",
        },
      },
    );

    if (allPhotos.length > 0) {
      setViewerIndex(0);
      return;
    }

    try {
      setAllPhotosLoading(true);
      const photos = await getPublicPhotosByEventToken(eventData.eventToken);
      const ordered = [...photos].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      setAllPhotos(ordered);
      if (ordered.length > 0) {
        setViewerIndex(0);
      }
    } catch {
      // swallow; lightbox simply won't open
    } finally {
      setAllPhotosLoading(false);
    }
  };

  const handleDownloadPhoto = async (photo: EventPhoto) => {
    const photoIndex = Math.max(
      0,
      allPhotos.findIndex((item) => item.id === photo.id),
    );
    const title = eventData?.honoreesNames || "Brillipoint";
    try {
      await downloadPhoto(
        photo.publicUrl,
        buildDownloadFilename(title, photoIndex),
      );
      if (eventData?.eventToken) {
        trackEvent(AnalyticsAction.FIESTA_PHOTO_DOWNLOADED, eventData.eventToken, {
          surface: "fiesta_page",
          metadata: {
            source,
            itemIndex: photoIndex,
          },
        });
      }
    } catch {
      // noop
    }
  };

  const handleSharePhoto = async (photo: EventPhoto) => {
    const title = eventData?.honoreesNames || "Brillipoint";
    await sharePhoto(
      photo.publicUrl,
      title,
      t("lightbox.shareTitle", { name: title }),
    );
  };

  useEffect(() => {
    if (
      !router.isReady ||
      !resolvedEventToken ||
      isRoutePlaceholder(resolvedEventToken) ||
      hasTrackedGalleryOpened.current
    ) {
      return;
    }

    hasTrackedGalleryOpened.current = true;
    trackEvent(AnalyticsAction.GALLERY_OPENED, resolvedEventToken, {
      source,
      metadata: {
        source,
        surface: "fiesta_page",
      },
    });
  }, [resolvedEventToken, router.isReady, source]);

  const { Splash, Overview } = getExperience(eventData?.eventTheme?.key);
  const theme = pageTheme;
  const themeVars = theme ? buildThemeVars(theme) : undefined;
  const splashDate = formatSplashDate(locale, eventData?.date);

  if (showSplash) {
    return (
      <Splash
        honoreesNames={eventData?.honoreesNames}
        date={splashDate}
        isReady={themeReady}
        stepLabel={t(splashStep)}
        onComplete={() => setShowSplash(false)}
        duration={SPLASH_DURATION_MS}
        canFinish={themeReady}
        theme={theme}
        images={eventTheme.images}
        decorations={eventTheme.decorations}
      />
    );
  }

  if (loading) {
    return (
      <div
        className={styles.centerPage}
        style={themeVars}
      >
        <div className={styles.loaderOrb} />
        <p>{t("fiesta.loading")}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={styles.centerPage}
        style={themeVars}
      >
        <p>{t("fiesta.error")}</p>
        <button className={styles.retryBtn} onClick={fetchGallery}>
          {t("fiesta.retry")}
        </button>
      </div>
    );
  }

  if (!resolvedEventToken) {
    return (
      <div
        className={styles.centerPage}
        style={themeVars}
      >
        <div className={styles.loaderOrb} />
        <p>{t("fiesta.loading")}</p>
      </div>
    );
  }

  if (isExpired && eventData) {
    return (
      <EventExpiredPage
        eventName={eventData.honoreesNames}
        eventToken={eventData.eventToken ?? resolvedEventToken}
        eventDate={eventData.date}
        surface="fiesta_expired"
        sessionId={null}
        path={`/fiesta/${resolvedEventToken}`}
        theme={theme}
        socialCta={socialCta}
        images={eventTheme.images}
      />
    );
  }

  return (
    <>
      <Head>
        <title>
          {eventData?.honoreesNames
            ? t("fiesta.pageTitleWithNames", { names: eventData.honoreesNames })
            : t("fiesta.pageTitle")}
        </title>
      </Head>
      <Overview
        eventToken={resolvedEventToken}
        sessions={sessions}
        eventData={eventData}
        source={source}
        onSelectSession={(token) =>
          router.push(
            appendSourceToPath(`/mis-fotos/${token}`, "fiesta_to_session"),
          )
        }
        onShare={handleShare}
        onViewAllPhotos={
          eventData?.eventToken ? handleViewAllPhotos : undefined
        }
        isViewAllPhotosLoading={allPhotosLoading}
        hasMoreSessions={sessionGallery.hasMore}
        isLoadingMoreSessions={sessionGallery.isLoadingMore}
        hasMoreSessionsError={sessionGallery.error}
        onLoadMoreSessions={sessionGallery.loadMore}
        theme={theme}
        socialCta={socialCta}
      />
      <PhotoViewerLightbox
        isOpen={viewerIndex !== null && allPhotos.length > 0}
        photos={allPhotos}
        activeIndex={viewerIndex}
        eventTitle={eventData?.honoreesNames || "Brillipoint"}
        onClose={() => setViewerIndex(null)}
        onActiveIndexChange={setViewerIndex}
        onDownload={handleDownloadPhoto}
        onShare={handleSharePhoto}
        nombreFestejado={eventData?.honoreesNames || ""}
        eventToken={resolvedEventToken}
        showNavigationHints
        backdropColor={theme.pageBackground}
        themeVars={themeVars}
        socialCta={socialCta}
        rewardPromo={rewardPromo}
      />
    </>
  );
}

export default withLocaleProvider(FiestaPage);
