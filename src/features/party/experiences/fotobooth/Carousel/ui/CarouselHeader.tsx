import React from "react";
import styles from "@assets/css/fotobooth.module.css";
import LanguageToggle from "../../../../components/LanguageToggle";
import { useT } from "../../../../i18n/LocaleProvider";

type CarouselHeaderProps = {
  canOpenGallery: boolean;
  currentIndex: number;
  onOpenGallery: () => void;
  /** Per-event session number; nothing is shown without it. */
  sessionNumber?: number | null;
  /** `false` for a public event: the header keeps only the counter and language toggle. */
  showGalleryLink?: boolean;
  totalItems: number;
};

const CarouselHeader = ({
  canOpenGallery,
  currentIndex,
  onOpenGallery,
  sessionNumber,
  showGalleryLink = true,
  totalItems,
}: CarouselHeaderProps) => {
  const { t } = useT();

  return (
    <div className={styles.carouselHeader}>
      {showGalleryLink && (
        <button
          type="button"
          className={styles.carouselBackLink}
          onClick={onOpenGallery}
          disabled={!canOpenGallery}
          aria-label={t("carousel.viewGallery")}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 18l-6-6 6-6" />
          </svg>
          {t("carousel.viewGallery")}
        </button>
      )}
      <div className={styles.carouselHeaderEnd}>
        {sessionNumber != null && (
          <div className={styles.carouselCount}>
            {t("common.sessionNumber", { number: sessionNumber })}
          </div>
        )}
        <div className={styles.carouselCount}>
          {t("common.photoCounter", {
            current: currentIndex + 1,
            total: totalItems,
          })}
        </div>
        <LanguageToggle variant="inline" />
      </div>
    </div>
  );
};

export default CarouselHeader;
