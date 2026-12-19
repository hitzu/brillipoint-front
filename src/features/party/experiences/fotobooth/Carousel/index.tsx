import React, { useRef, useState } from "react";
import styles from "@assets/css/fotobooth.module.css";
import { CarouselProps } from "../../types";
import { useFotoBoothCarousel } from "./hooks/useFotoBoothCarousel";
import { useFotoBoothCarouselEffects } from "./hooks/useFotoBoothCarouselEffects";
import ActionBar from "./ui/ActionBar";
import CarouselHeader from "./ui/CarouselHeader";
import GiftModal from "./ui/GiftModal";
import ItemStage from "./ui/ItemStage";
import SaveActionsHint from "./ui/SaveActionsHint";
import SessionInlineCta from "./ui/SessionInlineCta";
import SessionNumberNote from "./ui/SessionNumberNote";
import ShareFallbackModal from "./ui/ShareFallbackModal";
import SuccessCtaModal from "./ui/SuccessCtaModal";
import ViewAllPhotosButton from "./ui/ViewAllPhotosButton";
import { buildThemeVars } from "../../../utils/themeVars";

const FotoBoothCarousel = (props: CarouselProps) => {
  const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
  const rewardPromo = props.rewardPromo ?? null;
  const actionBarRef = useRef<HTMLDivElement>(null);
  const {
    activeEffect,
    activeItem,
    activeItemState,
    canNavigate,
    canOpenGallery,
    closeShareFallback,
    closeSuccessCta,
    goTo,
    handleCopySessionLink,
    handleFallbackDownload,
    handleItemError,
    handleItemLoad,
    handleOpenGallery,
    handleOpenRewardPromo,
    handlePointerEnd,
    handlePointerStart,
    handleRetry,
    handleSave,
    handleSessionCtaVisible,
    handleSessionSocialClick,
    handleSessionWhatsAppClick,
    handleShare,
    handleSuccessCtaSocialClick,
    handleSuccessCtaWhatsAppClick,
    index,
    isGeneratingAsset,
    isShareFallbackOpen,
    isSuccessCtaOpen,
    items,
    shareFallbackPreviewUrl,
    showGalleryAccess,
    successCtaSource,
  } = useFotoBoothCarousel(props);

  useFotoBoothCarouselEffects({
    activeItem,
    activeItemStatus: activeItemState.status,
    eventToken: props.eventToken ?? props.eventData.eventToken,
    index,
    isSuccessCtaOpen,
    items,
    photos: props.photos,
    source: props.source,
    shareFallbackPreviewUrl,
    sessionToken: props.sessionToken,
    successCtaSource,
  });

  return (
    <div
      className={styles.screen}
      style={props.theme ? buildThemeVars(props.theme) : undefined}
    >
      <CarouselHeader
        canOpenGallery={canOpenGallery}
        currentIndex={index}
        onOpenGallery={handleOpenGallery}
        showGalleryLink={showGalleryAccess}
        totalItems={items.length}
      />

      <ItemStage
        activeEffect={activeEffect}
        activeIndex={index}
        canNavigate={canNavigate}
        itemState={activeItemState}
        items={items}
        onGoTo={goTo}
        onItemError={handleItemError}
        onItemLoad={handleItemLoad}
        onPointerEnd={handlePointerEnd}
        onPointerStart={handlePointerStart}
        onRetry={handleRetry}
      />

      <SessionInlineCta
        eventName={props.eventData.honoreesNames}
        socialCta={props.socialCta}
        onWAClick={handleSessionWhatsAppClick}
        onSocialClick={handleSessionSocialClick}
        onGiftPress={
          rewardPromo
            ? () => {
                handleOpenRewardPromo();
                setIsGiftModalOpen(true);
              }
            : undefined
        }
        onCtaVisible={handleSessionCtaVisible}
      />

      <ActionBar
        ref={actionBarRef}
        isBusy={isGeneratingAsset}
        isDisabled={activeItem?.type === "video-pending"}
        onSave={handleSave}
        onShare={handleShare}
      />

      {showGalleryAccess && (
        <ViewAllPhotosButton
          disabled={!canOpenGallery}
          onClick={handleOpenGallery}
        />
      )}

      <SessionNumberNote sessionNumber={props.sessionNumber} />

      <SaveActionsHint targetRef={actionBarRef} />

      <SuccessCtaModal
        eventName={props.eventData.honoreesNames}
        socialCta={props.socialCta}
        isOpen={isSuccessCtaOpen}
        onClose={closeSuccessCta}
        onSocialClick={handleSuccessCtaSocialClick}
        onWAClick={handleSuccessCtaWhatsAppClick}
        source={successCtaSource}
      />

      {rewardPromo && (
        <GiftModal
          visible={isGiftModalOpen}
          onClose={() => setIsGiftModalOpen(false)}
          onShare={() => {
            setIsGiftModalOpen(false);
            void handleShare();
          }}
          handle={rewardPromo.handle}
          title={rewardPromo.title ?? undefined}
          disclaimer={rewardPromo.disclaimer ?? undefined}
          theme={props.theme}
        />
      )}

      {isShareFallbackOpen && shareFallbackPreviewUrl && (
        <ShareFallbackModal
          onClose={closeShareFallback}
          onCopyLink={handleCopySessionLink}
          onDownload={handleFallbackDownload}
          previewUrl={shareFallbackPreviewUrl}
        />
      )}
    </div>
  );
};

export default FotoBoothCarousel;
