import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { HOME_GALLERY_VIDEO } from "../constants";
import { useReducedMotion } from "../hooks/useReducedMotion";
import styles from "../home.module.css";

export const GalleryVideo = () => {
  const { src, width, height, label, fallback } = HOME_GALLERY_VIDEO;
  const ref = useRef<HTMLVideoElement>(null);
  const reducedMotion = useReducedMotion();
  const [wantsPlay, setWantsPlay] = useState<boolean | null>(null);
  const [visible, setVisible] = useState<boolean | null>(null);
  const [failed, setFailed] = useState(false);

  const playing = wantsPlay ?? !reducedMotion;

  useEffect(() => {
    const video = ref.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video || visible === null) return;
    if (visible && playing) video.play()?.catch(() => setWantsPlay(false));
    else video.pause();
  }, [visible, playing]);

  if (!src || failed) {
    return (
      <div className={styles.phone}>
        <Image {...fallback} alt={fallback.alt} sizes="280px" className={styles.screen} />
      </div>
    );
  }

  return (
    <div className={styles.videoBlock}>
      <div className={styles.phone}>
        <video
          ref={ref}
          src={src}
          poster={fallback.src}
          width={width}
          height={height}
          aria-label={label}
          className={styles.screen}
          muted
          loop
          playsInline
          preload="none"
          onError={() => setFailed(true)}
        />
      </div>
      <button type="button" className={styles.videoToggle} onClick={() => setWantsPlay(!playing)}>
        {playing ? "Pausar video" : "Reproducir video"}
      </button>
    </div>
  );
};
