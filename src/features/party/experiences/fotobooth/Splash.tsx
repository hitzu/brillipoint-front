import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import logoExperience from "@assets/images/logo-experience-white.png";
import styles from "@assets/css/fotobooth.module.css";
import { SplashProps } from "../types";
import { buildThemeVars } from "../../utils/themeVars";
import { buildConfettiPieces } from "../../theme/buildConfettiPieces";
import { shouldRenderDecoration } from "../../theme/shouldRenderDecoration";
import { resolveImageAlt } from "../../theme/resolveImageAlt";
import { resolveSplashLayout } from "../../theme/resolveSplashLayout";
import { CONFETTI_SHAPE_ICON } from "../../components/ConfettiShapeIcons";
import { useT } from "../../i18n/LocaleProvider";
import { preloadImages } from "../../utils/preloadImages";
import { createSplashImageGate } from "../../utils/splashImageGate";

const FotoBoothSplash = ({
  honoreesNames,
  date,
  isReady = false,
  stepLabel,
  onComplete,
  duration = 3200,
  canFinish = true,
  theme,
  images,
  decorations,
}: SplashProps) => {
  const { locale, t } = useT();
  const [visible, setVisible] = useState(false);
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const gate = useRef<ReturnType<typeof createSplashImageGate> | null>(null);
  const backgroundUrl = images?.background?.url;
  const coverUrl = images?.cover?.url;
  const emblemUrl = theme?.splashEmblemUrl;

  useEffect(() => {
    const current = createSplashImageGate(
      () => setVisible(true),
      preloadImages,
      (expire) => {
        const timer = setTimeout(expire, 3000);
        return () => clearTimeout(timer);
      },
    );
    gate.current = current;
    return () => { current.dispose(); gate.current = null; };
  }, []);

  useEffect(() => {
    if (canFinish) {
      gate.current?.setTheme([backgroundUrl, coverUrl, emblemUrl].filter((url): url is string => Boolean(url)));
    }
  }, [canFinish, backgroundUrl, coverUrl, emblemUrl]);

  useEffect(() => {
    if (!visible) return;
    const timeout = setTimeout(onComplete, duration);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const showConfetti = shouldRenderDecoration(decorations, "confetti");

  const confetti = useMemo(() => {
    if (!showConfetti) return null;

    return buildConfettiPieces(decorations, theme).map((piece) => {
      const ShapeIcon = CONFETTI_SHAPE_ICON[piece.shape];
      return (
        <div
          key={piece.id}
          className={styles.confettiPiece}
          style={
            {
              left: `${piece.left}%`,
              top: "-32px",
              width: `${piece.size}px`,
              height: `${piece.size}px`,
              color: piece.color,
              animationDuration: `${piece.animationDuration}s`,
              animationDelay: `${piece.animationDelay}s`,
              "--confetti-drift": `${piece.drift}px`,
            } as React.CSSProperties
          }
        >
          <div
            className={styles.confettiSway}
            style={
              {
                animationDuration: `${piece.swayDuration}s`,
                animationDelay: `${piece.swayDelay}s`,
                "--confetti-sway": `${piece.sway}px`,
                "--confetti-initial-rotation": `${piece.initialRotation}deg`,
                "--confetti-rotation": `${piece.rotation}deg`,
              } as React.CSSProperties
            }
          >
            <ShapeIcon />
          </div>
        </div>
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decorations, theme, showConfetti]);

  const background = images?.background;
  const layout = resolveSplashLayout(images);
  const cover = images?.cover;
  // A plate only applies together with an emblem image.
  const hasPlate = Boolean(theme?.splashEmblemUrl && theme?.splashEmblemPlate);
  const ringClassName = hasPlate
    ? `${styles.splashLogoRing} ${styles.splashLogoRingEmblem} ${styles.splashLogoRingPlate}`
    : theme?.splashEmblemUrl
      ? `${styles.splashLogoRing} ${styles.splashLogoRingEmblem}`
      : styles.splashLogoRing;

  const coverImage = cover && (
    <div className={styles.splashCoverWrap}>
      <img
        src={cover.url}
        alt={resolveImageAlt(cover.alt, locale)}
        className={`${styles.splashCoverImage} ${styles.splashImage} ${loadedImages[cover.url] ? styles.splashImageLoaded : ""}`}
        onLoad={() => setLoadedImages((current) => ({ ...current, [cover.url]: true }))}
      />
    </div>
  );

  if (!visible) {
    return <div className={styles.splashWaiting} role="status" aria-label={stepLabel ?? t("fiesta.splash.preparing")} />;
  }

  return (
    <div
      className={
        layout.hasBackground
          ? `${styles.screen} ${styles.splashHasBackground} ${styles.splashReveal}`
          : `${styles.screen} ${styles.splashReveal}`
      }
      style={theme ? buildThemeVars(theme) : undefined}
    >
      {background && (
        <img
          src={background.url}
          alt={resolveImageAlt(background.alt, locale)}
          className={`${styles.splashBackgroundImage} ${styles.splashImage} ${loadedImages[background.url] ? styles.splashImageLoaded : ""}`}
          onLoad={() => setLoadedImages((current) => ({ ...current, [background.url]: true }))}
        />
      )}
      {layout.showScrim && <div className={styles.splashScrim} />}
      {layout.showAmbientLayers && (
        <>
          <div className={styles.splashBg} />
          <div className={styles.splashBlob1} />
          <div className={styles.splashBlob2} />
        </>
      )}
      <div className={styles.confettiContainer} aria-hidden="true">
        {confetti}
      </div>

      <div className={styles.splashContent}>
        {cover &&
          (cover.link ? (
            <a
              href={cover.link}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.splashCoverLink}
            >
              {coverImage}
            </a>
          ) : (
            coverImage
          ))}

        <div
          className={ringClassName}
          style={
            hasPlate
              ? ({ "--splash-plate": theme?.splashEmblemPlate } as React.CSSProperties)
              : undefined
          }
        >
          {theme?.splashEmblemUrl ? (
            <img
              src={theme.splashEmblemUrl}
              alt={honoreesNames ?? "Brillipoint"}
              className={`${styles.splashEmblemImage} ${styles.splashImage} ${loadedImages[theme.splashEmblemUrl] ? styles.splashImageLoaded : ""}`}
              onLoad={() => setLoadedImages((current) => ({ ...current, [theme.splashEmblemUrl!]: true }))}
            />
          ) : (
            <Image
              src={logoExperience}
              alt="Brillipoint"
              width={64}
              height={64}
              priority
            />
          )}
        </div>

        <div className={styles.splashDivider} />

        {isReady ? (
          // Reserve the identity slot only when there is an identity to show;
          // hidden-identity events keep the logo at its original position.
          (honoreesNames || date) && (
            <div className={styles.splashIdentity}>
              {honoreesNames && (
                <div className={styles.splashName}>{honoreesNames}</div>
              )}
              {date && <div className={styles.splashDate}>{date}</div>}
            </div>
          )
        ) : (
          <div className={styles.splashStep}>
            {stepLabel ?? t("fiesta.splash.preparing")}
          </div>
        )}

        <div className={styles.splashSparkles}>
          <span className={styles.splashSpark}>✦</span>
          <span className={styles.splashSpark}>✦</span>
          <span className={styles.splashSpark}>✦</span>
        </div>
      </div>
    </div>
  );
};

export default FotoBoothSplash;
